// Editing a diagram {labels, rings, side} within what the player may use (caps).
// Every function returns a new diagram; the side node's ring is always the last entry of rings.
import { BRANCH_VALUES, MAX_NODES } from './diagram.js';

/**
 * @typedef {{maxNodes:number, ringMode:'fixed'|'free', hollow:boolean, labels:number[], branch:boolean}} Caps
 * ringMode 'fixed': only the first node is ringed and rings cannot be changed.
 */

/** @type {Caps} everything (the free editor) */
export const ALL_CAPS = { maxNodes: MAX_NODES, ringMode: 'free', hollow: true, labels: BRANCH_VALUES, branch: true };

const chainLength = (d) => d.labels.length + 1;
const nodeCount = (d) => chainLength(d) + (d.side ? 1 : 0);
const fixedRings = (n) => Array.from({ length: n }, (_, i) => (i === 0 ? 1 : 0));

/** Bring a diagram inside the caps (used when they change or a diagram is loaded). */
export function clampToCaps(d, caps) {
  let next = d;
  if (next.side && !caps.branch) next = removeSide(next);
  while (nodeCount(next) > caps.maxNodes && chainLength(next) > 1) next = removeNode(next, caps);
  const labels = next.labels.map((m) => (caps.labels.includes(m) ? m : 3));
  const side = next.side && !caps.labels.includes(next.side.label) ? { ...next.side, label: 3 } : next.side;
  let rings = next.rings.map((r) => (r === 2 && !caps.hollow ? 1 : r));
  if (caps.ringMode === 'fixed') rings = fixedRings(rings.length);
  if (!rings.some(Boolean)) rings = [1, ...rings.slice(1)];
  return { labels, rings, side };
}

/** Next state of a node: off → ringed → hollow → off (hollow only when allowed). */
export function cycleNode(d, i, caps) {
  if (caps.ringMode === 'fixed') return d;
  const states = caps.hollow ? [0, 1, 2] : [0, 1];
  const rings = d.rings.map((r, k) => (k === i ? states[(states.indexOf(r) + 1) % states.length] : r));
  return rings.some(Boolean) ? { ...d, rings } : d;
}

export function addNode(d, caps) {
  if (nodeCount(d) >= caps.maxNodes) return d;
  const n = chainLength(d);
  const rings = [...d.rings.slice(0, n), 0, ...d.rings.slice(n)];
  return { ...d, labels: [...d.labels, 3], rings };
}

export function removeNode(d, caps) {
  const n = chainLength(d);
  if (n <= 1) return d;
  let next = { ...d, labels: d.labels.slice(0, -1), rings: [...d.rings.slice(0, n - 1), ...d.rings.slice(n)] };
  if (next.side && next.side.at > chainLength(next) - 2) next = removeSide(next);
  const rings = caps?.ringMode === 'fixed' ? fixedRings(next.rings.length) : next.rings;
  return { ...next, rings: rings.some(Boolean) ? rings : [1, ...rings.slice(1)] };
}

function removeSide(d) {
  const rings = d.rings.slice(0, -1);
  return { ...d, side: null, rings: rings.some(Boolean) ? rings : [1, ...rings.slice(1)] };
}

/** A side node can hang from an inner node of a chain of at least three. */
export const canBranch = (d, caps) => caps.branch && (d.side || (chainLength(d) >= 3 && nodeCount(d) < caps.maxNodes));

export function toggleSide(d, caps) {
  if (d.side) return removeSide(d);
  if (!canBranch(d, caps)) return d;
  return { ...d, side: { at: 1, label: 3 }, rings: [...d.rings, 0] };
}

export function moveSide(d, step) {
  if (!d.side) return d;
  const at = Math.min(chainLength(d) - 2, Math.max(1, d.side.at + step));
  return { ...d, side: { ...d.side, at } };
}

export const setLabel = (d, i, m) => ({ ...d, labels: d.labels.map((v, k) => (k === i ? m : v)) });
export const setSideLabel = (d, m) => (d.side ? { ...d, side: { ...d.side, label: m } } : d);
