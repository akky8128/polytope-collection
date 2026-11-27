import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { faceColorHex } from './colors.js';

const W_DISTANCE = 2.6; // 4D perspective camera distance along w
const ROTATE_SPEED = 0.004; // rotation inside 4D and higher (radians/frame)
const SPIN_SPEED = 0.003; // ordinary 3D spin of the whole shape (radians/frame)
const FACE_OPACITY = 0.12;
const MIN_FACE_OPACITY = 0.012;
// Many overlapping faces wash out the view, so fade them as the count grows.
const opacityFor = (n) => Math.max(MIN_FACE_OPACITY, Math.min(FACE_OPACITY, 2.4 / Math.max(n, 1) ** 0.75));
const FACET_COLOR = 0xffffff;
const FACET_FACE_OPACITY = 0.2;
// Neighbouring faces get slightly different shades: [hue shift, lightness shift].
const SHADES = [[0, 0], [0.08, -0.08], [0.16, 0.05], [0.24, -0.03], [0.04, 0.1]];
const FADE_MS = 450; // cross-fade between unrelated shapes
const MORPH_MS = 1400; // continuous change between ring patterns
const FADE_SCALE = 0.8; // leaving shapes shrink to this size while fading
const LINE_OPACITY = 0.9;
const MIN_LINE_OPACITY = 0.18;
// Dense wireframes turn into a white blob, so thin the lines as the edge count grows.
const lineOpacityFor = (n) => Math.max(MIN_LINE_OPACITY, Math.min(LINE_OPACITY, 18 / Math.sqrt(Math.max(n, 1))));

function rotate4(v, a) {
  const [x0, y0, z0, w0] = v;
  const x = x0 * Math.cos(a) - w0 * Math.sin(a);
  const w1 = x0 * Math.sin(a) + w0 * Math.cos(a);
  const z = z0 * Math.cos(a * 0.7) - w1 * Math.sin(a * 0.7);
  const w = z0 * Math.sin(a * 0.7) + w1 * Math.cos(a * 0.7);
  const s = 1.6 / (W_DISTANCE - w);
  return [x * s, y0 * s, z * s];
}

/** Rotate R^n in planes (0, n-1) and (1, n-2), then project linearly to R^3 (n > 4). */
function highDimProjector(vertices, n) {
  const basis = [0, 1, 2].map((k) => Array.from({ length: n }, (_, i) =>
    k === 2 ? 0.5 * Math.cos((4 * Math.PI * i) / n) : Math.cos((2 * Math.PI * i) / n + (k * Math.PI) / 2)));
  const basisNorm = Math.max(...basis.map((b) => Math.hypot(...b)));
  const maxR = Math.max(...vertices.map((v) => Math.hypot(...v)), 1e-9) * basisNorm;
  const rotPlane = (v, i, j, a) => {
    const r = [...v];
    r[i] = v[i] * Math.cos(a) - v[j] * Math.sin(a);
    r[j] = v[i] * Math.sin(a) + v[j] * Math.cos(a);
    return r;
  };
  return (v, a) => {
    const r = rotPlane(rotPlane(v, 0, n - 1, a), 1, n - 2, a * 0.7);
    return basis.map((b) => b.reduce((s, x, i) => s + x * r[i], 0) / maxR);
  };
}

/** Triangle count of a fan-from-centroid triangulation. */
const triCount = (faces) => faces.reduce((s, f) => s + f.length, 0);

/** Greedy colouring: faces sharing an edge get different shade indices. */
function shadeIndices(faces) {
  const byEdge = new Map();
  const edgeKey = (a, b) => (a < b ? `${a}_${b}` : `${b}_${a}`);
  faces.forEach((f, i) => f.forEach((v, k) => {
    const key = edgeKey(v, f[(k + 1) % f.length]);
    byEdge.set(key, [...(byEdge.get(key) ?? []), i]);
  }));
  const shade = new Array(faces.length).fill(-1);
  faces.forEach((f, i) => {
    const used = new Set();
    f.forEach((v, k) => byEdge.get(edgeKey(v, f[(k + 1) % f.length])).forEach((j) => used.add(shade[j])));
    shade[i] = SHADES.findIndex((_, s) => !used.has(s));
    if (shade[i] < 0) shade[i] = i % SHADES.length;
  });
  return shade;
}

