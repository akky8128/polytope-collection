// Families (rows) and Wythoff ring patterns (columns) of the Wythoff table.
import { groupOrder } from './elements.js';
import { prismName, subscript } from './names.js';

/** Coxeter matrix of a linear (string) diagram [a, b, ...]. */
export function linearMatrix(symbol) {
  const n = symbol.length + 1;
  return Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => {
      if (i === j) return 1;
      return Math.abs(i - j) === 1 ? symbol[Math.min(i, j)] : 2;
    })
  );
}

const REGULAR = {
  '3,3': '正四面体', '4,3': '立方体', '3,4': '正八面体',
  '5,3': '正十二面体', '3,5': '正二十面体',
  '3,3,3': '5胞体', '4,3,3': '8胞体', '3,3,4': '16胞体',
  '3,4,3': '24胞体', '5,3,3': '120胞体', '3,3,5': '600胞体',
  '4,4': '正方形タイル', '3,6': '三角形タイル', '6,3': '六角形タイル',
  '4,3,4': '立方体充填',
};

// [ring pattern, operation prefix, applied to dual?, column label]
const OPS = {
  3: [
    ['100', '', false, '正'], ['110', '切頂', false, '切頂'], ['010', '中間', false, '中間'],
    ['011', '切頂', true, '双対の切頂'], ['001', '', true, '双対'], ['101', '斜方', false, '斜方'],
    ['111', '斜方切頂', false, '斜方切頂'],
  ],
  4: [
    ['1000', '', false, '正'], ['1100', '切頂', false, '切頂'], ['0100', '中間', false, '中間'],
    ['0110', '二重切頂', false, '二重切頂'], ['0010', '中間', true, '双対の中間'],
    ['0011', '切頂', true, '双対の切頂'], ['0001', '', true, '双対'],
    ['1010', '斜方', false, '斜方'], ['0101', '斜方', true, '双対の斜方'],
    ['1001', 'ランシ', false, 'ランシ'], ['1110', '斜方切頂', false, '斜方切頂'],
    ['0111', '斜方切頂', true, '双対の斜方切頂'], ['1101', 'ランシ切頂', false, 'ランシ切頂'],
    ['1011', 'ランシ切頂', true, '双対のランシ切頂'], ['1111', '全切頂', false, '全切頂'],
  ],
};

// Well-known names (override generic names), in OPS[3] column order.
const NAMED = {
  '3,3': ['正四面体', '切頂四面体', '正八面体', '切頂四面体', '正四面体', '立方八面体', '切頂八面体'],
  '4,3': ['立方体', '切頂立方体', '立方八面体', '切頂八面体', '正八面体', '斜方立方八面体', '斜方切頂立方八面体'],
  '5,3': ['正十二面体', '切頂十二面体', '二十・十二面体', '切頂二十面体', '正二十面体', '斜方二十・十二面体', '斜方切頂二十・十二面体'],
  '4,4': ['正方形タイル', '切頂正方形タイル', '正方形タイル', '切頂正方形タイル', '正方形タイル', '正方形タイル', '切頂正方形タイル'],
  '6,3': ['六角形タイル', '切頂六角形タイル', '三・六角形タイル', '六角形タイル', '三角形タイル', '斜方三・六角形タイル', '切頂三・六角形タイル'],
};

// Cells that repeat a shape found elsewhere in the same table -> the shape's usual name.
const SAME_AS = {
  '3,3|010': '正八面体', '3,3|101': '立方八面体', '3,3|111': '切頂八面体',
  '4,3,3|0010': '24胞体', '4,3,3|0101': '中間24胞体', '4,3,3|0111': '切頂24胞体',
  '4,4|010': '正方形タイル', '4,4|101': '正方形タイル', '4,4|111': '切頂正方形タイル',
  '6,3|011': '六角形タイル', '4,3,4|1001': '立方体充填',
};

export const SECTIONS = [
  { title: '3次元：一様多面体', rank: 3, affine: false, rows: [
    { label: 'A₃', symbol: [3, 3] }, { label: 'B₃', symbol: [4, 3] }, { label: 'H₃', symbol: [5, 3] },
  ] },
  { title: '4次元：一様多胞体', rank: 4, affine: false, rows: [
    { label: 'A₄', symbol: [3, 3, 3] }, { label: 'B₄', symbol: [4, 3, 3] },
    { label: 'F₄', symbol: [3, 4, 3] }, { label: 'H₄', symbol: [5, 3, 3] },
  ] },
  { title: '2次元：一様平面充填', rank: 3, affine: true, rows: [
    { label: 'C̃₂', symbol: [4, 4] }, { label: 'G̃₂', symbol: [6, 3] },
  ] },
  { title: '3次元：一様空間充填', rank: 4, affine: true, rows: [
    { label: 'C̃₃', symbol: [4, 3, 4] },
  ] },
];

