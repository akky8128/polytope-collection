// Alternation (hollow nodes, "snub"): keep every other vertex of a Wythoff shape.
// The seed is moved so that every kind of edge has the same length; if that is impossible
// the alternation is not uniform and an error is thrown.
import { buildMirrors, seedPoint, reflect, keyOf, dot } from './mirrors.js';

const MAX_VERTICES = 20000;
const UNIFORM_TOL = 1e-9; // objective below this = all edge kinds equal
const DIST_TOL = 1e-6;
const MAX_FACE = 12; // longest face cycle looked for in plane tilings

export class NotUniformError extends Error {}

/** Distances from the seed to the points that must be its neighbours. */
function edgeLengths(p, gens, m, rings, hollow) {
  const n = gens.length;
  const R = (x, i) => reflect(x, ...gens[i]);
  const pts = [];
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) if (hollow[i] && hollow[j]) pts.push(R(R(p, j), i));
  }
  for (let k = 0; k < n; k++) if (rings[k] && !hollow[k]) pts.push(R(p, k));
  for (let i = 0; i < n; i++) {
    if (!hollow[i]) continue;
    for (let k = 0; k < n; k++) if (!hollow[k] && m[i][k] > 2) pts.push(R(R(R(p, i), k), i));
  }
  return pts.map((c) => Math.hypot(...c.map((v, t) => v - p[t]))).filter((l) => l > 1e-9);
}

/** Minimise f over R^k (Nelder–Mead). */
function minimise(f, start, iterations = 600) {
  const k = start.length;
  let simplex = [start, ...start.map((_, i) => start.map((v, j) => (i === j ? v + 0.4 : v)))]
    .map((x) => ({ x, y: f(x) }));
  for (let it = 0; it < iterations; it++) {
    simplex.sort((a, b) => a.y - b.y);
    if (simplex.at(-1).y - simplex[0].y < 1e-16 && simplex[0].y < UNIFORM_TOL) break;
    const centroid = Array.from({ length: k }, (_, j) => simplex.slice(0, -1).reduce((s, p) => s + p.x[j], 0) / k);
    const worst = simplex.at(-1);
    const at = (t) => { const x = centroid.map((c, j) => c + t * (worst.x[j] - c)); return { x, y: f(x) }; };
    const r = at(-1);
    if (r.y < simplex[0].y) { const e = at(-2); simplex[k] = e.y < r.y ? e : r; continue; }
    if (r.y < simplex[k - 1].y) { simplex[k] = r; continue; }
    const c = at(r.y < worst.y ? -0.5 : 0.5);
    if (c.y < Math.min(r.y, worst.y)) { simplex[k] = c; continue; }
    const best = simplex[0].x;
    simplex = simplex.map((p, i) => (i === 0 ? p : (() => {
      const x = p.x.map((v, j) => best[j] + 0.5 * (v - best[j]));
      return { x, y: f(x) };
    })()));
  }
  simplex.sort((a, b) => a.y - b.y);
  return simplex[0];
}

/** Distances of the seed from the mirrors that make the alternation uniform. */
function uniformWeights(mirrors, gens, m, rings, hollow, affine) {
  const active = rings.map((r, i) => (r || hollow[i] ? i : -1)).filter((i) => i >= 0);
  const free = active.slice(1);
  const weightsOf = (x) => rings.map((_, i) => {
    if (i === active[0]) return 1;
    const k = free.indexOf(i);
    return k >= 0 ? Math.exp(x[k]) : 0;
  });
  const cost = (x) => {
    const L = edgeLengths(seedPoint(mirrors, weightsOf(x), affine), gens, m, rings, hollow);
    if (L.length === 0) return Infinity;
    const mean = L.reduce((s, v) => s + v, 0) / L.length;
    return L.reduce((s, v) => s + (v / mean - 1) ** 2, 0);
  };
  if (free.length === 0) {
    if (!Number.isFinite(cost([]))) throw new NotUniformError('alternation has no edges');
    return weightsOf([]);
  }
  const starts = [free.map(() => 0), free.map(() => 0.7), free.map(() => -0.7), free.map((_, i) => (i % 2 ? 0.5 : -0.5))];
  const best = starts.map((s) => minimise(cost, s)).sort((a, b) => a.y - b.y)[0];
  if (!(best.y < UNIFORM_TOL)) throw new NotUniformError('alternation is not uniform');
  return weightsOf(best.x);
}

/** Pairs of points at distance L (grid hashing). */
function edgesAt(vertices, L) {
  const cell = (x) => x.map((v) => Math.floor(v / L));
  const grid = new Map();
  vertices.forEach((v, i) => {
    const k = cell(v).join(',');
    grid.set(k, [...(grid.get(k) ?? []), i]);
  });
  const offsets = vertices[0].reduce((acc) => acc.flatMap((o) => [-1, 0, 1].map((d) => [...o, d])), [[]]);
  const edges = [];
  vertices.forEach((v, i) => {
    const c = cell(v);
    offsets.forEach((o) => {
      (grid.get(c.map((x, t) => x + o[t]).join(',')) ?? []).forEach((j) => {
        if (j > i && Math.abs(Math.hypot(...v.map((x, t) => x - vertices[j][t])) - L) < DIST_TOL * L) edges.push([i, j]);
      });
    });
  });
  return edges;
}

const sub = (a, b) => a.map((v, i) => v - b[i]);

