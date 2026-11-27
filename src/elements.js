// Symmetry-group orders and element counts for linear Coxeter diagrams.
import { numerator, subscript } from './names.js';

const factorial = (n) => (n <= 1 ? 1 : n * factorial(n - 1));

/**
 * Order of the Coxeter group of a linear diagram segment.
 * @param {number} nodes number of nodes
 * @param {string[]} labels branch labels (length nodes - 1)
 * @returns {number} Infinity for affine / unknown groups
 */
function segmentOrder(nodes, labels) {
  if (nodes === 0) return 1;
  if (nodes === 1) return 2;
  const m = labels.map(numerator);
  if (m.some((v) => !Number.isFinite(v))) return Infinity;
  if (nodes === 2) return 2 * m[0];
  if (m.includes(5)) return nodes === 3 ? 120 : nodes === 4 ? 14400 : Infinity;
  if (m.every((v) => v === 3)) return factorial(nodes + 1);
  const innerAll3 = m.slice(1, -1).every((v) => v === 3);
  const bType = (m[0] === 4 && m.at(-1) === 3) || (m[0] === 3 && m.at(-1) === 4);
  if (innerAll3 && bType) return 2 ** nodes * factorial(nodes);
  if (m.join() === '3,4,3') return 1152;
  return Infinity;
}

/** @param {string[]} sym Schläfli symbol entries */
export const groupOrder = (sym) => segmentOrder(sym.length + 1, sym);

/**
 * Number of j-faces of the regular polytope {sym}, j = 0 .. n-1.
 * N_j = |G| / (|G(first j nodes)| * |G(nodes after j)|).
 * @param {string[]} sym
 * @returns {number[] | null} null when the group is infinite (honeycombs)
 */
export function elementCounts(sym) {
  const n = sym.length + 1;
  const order = groupOrder(sym);
  if (!Number.isFinite(order)) return null;
  return Array.from({ length: n }, (_, j) => {
    const left = segmentOrder(j, sym.slice(0, Math.max(j - 1, 0)));
    const right = segmentOrder(n - 1 - j, sym.slice(j + 1));
    return Math.round(order / (left * right));
  });
}

const AFFINE_LABELS = {
  '∞': 'Ĩ₁', '4,4': 'C̃₂', '3,6': 'G̃₂', '6,3': 'G̃₂', '4,3,4': 'C̃₃',
  '3,3,4,3': 'F̃₄', '3,4,3,3': 'F̃₄',
};

/**
 * Name of the symmetry group of a linear diagram, e.g. "B₃", "H₄", "C̃₃".
 * @param {string[]} sym
 * @param {boolean} affine
 */
export function groupLabel(sym, affine) {
  const rank = sym.length + 1;
  if (affine) return AFFINE_LABELS[sym.join(',')] ?? `C̃${subscript(rank - 1)}`;
  const m = sym.map(numerator);
  if (rank === 2) return `I₂(${m[0]})`;
  if (m.includes(5)) return `H${subscript(rank)}`;
  if (m.every((v) => v === 3)) return `A${subscript(rank)}`;
  if (sym.join(',') === '3,4,3') return 'F₄';
  return `B${subscript(rank)}`;
}

/** Group label with its order, e.g. "B₃（位数 48）". */
export function groupText(sym, affine) {
  const order = groupOrder(sym);
  const tail = Number.isFinite(order) ? `位数 ${order.toLocaleString()}` : '無限群';
  return `${groupLabel(sym, affine)}（${tail}）`;
}
