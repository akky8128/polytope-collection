// Web worker: builds a card picture (2D line segments) off the main thread.
import { generate } from './coxeter.js';
import { realise } from './shape.js';
import { projector } from './thumbnail.js';
import { slabView } from './honeycombView.js';

const TILING_VERTICES = 520; // plane tilings: patch size before cropping
const SLAB_VERTICES = 260; // higher honeycombs: vertices wanted inside the slab
const START_RADIUS = 1.5;
const GROWTH = 1.3;
const MAX_RADIUS = 12;
/** Fraction of the patch radius that fits in half the card, so the corners stay filled. */
const WINDOW = 0.62;
const FIT_MARGIN = 2;
const FLAT_OPACITY = 0.85; // tilings and slabs have few overlapping lines

/** Points to draw (null = skip) and the radius that half the card should show. */
function picture(labels, rings, side, affine) {
  const { spec, problem } = realise({ labels, rings, side: side ?? null }, { force: true });
  if (problem) throw new Error(problem);
  const base = { ...spec, minVertices: 0 };
  if (!affine) {
    const shape = generate(base);
    const project = projector(shape.vertices[0].length);
    const pts = shape.vertices.map(project);
    return { shape, pts, half: Math.max(...pts.map(([x, y]) => Math.hypot(x, y)), 1e-9), fit: true };
  }
  if (spec.m.length === 3) {
    const shape = generate({ ...base, radius: START_RADIUS, minVertices: TILING_VERTICES });
    const pts = shape.vertices.map((v) => [v[0], v[1]]);
    return { shape, pts, half: Math.max(...pts.map(([x, y]) => Math.hypot(x, y))) * WINDOW, fit: false };
  }
  for (let radius = START_RADIUS; ; radius *= GROWTH) {
    const shape = generate({ ...base, radius });
    const view = slabView(shape);
    if (view.count >= SLAB_VERTICES || radius * GROWTH > MAX_RADIUS || shape.truncated) {
      return { shape, pts: view.pts, half: view.radius * WINDOW, fit: false };
    }
  }
}

self.onmessage = ({ data: { id, labels, rings, side, affine, size } }) => {
  try {
    const { shape, pts, half, fit } = picture(labels, rings, side, affine);
    const c = size / 2;
    const s = (fit ? c - FIT_MARGIN : c) / half;
    const edges = shape.edges.filter(([a, b]) => pts[a] && pts[b]);
    const segs = new Float32Array(edges.length * 4);
    edges.forEach(([a, b], k) => {
      segs.set([c + pts[a][0] * s, c - pts[a][1] * s, c + pts[b][0] * s, c - pts[b][1] * s], k * 4);
    });
    const opacity = affine ? FLAT_OPACITY : Math.min(0.95, Math.max(0.12, 7 / Math.sqrt(edges.length)));
    self.postMessage({ id, segs, opacity }, [segs.buffer]);
  } catch (err) {
    self.postMessage({ id, error: err instanceof Error ? err.message : String(err) });
  }
};
