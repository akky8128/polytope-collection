// Plain-language reading of a Schläfli symbol.
import { elementLabel } from './names.js';
import { regularEntry } from './regular.js';

function polygonReading(s) {
  if (s === '∞') return '同じ長さの辺が、一直線上に限りなく続く';
  const [p, q] = s.split('/');
  if (q) return `円の上に並べた${p}個の点を、${q}つ先の点へと順に結んでできる星形`;
  return `${p}本の同じ長さの辺で囲まれる`;
}

/**
 * {4,3} → 「正方形が、1つの頂点のまわりに3枚ずつ集まる」
 * @param {string[]} sym
 * @returns {string}
 */
export function readingOf(sym) {
  if (sym.length === 1) return polygonReading(sym[0]);
  const facet = regularEntry(sym.slice(0, -1)).name;
  const unit = sym.length === 2 ? '枚' : '個';
  return `${facet}が、1つの${elementLabel(sym.length - 2)}のまわりに${sym.at(-1)}${unit}ずつ集まる`;
}
