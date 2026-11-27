// Regular polytopes & honeycombs, arranged by Schläfli symbol.
// Symbols are string arrays ('5/2', '∞') so fractions stay exact for display.
import { polygonName } from './names.js';

/**
 * @typedef {{sym: string[], name: string, affine?: boolean, radius?: number}} RegularEntry
 */

const E = (sym, name, extra = {}) => ({ sym, name, ...extra });
const AFF = { affine: true };
const AFF4 = { affine: true, radius: 2 };

/** @type {RegularEntry[]} */
export const REGULARS = [
  // polygons
  ...[3, 4, 5, 6, 7, 8, 9, 10, 12].map((p) => E([`${p}`], polygonName(p))),
  E(['5/2'], '五芒星'), E(['7/2'], '七芒星'), E(['7/3'], '鋭い七芒星'), E(['8/3'], '八芒星'),
  E(['∞'], '無限多角形', AFF),
  // polyhedra & plane tilings
  E(['3', '3'], '正四面体'), E(['4', '3'], '立方体'), E(['3', '4'], '正八面体'),
  E(['5', '3'], '正十二面体'), E(['3', '5'], '正二十面体'),
  E(['5/2', '5'], '小星型十二面体'), E(['5', '5/2'], '大十二面体'),
  E(['5/2', '3'], '大星型十二面体'), E(['3', '5/2'], '大二十面体'),
  E(['4', '4'], '正方形タイル', AFF), E(['3', '6'], '三角形タイル', AFF), E(['6', '3'], '六角形タイル', AFF),
  // 4-polytopes & space honeycomb
  E(['3', '3', '3'], '5胞体'), E(['4', '3', '3'], '8胞体'), E(['3', '3', '4'], '16胞体'),
  E(['3', '4', '3'], '24胞体'), E(['5', '3', '3'], '120胞体'), E(['3', '3', '5'], '600胞体'),
  E(['3', '5', '5/2'], '二十面体的120胞体'), E(['5/2', '5', '3'], '小星型120胞体'),
  E(['5', '5/2', '5'], '大120胞体'), E(['5', '3', '5/2'], '巨大120胞体'),
  E(['5/2', '3', '5'], '大星型120胞体'), E(['5/2', '5', '5/2'], '巨大星型120胞体'),
  E(['5', '5/2', '3'], '大巨大120胞体'), E(['3', '5/2', '5'], '大二十面体的120胞体'),
  E(['3', '3', '5/2'], '巨大600胞体'), E(['5/2', '3', '3'], '大巨大星型120胞体'),
  E(['4', '3', '4'], '立方体充填', AFF),
  // 4D honeycombs
  E(['4', '3', '3', '4'], '8胞体充填', AFF4),
  E(['3', '3', '4', '3'], '16胞体充填', AFF4),
  E(['3', '4', '3', '3'], '24胞体充填', AFF4),
];

const rep = (s, n) => new Array(Math.max(n, 0)).fill(s);
const key = (sym) => sym.join(',');

/** @param {string[]} sym @returns {RegularEntry | undefined} */
export const lookup = (sym) => REGULARS.find((e) => key(e.sym) === key(sym));

/**
 * Entry for any regular symbol, with generic names for the infinite families.
 * @param {string[]} sym
 * @returns {RegularEntry}
 */
export function regularEntry(sym) {
  const found = lookup(sym);
  if (found) return found;
  const n = sym.length + 1;
  if (n === 2) return { sym, name: polygonName(Number(sym[0])) };
  if (key(sym) === key(rep('3', n - 1))) return { sym, name: `${n}単体` };
  if (sym[0] === '4' && sym.at(-1) === '4') return { sym, name: `${n - 1}次元立方体充填`, ...AFF4 };
  if (sym[0] === '4') return { sym, name: `${n}次元超立方体` };
  return { sym, name: `${n}次元正軸体` };
}

/** Family that an entry belongs to, for generic descriptions. */
export function familyOf(sym) {
  const n = sym.length + 1;
  if (n === 2) return { 3: 'simplex', 4: 'cube' }[sym[0]] ?? null;
  if (key(sym) === key(rep('3', n - 1))) return 'simplex';
  if (sym[0] === '4' && sym.at(-1) === '4') return 'cubicHoneycomb';
  if (key(sym) === key(['4', ...rep('3', n - 2)])) return 'cube';
  if (key(sym) === key([...rep('3', n - 2), '4'])) return 'orthoplex';
  return null;
}

/** Overview: rows = dimension, columns = infinite families + exceptional ones. */
export const OVERVIEW = [2, 3, 4, 5, 6, 7, 8].map((n) => ({
  n,
  families: n === 2
    ? [['3'], ['4'], ['4'], ['4', '4']].map(regularEntry)
    : [rep('3', n - 1), ['4', ...rep('3', n - 2)], [...rep('3', n - 2), '4'], ['4', ...rep('3', n - 2), '4']]
      .map(regularEntry),
  others: {
    2: ['5', '6', '7', '8', '9', '10', '12', '5/2', '7/2', '7/3', '8/3', '3,6', '6,3', '∞'],
    3: ['5,3', '3,5', '5/2,5', '5,5/2', '5/2,3', '3,5/2'],
    4: ['3,4,3', '5,3,3', '3,3,5', '3,5,5/2', '5/2,5,3', '5,5/2,5', '5,3,5/2', '5/2,3,5',
      '5/2,5,5/2', '5,5/2,3', '3,5/2,5', '3,3,5/2', '5/2,3,3', '3,3,4,3', '3,4,3,3'],
  }[n]?.map((s) => regularEntry(s.split(','))) ?? [],
}));

/** {p,q} grid. */
export const PQ_VALUES = ['3', '4', '5', '6', '5/2'];
/** {p,q,r} grid axes: cells {p,q} and vertex figures {q,r}. */
export const POLYHEDRA = [['3', '3'], ['4', '3'], ['3', '4'], ['5', '3'], ['3', '5'],
  ['5/2', '5'], ['5', '5/2'], ['5/2', '3'], ['3', '5/2'], ['4', '4'], ['6', '3'], ['3', '6']];

/** Classify an {p,q} cell that has no entry. */
export function classifyPQ(p, q) {
  if (p.includes('/') || q.includes('/')) return 'none';
  return (Number(p) - 2) * (Number(q) - 2) > 4 ? 'hyperbolic' : 'none';
}

export const isStar = (e) => e.sym.some((s) => s.includes('/'));
export const kindOf = (e) => (e.affine ? 'euclid' : isStar(e) ? 'star' : 'sphere');

/** Short category label for the info card, e.g. "正多面体", "3次元の正充填". */
export function categoryOf(e) {
  const n = e.sym.length + 1;
  if (e.affine) return `${n - 1}次元の正充填`;
  const star = isStar(e);
  if (n === 2) return star ? '星型正多角形' : '正多角形';
  if (n === 3) return star ? '星型正多面体（ケプラー＝ポアンソ）' : '正多面体（プラトンの立体）';
  if (n === 4) return star ? '星型正多胞体（シュレーフリ＝ヘス）' : '4次元正多胞体';
  return `${n}次元正多胞体`;
}
