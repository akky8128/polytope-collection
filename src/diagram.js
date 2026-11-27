// Analysis of a freely edited Coxeter diagram: type, symmetry, size and name.
// Plain linear diagrams are named from the Wythoff tables; diagrams with hollow rings, the star
// label 5/2 or a side branch are named after generation, by recognising the shape.
import { SECTIONS, duplicateOf, notationOf, linearMatrix } from './catalog.js';
import {
  graphInfo, matrixOf, alternationOk, starsOk, labelText, STAR, HOLLOW, RING,
} from './diagramGraph.js';
import { signatureOf } from './signature.js';
import { SHAPE_NAMES } from './data/shapeNames.js';
import { groupOrder, groupLabel } from './elements.js';
import { polygonName, prismName, subscript } from './names.js';
import { regularEntry } from './regular.js';

export const MIN_NODES = 1;
export const MAX_NODES = 6;
/** Branch labels; 2.5 is the star label 5/2. */
export const BRANCH_VALUES = [2, 3, 4, 5, 6, 7, 8, STAR];
/** Larger shapes are not drawn (generation would be slow and unreadable). */
export const MAX_DRAWN_VERTICES = 12000;
/** Honeycombs are drawn as a finite patch with about this many vertices, by dimension. */
export const PATCH_VERTICES = { 1: 16, 2: 240, 3: 260, 4: 200, 5: 220 };
const START_RADIUS = 1.5;
const EPS = 1e-9;

const reverse = (a) => [...a].reverse();
const CANONICAL = SECTIONS.flatMap((s) => s.rows.map((r) => r.symbol.join(',')));

/**
 * Connected components; a branch labelled 2 means "no branch".
 * @param {number[]} labels
 * @returns {{nodes: number[], labels: number[]}[]}
 */
export function components(labels) {
  const comps = [{ nodes: [0], labels: [] }];
  labels.forEach((m, i) => {
    if (m === 2) comps.push({ nodes: [i + 1], labels: [] });
    else { comps.at(-1).nodes.push(i + 1); comps.at(-1).labels.push(m); }
  });
  return comps;
}

/** Cholesky pivots of the Gram matrix of a connected linear diagram. */
function pivots(labels) {
  const n = labels.length + 1;
  const g = (i, j) => (i === j ? 1 : Math.abs(i - j) === 1 ? -Math.cos(Math.PI / labels[Math.min(i, j)]) : 0);
  const L = Array.from({ length: n }, () => new Array(n).fill(0));
  const d = [];
  for (let i = 0; i < n; i++) {
    for (let j = 0; j <= i; j++) {
      const s = L[i].slice(0, j).reduce((acc, v, k) => acc + v * L[j][k], 0);
      if (i === j) {
        d.push(g(i, i) - s);
        if (d[i] <= EPS) return d;
        L[i][i] = Math.sqrt(d[i]);
      } else {
        L[i][j] = (g(i, j) - s) / L[j][j];
      }
    }
  }
  return d;
}

/** 'finite' | 'affine' | 'hyperbolic' for one connected component. */
function componentKind(labels) {
  const d = pivots(labels);
  const n = labels.length + 1;
  if (d.length === n && d.every((v) => v > EPS)) return 'finite';
  if (d.length === n && Math.abs(d[n - 1]) <= 1e-7 && d.slice(0, -1).every((v) => v > EPS)) return 'affine';
  return 'hyperbolic';
}

/** @returns {'finite'|'affine'|'hyperbolic'|'product-affine'} */
export function classify(labels) {
  const kinds = components(labels).map((c) => componentKind(c.labels));
  if (kinds.includes('hyperbolic')) return 'hyperbolic';
  if (!kinds.includes('affine')) return 'finite';
  return kinds.length === 1 ? 'affine' : 'product-affine';
}

/** Order of the (finite) group of a diagram, possibly disconnected. */
const orderOf = (labels) => components(labels)
  .reduce((acc, c) => acc * groupOrder(c.labels.map(String)), 1);

/** "B₃ × A₁" style group label. */
export function groupName(labels, kind) {
  if (kind === 'affine') return groupLabel(labels.map(String), true);
  const RANK2 = { 3: 'A₂', 4: 'B₂' };
  return components(labels).map((c) => {
    if (c.nodes.length === 1) return 'A₁';
    if (c.nodes.length === 2 && RANK2[c.labels[0]]) return RANK2[c.labels[0]];
    return groupLabel(c.labels.map(String), false);
  }).join(' × ');
}