/** Per-vertex colors for the face triangles (fixed for a shape). */
function faceColors(faces, single = null, sizes = null) {
  const arr = new Float32Array(triCount(faces) * 9);
  const shade = single === null ? shadeIndices(faces) : faces.map(() => 0);
  const c = new THREE.Color();
  const hsl = {};
  let o = 0;
  faces.forEach((f, i) => {
    c.setHex(single ?? faceColorHex(sizes?.[i] ?? f.length)).getHSL(hsl);
    const [dh, dl] = SHADES[shade[i]];
    c.setHSL((hsl.h + dh + 1) % 1, hsl.s, Math.min(0.85, Math.max(0.3, hsl.l + dl)));
    for (let k = 0; k < f.length * 3; k++, o += 3) arr.set([c.r, c.g, c.b], o);
  });
  return arr;
}

/** Fill line and fan-triangle buffers from projected points. */
function fillGeometry(lines, mesh, edges, faces, pts) {
  const la = lines.attributes.position.array;
  edges.forEach(([a, b], k) => { la.set(pts[a], k * 6); la.set(pts[b], k * 6 + 3); });
  lines.attributes.position.needsUpdate = true;
  lines.computeBoundingSphere();
  const fa = mesh.attributes.position.array;
  let o = 0;
  faces.forEach((f) => {
    const c = [0, 1, 2].map((i) => f.reduce((s, v) => s + pts[v][i], 0) / f.length);
    f.forEach((v, k) => {
      fa.set(c, o); fa.set(pts[v], o + 3); fa.set(pts[f[(k + 1) % f.length]], o + 6);
      o += 9;
    });
  });
  mesh.attributes.position.needsUpdate = true;
  mesh.computeBoundingSphere();
}

function makeGeometry(edges, faces, colors) {
  const lines = new THREE.BufferGeometry();
  lines.setAttribute('position', new THREE.BufferAttribute(new Float32Array(edges.length * 6), 3));
  const mesh = new THREE.BufferGeometry();
  mesh.setAttribute('position', new THREE.BufferAttribute(new Float32Array(triCount(faces) * 9), 3));
  mesh.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return { lines, mesh };
}

const centroid = (vs, ids) => vs[0].map((_, i) => ids.reduce((s, v) => s + vs[v][i], 0) / ids.length);

/**
 * Facet to highlight: in 3D the one facing the camera, in 4D the one farthest along w
 * (it appears as the small cell in the middle of the perspective view).
 */
function chooseFacet(data) {
  const { facets = [], vertices, dim } = data;
  if (facets.length <= 1 || dim > 4) return facets[0] ?? [];
  const axis = dim === 4 ? 3 : 2;
  const sign = dim === 4 ? -1 : 1;
  return facets.reduce((best, f) =>
    (sign * centroid(vertices, f)[axis] > sign * centroid(vertices, best)[axis] ? f : best));
}

/** Edges and faces lying entirely in the highlighted facet. */
function facetParts(data) {
  const inFacet = new Set(chooseFacet(data));
  if (inFacet.size === 0) return { edges: [], faces: [] };
  return {
    edges: data.edges.filter(([a, b]) => inFacet.has(a) && inFacet.has(b)),
    faces: data.faces.filter((f) => f.every((v) => inFacet.has(v))),
  };
}

/** Smooth start and stop. */
const ease = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
const lerp = (a, b, t) => a + (b - a) * t;

/** Number of distinct corners of each face (collapsed edges merge corners). */
function effectiveSizes(faces, vertices) {
  const key = (v) => vertices[v].map((x) => Math.round(x * 1e5)).join(',');
  return faces.map((f) => {
    const keys = f.map(key);
    return keys.filter((k, i) => k !== keys[(i + 1) % keys.length]).length;
  });
}

/** Line and face opacities that keep a shape readable. */
function opacitiesOf(data, parts) {
  return {
    face: opacityFor(data.faces.length),
    line: lineOpacityFor(data.edges.length) * (parts.edges.length ? 0.75 : 1),
    facetFace: Math.min(FACET_FACE_OPACITY, 0.7 / Math.sqrt(Math.max(parts.faces.length, 1))),
    facetLine: 1,
  };
}

const HONEYCOMB_SIZE = 1.15; // honeycomb patches are scaled to this radius
const HONEYCOMB_4D_SIZE = 1.1; // smaller, because the 4D perspective enlarges the near side
const patchRadius = (vs) => Math.max(...vs.map((v) => Math.hypot(...v)), 1e-9);

