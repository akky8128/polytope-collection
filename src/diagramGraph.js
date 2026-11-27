// Coxeter diagrams as small trees: a chain of nodes with branch labels, plus at most one
// side node hanging from an inner chain node. Node states: 0 off, 1 ringed, 2 hollow (snub).
import { subscript } from './names.js';
import { groupOrder, groupLabel } from './elements.js';

export const OFF = 0;
export const RING = 1;
export const HOLLOW = 2;
/** The star label 5/2 is stored as 2.5. */
export const STAR = 2.5;
const EPS = 1e-7;

/** @typedef {{labels: number[], rings: number[], side: {at: number, label: number} | null}} Diagram */

/** Label as written in a Schläfli symbol ('5/2' for the star label). */
export const labelText = (m) => (m === STAR ? '5/2' : String(m));
/** Numerator of a label (5 for 5/2): odd numerators tie the two mirrors into one conjugacy class. */
const numer = (m) => (m === STAR ? 5 : m);

export const nodeCount = (d) => d.labels.length + 1 + (d.side ? 1 : 0);

/** Branches [a, b, m] (label 2 included). */
export function branches(d) {
  const list = d.labels.map((m, i) => [i, i + 1, m]);
  if (d.side) list.push([d.side.at, d.labels.length + 1, d.side.label]);
  return list;
}

/** Coxeter matrix (2 where no branch is drawn). */
export function matrixOf(d) {
  const n = nodeCount(d);
  const m = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 2)));
  branches(d).forEach(([a, b, v]) => { m[a][b] = v; m[b][a] = v; });
  return m;
}

/** Connected components (label 2 = no branch), each with its own branches. */
export function componentsOf(d) {
  const n = nodeCount(d);
  const parent = Array.from({ length: n }, (_, i) => i);
  const find = (i) => (parent[i] === i ? i : (parent[i] = find(parent[i])));
  const links = branches(d).filter(([, , m]) => m !== 2);
  links.forEach(([a, b]) => { parent[find(a)] = find(b); });
  const groups = new Map();
  for (let i = 0; i < n; i++) groups.set(find(i), [...(groups.get(find(i)) ?? []), i]);
  return [...groups.values()].map((nodes) => ({
    nodes,
    links: links.filter(([a]) => nodes.includes(a)),
  }));
}

/** Eigenvalues of a small symmetric matrix (Jacobi rotations). */
function eigenvalues(a0) {
  const n = a0.length;
  const a = a0.map((r) => [...r]);
  for (let sweep = 0; sweep < 60; sweep++) {
    let off = 0;
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) off += a[i][j] ** 2;
    if (off < 1e-20) break;
    for (let p = 0; p < n; p++) {
      for (let q = p + 1; q < n; q++) {
        if (Math.abs(a[p][q]) < 1e-15) continue;
        const theta = (a[q][q] - a[p][p]) / (2 * a[p][q]);
        const t = Math.sign(theta || 1) / (Math.abs(theta) + Math.sqrt(theta * theta + 1));
        const c = 1 / Math.sqrt(t * t + 1);
        const s = t * c;
        for (let k = 0; k < n; k++) {
          const akp = a[k][p];
          const akq = a[k][q];
          a[k][p] = c * akp - s * akq;
          a[k][q] = s * akp + c * akq;
        }
        for (let k = 0; k < n; k++) {
          const apk = a[p][k];
          const aqk = a[q][k];
          a[p][k] = c * apk - s * aqk;
          a[q][k] = s * apk + c * aqk;
        }
      }
    }
  }
  return a.map((r, i) => r[i]);
}

/** 'finite' | 'affine' | 'hyperbolic' from the Gram matrix of one component. */
function componentKind(m, nodes) {
  const g = nodes.map((i) => nodes.map((j) => (i === j ? 1 : -Math.cos(Math.PI / m[i][j]))));
  const ev = eigenvalues(g);
  const zero = ev.filter((v) => Math.abs(v) < EPS).length;
  if (ev.every((v) => v > EPS)) return 'finite';
  if (zero === 1 && ev.every((v) => v > -EPS)) return 'affine';
  return 'hyperbolic';
}

/** Order the nodes of a path-shaped component from one end; null if it branches. */
function pathOf(comp) {
  const deg = new Map(comp.nodes.map((i) => [i, 0]));
  comp.links.forEach(([a, b]) => { deg.set(a, deg.get(a) + 1); deg.set(b, deg.get(b) + 1); });
  if ([...deg.values()].some((v) => v > 2)) return null;
  const start = comp.nodes.find((i) => deg.get(i) <= 1);
  const order = [start];
  const labels = [];
  while (order.length < comp.nodes.length) {
    const last = order.at(-1);
    const link = comp.links.find(([a, b]) => (a === last && !order.includes(b)) || (b === last && !order.includes(a)));
    order.push(link[0] === last ? link[1] : link[0]);
    labels.push(link[2]);
  }
  return { order, labels };
}

/** Arm lengths around the branch node of a Y-shaped component with all labels 3. */
function armsOf(comp) {
  if (comp.links.some(([, , m]) => m !== 3)) return null;
  const nbr = (i) => comp.links.filter(([a, b]) => a === i || b === i).map(([a, b]) => (a === i ? b : a));
  const center = comp.nodes.find((i) => nbr(i).length === 3);
  if (center === undefined) return null;
  return nbr(center).map((start) => {
    let len = 1;
    let prev = center;
    let cur = start;
    for (;;) {
      const next = nbr(cur).filter((x) => x !== prev);
      if (next.length === 0) return len;
      prev = cur;
      [cur] = next;
      len++;
    }
  }).sort((x, y) => x - y);
}