/** Number of vertices of a finite Wythoff polytope: |G| / |stabiliser of the seed|. */
export function vertexCount(labels, rings) {
  let stab = 1;
  let run = [];
  const flush = () => {
    if (run.length) stab *= orderOf(run.slice(1).map((i) => labels[i - 1]));
    run = [];
  };
  rings.forEach((on, i) => {
    if (on) flush();
    else if (run.length && run.at(-1) === i - 1) run.push(i);
    else { flush(); run = [i]; }
  });
  flush();
  return orderOf(labels) / stab;
}

/** Dimension of the shape (unringed components add nothing). */
export function shapeDimension(labels, rings, kind) {
  if (kind === 'affine') return labels.length;
  return components(labels).filter((c) => c.nodes.some((i) => rings[i]))
    .reduce((s, c) => s + c.nodes.length, 0);
}

/** Put a connected rank-3/4 diagram into the orientation used by the Wythoff table. */
export function canonical(labels, rings) {
  const k = labels.join(',');
  const rk = reverse(labels).join(',');
  if (!CANONICAL.includes(k) && CANONICAL.includes(rk)) return { labels: reverse(labels), rings: reverse(rings) };
  return { labels, rings };
}

/** Whether a connected diagram appears in the Wythoff table. */
export const inWythoffTable = (labels) => labels.length >= 2 && labels.length <= 3
  && CANONICAL.includes(canonical(labels, []).labels.join(','));

function componentName(c, rings, kind) {
  const r = c.nodes.map((i) => rings[i]);
  if (c.nodes.length === 1) return { name: '線分', sides: 2, cube: 1 };
  if (c.nodes.length === 2) {
    const sides = r[0] && r[1] ? 2 * c.labels[0] : c.labels[0];
    return { name: polygonName(sides), sides, cube: sides === 4 ? 2 : 0 };
  }
  const code = r.join('');
  const isCube = (ls) => ls[0] === 4 && ls.slice(1).every((m) => m === 3);
  const cube = (/^10*$/.test(code) && isCube(c.labels)) || (/^0*1$/.test(code) && isCube(reverse(c.labels)));
  if (/^10*$/.test(code)) return { name: regularEntry(c.labels.map(String)).name, cube: cube ? c.nodes.length : 0 };
  if (/^0*1$/.test(code)) return { name: regularEntry(reverse(c.labels).map(String)).name, cube: cube ? c.nodes.length : 0 };
  if (inWythoffTable(c.labels)) {
    const can = canonical(c.labels, r);
    return { name: duplicateOf(can.labels, can.rings.join('')).sameAs };
  }
  const notation = notationOf(c.labels, code);
  return { name: `${kind === 'affine' ? '一様充填' : '一様多胞体'} ${notation}` };
}

const hypercubeName = (d) => (d === 2 ? '正方形' : regularEntry(['4', ...new Array(d - 2).fill('3')]).name);

/** Name of the shape of a diagram (products become prisms / duoprisms). */
export function shapeName(labels, rings, kind) {
  const parts = components(labels).filter((c) => c.nodes.some((i) => rings[i]))
    .map((c) => componentName(c, rings, kind));
  if (parts.length === 1) return parts[0].name;
  // A product of hypercubes with equal edges is again a hypercube (cube × segment = 8-cell).
  if (parts.every((p) => p.cube)) return hypercubeName(parts.reduce((s, p) => s + p.cube, 0));
  if (parts.length === 2) {
    const [a, b] = parts[0].name === '線分' ? [parts[1], parts[0]] : parts;
    if (b.name === '線分') {
      if (a.name === '線分') return '正方形';
      return a.sides ? prismName(a.sides) : `${a.name}の柱体`;
    }
    if (a.sides && b.sides) return `${Math.min(a.sides, b.sides)}-${Math.max(a.sides, b.sides)}デュオプリズム`;
  }
  return parts.map((p) => p.name).join(' × ');
}

/** Diagrams that need the general (tree / alternation / star) treatment. */
export const isExotic = (labels, rings, side) => Boolean(side) || rings.includes(HOLLOW) || labels.includes(STAR);