/** 3D projection of a shape's vertices (rotating inside 4D and higher). */
function projectorFor(data, affine) {
  if (data.dim > 4) {
    const proj = highDimProjector(data.vertices, data.dim);
    return { project: proj, animated: true };
  }
  if (data.dim === 4) {
    const shrink = affine ? HONEYCOMB_4D_SIZE / patchRadius(data.vertices) : 1;
    return { project: (v, a) => rotate4(v.map((x) => x * shrink), a), animated: true };
  }
  return { project: (v) => [v[0], v[1] ?? 0, v[2] ?? 0], animated: false };
}

const faceMat = (opacity) => new THREE.MeshBasicMaterial({
  vertexColors: true, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false,
});
const lineMat = (color, opacity) => new THREE.LineBasicMaterial({ color, transparent: true, opacity });

/**
 * Drawable shape with its own materials, so two shapes can fade at once.
 * @param {object} data generated shape
 * @param {{affine?: boolean, highlight?: boolean, colors?: Float32Array}} options
 */
function createShape(data, { affine = false, highlight = true, colors } = {}) {
  const { project, animated } = projectorFor(data, affine);
  const parts = highlight ? facetParts(data) : { edges: [], faces: [] };
  const base = makeGeometry(data.edges, data.faces, colors ?? faceColors(data.faces));
  const facet = makeGeometry(parts.edges, parts.faces, faceColors(parts.faces, FACET_COLOR));
  const opacity = opacitiesOf(data, parts);
  const mats = {
    face: faceMat(opacity.face), line: lineMat(0x9fd3ff, opacity.line),
    facetFace: faceMat(opacity.facetFace), facetLine: lineMat(FACET_COLOR, 1),
  };
  const group = new THREE.Group();
  group.add(new THREE.Mesh(base.mesh, mats.face));
  group.add(new THREE.LineSegments(base.lines, mats.line));
  group.add(new THREE.Mesh(facet.mesh, mats.facetFace));
  group.add(new THREE.LineSegments(facet.lines, mats.facetLine));
  const baseScale = affine && data.dim < 4 ? HONEYCOMB_SIZE / patchRadius(data.vertices) : 1;
  group.scale.setScalar(baseScale);

  const shape = {
    data, group, base, opacity, animated, baseScale, vertices: data.vertices,
    update(angle) {
      const pts = shape.vertices.map((v) => project(v, angle));
      fillGeometry(base.lines, base.mesh, data.edges, data.faces, pts);
      fillGeometry(facet.lines, facet.mesh, parts.edges, parts.faces, pts);
    },
    /** Opacity factors for the whole shape and for its highlighted piece. */
    setFade(all, piece = all) {
      mats.face.opacity = shape.opacity.face * all;
      mats.line.opacity = shape.opacity.line * all;
      mats.facetFace.opacity = shape.opacity.facetFace * all * piece;
      mats.facetLine.opacity = shape.opacity.facetLine * all * piece;
    },
    dispose() {
      group.traverse((o) => o.geometry?.dispose());
      Object.values(mats).forEach((m) => m.dispose());
    },
  };
  return shape;
}