/** 2-faces of a finite polytope centred at the origin: planar cycles whose plane faces outward. */
function polytopeFaces(V, adj) {
  const faces = [];
  const seen = new Set();
  V.forEach((v, vi) => {
    const nb = adj[vi];
    for (let x = 0; x < nb.length; x++) {
      for (let y = x + 1; y < nb.length; y++) {
        const e1 = sub(V[nb[x]], v);
        const u1 = e1.map((t) => t / Math.hypot(...e1));
        const e2 = sub(V[nb[y]], v);
        const w = sub(e2, u1.map((t) => t * dot(e2, u1)));
        if (Math.hypot(...w) < 1e-6) continue;
        const u2 = w.map((t) => t / Math.hypot(...w));
        const S = [];
        V.forEach((q, qi) => {
          const d = sub(q, v);
          const r = sub(sub(d, u1.map((t) => t * dot(d, u1))), u2.map((t) => t * dot(d, u2)));
          if (Math.hypot(...r) < 1e-6) S.push(qi);
        });
        const key = [...S].sort((a, b) => a - b).join('_');
        if (S.length < 3 || seen.has(key)) continue;
        seen.add(key);
        const c = V[0].map((_, i) => S.reduce((s, q) => s + V[q][i], 0) / S.length);
        const cc = dot(c, c);
        if (cc < 1e-9 || V.some((q) => dot(q, c) > cc + 1e-7)) continue; // cuts through the inside
        const ang = (q) => { const d = sub(V[q], c); return Math.atan2(dot(d, u2), dot(d, u1)); };
        const cycle = [...S].sort((a, b) => ang(a) - ang(b));
        const closed = cycle.every((q, i) => adj[q].includes(cycle[(i + 1) % cycle.length]));
        // An apex joined to every corner makes the polygon an equator (of an octahedron, an
        // icosahedron's vertex figure, …), not a face; uniform polytopes have no such pyramids.
        const equator = cycle.length >= 4 && adj[cycle[0]].some((q) => !S.includes(q) && cycle.every((r) => adj[q].includes(r)));
        if (closed && !equator) faces.push(cycle);
      }
    }
  });
  return faces;
}

/** Faces of a plane tiling patch: trace each region to the left of every directed edge. */
function tilingFaces(V, adj) {
  const angle = (a, b) => Math.atan2(V[b][1] - V[a][1], V[b][0] - V[a][0]);
  const around = adj.map((nb, v) => [...nb].sort((a, b) => angle(v, a) - angle(v, b)));
  const used = new Set();
  const faces = [];
  around.forEach((nb, start) => nb.forEach((first) => {
    if (used.has(`${start}>${first}`)) return;
    const cycle = [start];
    let [u, v] = [start, first];
    for (let step = 0; step < MAX_FACE + 1 && v !== start; step++) {
      used.add(`${u}>${v}`);
      cycle.push(v);
      const list = around[v];
      const next = list[(list.indexOf(u) - 1 + list.length) % list.length];
      [u, v] = [v, next];
    }
    used.add(`${u}>${v}`);
    if (v !== start || cycle.length > MAX_FACE) return;
    const area = cycle.reduce((s, a, i) => {
      const b = cycle[(i + 1) % cycle.length];
      return s + V[a][0] * V[b][1] - V[b][0] * V[a][1];
    }, 0);
    if (area > 0) faces.push(cycle);
  }));
  return faces;
}

/** Faces of a honeycomb in 3 or more dimensions (all triangles for the alternated ones). */
function triangles(adj) {
  const out = [];
  adj.forEach((nb, a) => nb.forEach((b) => {
    if (b <= a) return;
    nb.forEach((c) => { if (c > b && adj[b].includes(c)) out.push([a, b, c]); });
  }));
  return out;
}

/**
 * @param {{m:number[][], rings:number[], hollow:boolean[], affine?:boolean, radius?:number}} spec
 *   rings: 1 for ringed nodes; hollow: true for hollow (alternated) nodes
 */
export function generateAlternated({ m, rings, hollow, affine = false, radius = 3.5 }) {
  const mirrors = buildMirrors(m, affine);
  const gens = mirrors.normals.map((n, i) => [n, mirrors.offsets[i]]);
  const w = uniformWeights(mirrors, gens, m, rings, hollow, affine);
  const p = seedPoint(mirrors, w, affine);
  const L = edgeLengths(p, gens, m, rings, hollow)[0];
  const limit = radius * L * (1 + 1e-6);
  const inside = (x) => !affine || Math.hypot(...sub(x, p)) <= limit;

  // Whole orbit with the parity of hollow reflections; keep the even half.
  const all = [p];
  const parity = [0];
  const index = new Map([[keyOf(p), 0]]);
  let truncated = false;
  for (let k = 0; k < all.length; k++) {
    gens.forEach(([n, c], gi) => {
      const y = reflect(all[k], n, c);
      const key = keyOf(y);
      if (index.has(key) || !inside(y)) return;
      if (all.length >= MAX_VERTICES * 2) { truncated = true; return; }
      index.set(key, all.length);
      all.push(y);
      parity.push(parity[k] ^ (hollow[gi] ? 1 : 0));
    });
  }
  const kept = all.filter((_, i) => parity[i] === 0);
  const nearest = Math.min(...kept.slice(1).map((q) => Math.hypot(...sub(q, p))));
  if (nearest < L * (1 - DIST_TOL)) throw new NotUniformError('vertices closer than an edge');

  const center = affine ? p : p.map(() => 0);
  const scale = affine ? 1 / L : 1 / Math.hypot(...p);
  const vertices = kept.map((x) => x.map((v, i) => (v - center[i]) * scale));
  const edges = edgesAt(vertices, L * scale);
  const adj = vertices.map(() => []);
  edges.forEach(([a, b]) => { adj[a].push(b); adj[b].push(a); });
  let faces;
  if (!affine) faces = polytopeFaces(vertices, adj);
  else if (vertices[0].length === 2) faces = tilingFaces(vertices, adj);
  else faces = triangles(adj);
  return { dim: p.length, vertices, edges, faces, facets: [], truncated, retrace: null };
}