const factorial = (n) => (n <= 1 ? 1 : n * factorial(n - 1));
const E_ORDER = { '1,2,2': 51840, '1,2,3': 2903040, '1,2,4': 696729600 };

/** Order of a finite connected component (Infinity when unknown). */
function componentOrder(comp) {
  const path = pathOf(comp);
  if (path) return groupOrder(path.labels.map(labelText));
  const arms = armsOf(comp);
  if (!arms) return Infinity;
  const n = comp.nodes.length;
  if (arms[0] === 1 && arms[1] === 1) return 2 ** (n - 1) * factorial(n); // D_n
  return E_ORDER[arms.join(',')] ?? Infinity;
}

function componentLabel(comp, kind) {
  const n = comp.nodes.length;
  const path = pathOf(comp);
  if (path) {
    if (n === 1) return 'A₁';
    if (n === 2 && kind === 'finite' && { 3: 'A₂', 4: 'B₂' }[path.labels[0]]) return { 3: 'A₂', 4: 'B₂' }[path.labels[0]];
    if (n === 2 && kind === 'finite') return `I₂(${labelText(path.labels[0])})`;
    return groupLabel(path.labels.map(labelText), kind === 'affine');
  }
  const arms = armsOf(comp);
  if (kind === 'affine') return `${comp.links.some(([, , m]) => m === 4) ? 'B̃' : 'D̃'}${subscript(n - 1)}`;
  if (arms && arms[0] === 1 && arms[1] === 1) return `D${subscript(n)}`;
  return `E${subscript(n)}`;
}

/** Subdiagram on some nodes (for stabilisers). */
function induced(d, nodes) {
  const comps = componentsOf(d).map((c) => ({
    nodes: c.nodes.filter((i) => nodes.includes(i)),
    links: c.links.filter(([a, b]) => nodes.includes(a) && nodes.includes(b)),
  })).filter((c) => c.nodes.length);
  // split again: removing nodes can disconnect a component
  return comps.flatMap((c) => {
    const parent = new Map(c.nodes.map((i) => [i, i]));
    const find = (i) => (parent.get(i) === i ? i : find(parent.get(i)));
    c.links.forEach(([a, b]) => parent.set(find(a), find(b)));
    const groups = new Map();
    c.nodes.forEach((i) => groups.set(find(i), [...(groups.get(find(i)) ?? []), i]));
    return [...groups.values()].map((ns) => ({ nodes: ns, links: c.links.filter(([a]) => ns.includes(a)) }));
  });
}

/** Valid alternation: a branch with an odd label must not join a hollow and a non-hollow node. */
export function alternationOk(d) {
  return branches(d).every(([a, b, m]) => numer(m) % 2 === 0 || (d.rings[a] === HOLLOW) === (d.rings[b] === HOLLOW));
}

/** Star components (with 5/2) must be one of the Schwarz-triangle families that close up. */
const STAR_FAMILIES = new Set([
  '2.5', '2.5,5', '2.5,3', '2.5,5,3', '5,2.5,5', '5,3,2.5', '2.5,3,5', '2.5,5,2.5', '3,2.5,5',
  '3,3,2.5', '3,5,2.5', '5,2.5,3',
]);
export function starsOk(d) {
  return componentsOf(d).every((c) => {
    if (!c.links.some(([, , m]) => m === STAR)) return true;
    const path = pathOf(c);
    if (!path) return false;
    const k = path.labels.join(',');
    return STAR_FAMILIES.has(k) || STAR_FAMILIES.has([...path.labels].reverse().join(','));
  });
}

/**
 * Type, symmetry and size of any diagram.
 * @param {Diagram} d
 */
export function graphInfo(d) {
  const m = matrixOf(d);
  const comps = componentsOf(d);
  const kinds = comps.map((c) => componentKind(m, c.nodes));
  let kind = 'finite';
  if (kinds.includes('hyperbolic')) kind = 'hyperbolic';
  else if (kinds.includes('affine')) kind = kinds.length === 1 ? 'affine' : 'product-affine';
  const active = (i) => d.rings[i] !== OFF;
  const hollow = d.rings.some((r) => r === HOLLOW);
  const base = { kind, connected: comps.length === 1, hollow, star: d.labels.includes(STAR) || d.side?.label === STAR };
  if (kind === 'hyperbolic' || kind === 'product-affine') return base;
  const dim = kind === 'affine' ? nodeCount(d) - 1
    : comps.filter((c) => c.nodes.some(active)).reduce((s, c) => s + c.nodes.length, 0);
  const group = comps.map((c, i) => componentLabel(c, kinds[i])).join(' × ');
  if (kind === 'affine') return { ...base, dim, group, order: Infinity, vertices: Infinity };
  const order = comps.reduce((s, c) => s * componentOrder(c), 1);
  const off = d.rings.map((r, i) => (r === OFF ? i : -1)).filter((i) => i >= 0);
  const stab = induced(d, off).reduce((s, c) => s * componentOrder(c), 1);
  const vertices = order / stab / (hollow ? 2 : 1);
  return { ...base, dim, group, order, vertices };
}