export const columnsFor = (rank) => OPS[rank].map(([code, , , label]) => ({ code, label }));

const opRow = (code) => OPS[code.length].find(([c]) => c === code);
const reverse = (s) => [...s].reverse();

/** Display name for a family + ring pattern. */
export function nameOf(symbol, code) {
  const k = symbol.join(',');
  const col = OPS[code.length].findIndex(([c]) => c === code);
  if (NAMED[k]) return NAMED[k][col];
  const rk = reverse(symbol).join(',');
  if (NAMED[rk]) return nameOf(reverse(symbol), reverse(code).join(''));
  const [, op, dual] = opRow(code);
  const base = REGULAR[(dual ? reverse(symbol) : symbol).join(',')] ?? `{${k}}`;
  return op ? `${op}${base}` : base;
}

/** Operation and the regular polytope it is applied to. */
export function operationOf(symbol, code) {
  const [, op, dual] = opRow(code);
  return { op, base: REGULAR[(dual ? reverse(symbol) : symbol).join(',')] ?? '' };
}

/** Regular Schläfli symbol if the pattern is a regular polytope itself, else null. */
export function regularSymbolOf(symbol, code) {
  if (/^10*$/.test(code)) return symbol.map(String);
  if (/^0*1$/.test(code)) return reverse(symbol).map(String);
  return null;
}

/**
 * Whether the cell repeats a shape shown in another cell, and that shape's name.
 * @returns {{duplicate: boolean, sameAs: string}}
 */
export function duplicateOf(symbol, code) {
  const k = `${symbol.join(',')}|${code}`;
  if (SAME_AS[k]) return { duplicate: true, sameAs: SAME_AS[k] };
  const palindrome = symbol.join(',') === reverse(symbol).join(',');
  const rev = reverse(code).join('');
  const cols = OPS[code.length].map(([c]) => c);
  if (palindrome && cols.indexOf(rev) < cols.indexOf(code)) {
    return { duplicate: true, sameAs: nameOf(symbol, rev) };
  }
  return { duplicate: false, sameAs: nameOf(symbol, code) };
}

/** Extended Schläfli notation, e.g. t{4,3}, rr{5,3}, t₀,₃{4,3,3}. */
export function notationOf(symbol, code) {
  const s = symbol.join(',');
  const rs = reverse(symbol).join(',');
  if (code.length === 3) {
    return { 100: `{${s}}`, 110: `t{${s}}`, '010': `r{${s}}`, '011': `t{${rs}}`,
      '001': `{${rs}}`, 101: `rr{${s}}`, 111: `tr{${s}}` }[code];
  }
  if (/^10*$/.test(code)) return `{${s}}`;
  if (/^0*1$/.test(code)) return `{${rs}}`;
  const idx = [...code].flatMap((c, i) => (c === '1' ? [subscript(i)] : []));
  return `t${idx.join(',')}{${s}}`;
}

/**
 * Cell (3-face) types of a rank-4 Wythoff polytope or honeycomb.
 * Removing node k leaves a sub-diagram; it gives a cell when that part has a ring.
 * @param {number[]} symbol e.g. [4, 3, 3]
 * @param {string} code ring pattern, e.g. '1100'
 * @returns {{name: string, count: number | null}[]}
 */
export function cellTypes(symbol, code) {
  const r = [...code].map(Number);
  const [a, b, c] = symbol;
  const order = groupOrder(symbol.map(String));
  const found = [];
  const add = (name, subOrder) => found.push({ name, count: Number.isFinite(order) ? order / subOrder : null });
  if (r[1] || r[2] || r[3]) add(nameOf([b, c], code.slice(1)), groupOrder([String(b), String(c)]));
  if (r[0] || r[1] || r[2]) add(nameOf([a, b], code.slice(0, 3)), groupOrder([String(a), String(b)]));
  if (r[0] && (r[2] || r[3])) add(prismName(r[2] && r[3] ? 2 * c : c), 4 * c);
  if (r[3] && (r[0] || r[1])) add(prismName(r[0] && r[1] ? 2 * a : a), 4 * a);
  const merged = new Map();
  found.forEach(({ name, count }) => {
    const prev = merged.get(name);
    merged.set(name, prev === undefined ? count : prev === null ? null : prev + count);
  });
  return [...merged].map(([name, count]) => ({ name, count }));
}
