// Flat picture of a honeycomb in 3D or higher: look along a lattice direction and keep
// only a thin slab, so the repeating pattern reads like a tiling with a little depth.

const SLAB = 1.05; // half-thickness of the slab, in edge lengths
const MAX_DIRECTIONS = 10; // edge directions tried when choosing the viewing plane
const TILT = [0.24, 0.14]; // how much depth shifts a point sideways (x, y)
const ROUND = 1e3;

const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
const unit = (a) => { const l = Math.hypot(...a); return a.map((x) => x / l); };
const minus = (a, b, t) => a.map((x, i) => x - t * b[i]);

/** Distinct edge directions (up to sign) of the patch. */
function edgeDirections(vertices, edges) {
  const dirs = [];
  for (const [a, b] of edges) {
    const d = unit(vertices[b].map((x, i) => x - vertices[a][i]));
    if (!dirs.some((e) => Math.abs(Math.abs(dot(d, e)) - 1) < 1e-6)) dirs.push(d);
    if (dirs.length >= MAX_DIRECTIONS) break;
  }
  return dirs;
}

/** Orthonormal basis of R^n whose first vectors are `start` (Gram–Schmidt). */
function completeBasis(start, n) {
  const basis = [];
  const candidates = [...start, ...Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)))];
  for (const c of candidates) {
    const v = basis.reduce((acc, b) => minus(acc, b, dot(acc, b)), c);
    if (Math.hypot(...v) > 1e-6) basis.push(unit(v));
    if (basis.length === n) break;
  }
  return basis;
}

/** Plane through two edge directions that makes the most vertices line up. */
function bestPlane(vertices, edges) {
  const dirs = edgeDirections(vertices, edges);
  let best = null;
  for (let i = 0; i < dirs.length; i++) {
    for (let j = i + 1; j < dirs.length; j++) {
      const [u, w] = completeBasis([dirs[i], dirs[j]], dirs[i].length);
      const keys = new Set(vertices.map((v) => `${Math.round(dot(v, u) * ROUND)},${Math.round(dot(v, w) * ROUND)}`));
      if (!best || keys.size < best.score) best = { score: keys.size, dirs: [dirs[i], dirs[j]] };
    }
  }
  return completeBasis(best.dirs, vertices[0].length);
}

/**
 * @param {{vertices:number[][], edges:[number,number][]}} shape honeycomb patch (edge length 1)
 * @returns {{pts: (number[]|null)[], radius: number, count: number}} 2D points (null outside the slab),
 *   the in-plane radius of the slab and how many vertices it holds
 */
export function slabView(shape) {
  const [u, w, ...perp] = bestPlane(shape.vertices, shape.edges);
  let radius = 0;
  let count = 0;
  const pts = shape.vertices.map((v) => {
    const depth = perp.map((p) => dot(v, p));
    if (Math.hypot(...depth) > SLAB) return null;
    const x = dot(v, u);
    const y = dot(v, w);
    radius = Math.max(radius, Math.hypot(x, y));
    count++;
    const shift = depth.reduce((s, d, k) => [s[0] + (TILT[0] * d) / (k + 1), s[1] + (TILT[1] * d) / (k + 1)], [0, 0]);
    return [x + shift[0], y + shift[1]];
  });
  return { pts, radius, count };
}
