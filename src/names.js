// Small naming helpers shared by several modules.

const KANJI = { 3: '三', 4: '四', 5: '五', 6: '六', 7: '七', 8: '八', 9: '九', 10: '十', 12: '十二' };
const SUBSCRIPT = '₀₁₂₃₄₅₆₇₈₉';

/** @param {number} n */
export const polygonName = (n) => (n === 4 ? '正方形' : `正${KANJI[n] ?? n}角形`);

/** Uniform prism over a regular n-gon. @param {number} n */
export const prismName = (n) => (n === 4 ? '立方体' : `正${KANJI[n] ?? n}角柱`);

/** @param {number} n */
export const subscript = (n) => String(n).split('').map((d) => SUBSCRIPT[Number(d)]).join('');

/** Name of the j-dimensional elements of a polytope. @param {number} j */
export const elementLabel = (j) => ['頂点', '辺', '面', '胞'][j] ?? `${j}次元胞`;

/** Numerator of a Schläfli entry ('5/2' -> 5, '∞' -> Infinity). @param {string} s */
export const numerator = (s) => (s === '∞' ? Infinity : Number(String(s).split('/')[0]));

/** Value of a Schläfli entry as a number ('5/2' -> 2.5). @param {string} s */
export const parseSym = (s) => (s === '∞' ? Infinity : String(s).split('/').map(Number).reduce((a, b) => a / b));