/** Extra problems a hollow ring or a star label can cause. */
export const PROBLEM_TEXT = {
  'bad-alternation': 'この組み合わせでは、頂点を1つおきに選ぶ「交代」ができません。',
  'bad-star': 'この組み合わせでは、星型の図形が閉じません。',
  'not-uniform': 'この交代では、すべての辺の長さをそろえられません。',
  degenerate: 'この組み合わせでは、頂点が重なって図形がつぶれてしまいます。',
};

function exoticAnalysis(labels, rings, side) {
  const d = { labels, rings, side };
  const g = graphInfo(d);
  const result = { ...g, labels, rings, side, exotic: true };
  if (g.kind === 'hyperbolic' || g.kind === 'product-affine') return result;
  if (g.hollow && !alternationOk(d)) return { ...result, kind: 'bad-alternation' };
  if (g.star && !starsOk(d)) return { ...result, kind: 'bad-star' };
  return {
    ...result,
    name: null, // known after generation: see nameFromData
    tooLarge: g.kind === 'finite' && g.vertices > MAX_DRAWN_VERTICES,
    radius: g.kind === 'affine' ? START_RADIUS : undefined,
    minVertices: g.kind === 'affine' ? (PATCH_VERTICES[g.dim] ?? 200) : undefined,
  };
}

/**
 * Everything the editor needs to know about a diagram.
 * @param {number[]} labels chain branch labels (2.5 = 5/2)
 * @param {number[]} rings node states: 0 off, 1 ringed, 2 hollow (side node last)
 * @param {{at:number, label:number}|null} [side] extra node hanging from chain node `at`
 */
export function analyse(labels, rings, side = null) {
  if (isExotic(labels, rings, side)) return exoticAnalysis(labels, rings, side);
  const kind = classify(labels);
  const result = { kind, labels, rings, side: null, exotic: false };
  if (kind === 'hyperbolic' || kind === 'product-affine') return result;
  const dim = shapeDimension(labels, rings, kind);
  const vertices = kind === 'finite' ? vertexCount(labels, rings) : Infinity;
  return {
    ...result,
    dim,
    vertices,
    order: kind === 'finite' ? orderOf(labels) : Infinity,
    group: groupName(labels, kind),
    name: shapeName(labels, rings, kind),
    tooLarge: kind === 'finite' && vertices > MAX_DRAWN_VERTICES, // honeycombs draw a finite patch
    radius: kind === 'affine' ? START_RADIUS : undefined,
    minVertices: kind === 'affine' ? (PATCH_VERTICES[dim] ?? 200) : undefined,
    connected: components(labels).length === 1,
  };
}

/** Generation spec for an analysed diagram. */
export function specOf(info) {
  const { labels, rings, side } = info;
  return {
    m: info.exotic ? matrixOf({ labels, rings, side }) : linearMatrix(labels),
    rings: rings.map((r) => (r === RING ? 1 : 0)),
    hollow: rings.map((r) => r === HOLLOW),
    affine: info.kind === 'affine',
    radius: info.radius,
    minVertices: info.minVertices,
  };
}

/** Fallback name of a uniform shape that is not in the name table. */
function genericName(info) {
  const what = info.kind === 'affine' ? '一様充填' : info.dim === 3 ? '一様多面体' : '一様多胞体';
  if (info.hollow) return `交代でできる${what}（${info.group}）`;
  if (info.star) return `星型の${what}（${info.group}）`;
  return `${what}（${info.group}）`;
}

/**
 * Name of an exotic diagram's shape, from the generated data.
 * @returns {{name: string} | {problem: string}} problem: a key of PROBLEM_TEXT
 */
export function nameFromData(info, data) {
  if (info.kind === 'finite' && data.vertices.length !== info.vertices) return { problem: 'degenerate' };
  const sym = regularStarSymbol(info);
  if (sym) return { name: regularEntry(sym).name };
  return { name: SHAPE_NAMES[signatureOf(data, info.kind === 'affine')] ?? genericName(info) };
}

/**
 * Schläfli symbol of a regular star polytope (one chain, ring at one end, no hollow ring).
 * Star polytopes can share vertices and edges, so they are named from the symbol, not the shape.
 */
export function regularStarSymbol({ labels, rings, side, star, hollow }) {
  if (!star || side || hollow || labels.includes(2)) return null;
  const code = rings.join('');
  if (!/^10*$|^0*1$/.test(code)) return null;
  return (code[0] === '1' ? labels : [...labels].reverse()).map(labelText);
}

export { subscript };