/** @param {HTMLElement} container */
export function createViewer(container) {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(window.devicePixelRatio);
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0e1118);
  const camera = new THREE.PerspectiveCamera(45, 1, 0.01, 100);
  camera.position.set(0, 0, 3.2);
  const controls = new OrbitControls(camera, renderer.domElement);

  let current = null; // shape on screen
  let enterStart = 0; // when `current` started to appear
  let pieceStart = 0; // when its highlighted piece started to appear
  let leaving = []; // [{shape, start}] fading out
  let morph = null; // {shape, final, affine, retrace, fromW, toW, from*, to*, start}
  let angle = 0;
  let spin = 0;

  const resize = () => {
    const { clientWidth: w, clientHeight: h } = container;
    renderer.setSize(w, h);
    camera.aspect = w / Math.max(h, 1);
    camera.updateProjectionMatrix();
  };
  new ResizeObserver(resize).observe(container);
  resize();

  const retire = (shape, now) => { if (shape) leaving.push({ shape, start: now }); };
  const place = (shape, now, { fade = true, piece = fade } = {}) => {
    current = shape;
    enterStart = fade ? now : -Infinity;
    pieceStart = piece ? now : -Infinity;
    scene.add(shape.group);
    shape.update(angle);
  };
  const stopMorph = (now) => {
    if (!morph) return;
    retire(morph.shape, now);
    morph = null;
  };

  /**
   * Show a shape, cross-fading from the previous one.
   * @param {object} data
   * @param {{affine?: boolean, keepView?: boolean}} options keepView keeps camera and spin
   */
  function show(data, { affine = false, keepView = false } = {}) {
    const now = performance.now();
    stopMorph(now);
    retire(current, now);
    current = null;
    if (!keepView) {
      controls.reset();
      camera.position.set(0, 0, 3.2);
      spin = 0;
    }
    place(createShape(data, { affine }), now);
  }

  /**
   * Change continuously into `final`. `union` is the same group with every mirror ringed
   * that is ringed in either shape; its seed slides from `fromW` to `toW`.
   */
  function morphTo(final, union, { affine = false, fromW, toW }) {
    const now = performance.now();
    const before = current?.data ?? null;
    stopMorph(now);
    retire(current, now);
    current = null;
    const start = union.retrace(fromW);
    const end = union.retrace(toW);
    const fromColors = faceColors(union.faces, null, effectiveSizes(union.faces, start));
    const toColors = faceColors(union.faces, null, effectiveSizes(union.faces, end));
    const shape = createShape({ ...union, vertices: start }, { affine, highlight: false, colors: fromColors.slice() });
    const none = { edges: [], faces: [] };
    const fromOp = before ? opacitiesOf(before, facetParts(before)) : opacitiesOf(final, none);
    const toOp = opacitiesOf(final, facetParts(final));
    morph = { shape, final, affine, union, fromW, toW, fromColors, toColors, fromOp, toOp, start: now };
    scene.add(shape.group);
    shape.update(angle);
  }

  function stepMorph(now) {
    const m = morph;
    const t = Math.min(1, (now - m.start) / MORPH_MS);
    if (t >= 1) {
      morph = null;
      m.shape.dispose();
      scene.remove(m.shape.group);
      place(createShape(m.final, { affine: m.affine }), now, { fade: false, piece: true });
      return;
    }
    const e = ease(t);
    const { shape } = m;
    shape.vertices = m.union.retrace(m.fromW.map((w, i) => lerp(w, m.toW[i], e)));
    const col = shape.base.mesh.attributes.color;
    col.array.forEach((_, i) => { col.array[i] = lerp(m.fromColors[i], m.toColors[i], e); });
    col.needsUpdate = true;
    shape.opacity = { ...shape.opacity, face: lerp(m.fromOp.face, m.toOp.face, e), line: lerp(m.fromOp.line, m.toOp.line, e) };
    shape.setFade(1);
    shape.update(angle);
  }

  function stepFades(now) {
    leaving = leaving.filter(({ shape, start }) => {
      const f = 1 - (now - start) / FADE_MS;
      if (f <= 0) { scene.remove(shape.group); shape.dispose(); return false; }
      shape.setFade(ease(f));
      shape.group.scale.setScalar(shape.baseScale * lerp(FADE_SCALE, 1, ease(f)));
      return true;
    });
    if (!current) return;
    const f = Math.min(1, (now - enterStart) / FADE_MS);
    const p = Math.min(1, (now - pieceStart) / FADE_MS);
    current.setFade(ease(f), ease(p));
    current.group.scale.setScalar(current.baseScale * lerp(FADE_SCALE, 1, ease(f)));
  }

  const shapes = () => [current, morph?.shape, ...leaving.map((l) => l.shape)].filter(Boolean);

  const loop = (now) => {
    const all = shapes();
    if (all.some((s) => s.animated)) angle += ROTATE_SPEED;
    spin += SPIN_SPEED;
    if (morph) stepMorph(now);
    stepFades(now);
    shapes().forEach((s) => {
      if (s.animated && s !== morph?.shape) s.update(angle);
      if (s.data.dim <= 2) s.group.rotation.set(0, 0, spin);
      else s.group.rotation.set(0, spin, 0);
    });
    controls.update();
    renderer.render(scene, camera);
  };
  renderer.setAnimationLoop(loop);

  /** Stop or restart drawing (a hidden viewer should not use the GPU). */
  function setRunning(on) {
    renderer.setAnimationLoop(on ? loop : null);
  }

  /** Remove the current shape (nothing drawable is selected). */
  function clear() {
    const now = performance.now();
    stopMorph(now);
    retire(current, now);
    current = null;
  }

  return { show, morphTo, clear, setRunning };
}
