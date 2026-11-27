// Small 2D line drawing of a regular polytope, used as an icon in the family tree.
import { generate } from './coxeter.js';
import { linearMatrix } from './catalog.js';
import { parseSym } from './names.js';

/** Patch size of honeycombs, by dimension of the tiled space. */
const PATCH_RADIUS = { 2: 2.4, 3: 1.6 };
const DEFAULT_PATCH = 1.2;

function rotate3([x, y, z]) {
  const [a, b] = [0.62, 0.42];
  const x1 = x * Math.cos(a) + z * Math.sin(a);
  const z1 = -x * Math.sin(a) + z * Math.cos(a);
  return [x1, y * Math.cos(b) - z1 * Math.sin(b)];
}

/** Fixed oblique projection for dimension ≥ 4 (two orthonormal directions). */
function obliqueBasis(n) {
  const u = Array.from({ length: n }, (_, i) => Math.cos(2.1 * i + 0.3));
  const w0 = Array.from({ length: n }, (_, i) => Math.sin(1.7 * i + 1.1));
  const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
  const unit = (a) => a.map((x) => x / Math.hypot(...a));
  const uu = unit(u);
  const w = unit(w0.map((x, i) => x - dot(w0, uu) * uu[i]));
  return (v) => [dot(v, uu), dot(v, w)];
}

export function projector(dim) {
  if (dim === 1) return (v) => [v[0], 0];
  if (dim === 2) return (v) => [v[0], v[1]];
  if (dim === 3) return rotate3;
  return obliqueBasis(dim);
}

/** Turn a polygon so that one edge lies flat at the bottom. */
function uprightPolygon(data, pts, entry) {
  if (entry.sym.length !== 1 || entry.affine) return pts;
  const [a, b] = data.edges[0];
  const mid = [(pts[a][0] + pts[b][0]) / 2, (pts[a][1] + pts[b][1]) / 2];
  const t = -Math.PI / 2 - Math.atan2(mid[1], mid[0]);
  return pts.map(([x, y]) => [x * Math.cos(t) - y * Math.sin(t), x * Math.sin(t) + y * Math.cos(t)]);
}

/**
 * Edges of the shape as an SVG path fitted into a size×size box.
 * @param {{sym: string[], affine?: boolean}} entry
 * @param {number} size
 * @returns {{d: string, opacity: number} | null}
 */
export function thumbnailPath(entry, size) {
  const symbol = entry.sym.map(parseSym);
  const dim = entry.sym.length + (entry.affine ? 0 : 1);
  let data;
  try {
    data = generate({
      m: linearMatrix(symbol),
      rings: [1, ...symbol.map(() => 0)],
      affine: Boolean(entry.affine),
      radius: PATCH_RADIUS[dim] ?? DEFAULT_PATCH,
    });
  } catch {
    return null;
  }
  const project = projector(data.vertices[0].length);
  const pts = uprightPolygon(data, data.vertices.map(project), entry);
  const r = Math.max(...pts.map(([x, y]) => Math.hypot(x, y)), 1e-9);
  const half = size / 2;
  const s = (half - 1) / r;
  const at = ([x, y]) => `${(half + x * s).toFixed(1)},${(half - y * s).toFixed(1)}`;
  const d = data.edges.map(([a, b]) => `M${at(pts[a])}L${at(pts[b])}`).join('');
  const opacity = Math.min(0.95, Math.max(0.25, 6 / Math.sqrt(data.edges.length)));
  return { d, opacity };
}
