// Extra card data computed at build time: hints, a one-line blurb, stats and an example.
import { operationOf } from '../src/catalog.js';
import { canonical, inWythoffTable } from '../src/diagram.js';
import { labelText } from '../src/diagramGraph.js';
import { realise } from '../src/shape.js';
import { polygonName } from '../src/names.js';
import { regularEntry, familyOf } from '../src/regular.js';
import { vertexConfiguration } from '../src/vertexConfig.js';
import { REGULAR_TEXT, familyText } from '../src/data/regularText.js';
import { UNIFORM_TEXT } from '../src/data/uniformText.js';
import { EXAMPLES, FAMILY_EXAMPLES } from '../src/data/examples.js';
import { EXTRA_TEXT } from '../src/data/exoticShapes.js';

const FAMILY_HINT = {
  simplex: '正三角形・正四面体の仲間',
  cube: '正方形・立方体の仲間',
  orthoplex: '正八面体・16胞体の仲間',
  cubicHoneycomb: '正方形タイル・立方体充填の仲間',
};
const SECTION_BLURB = {
  prism: '2枚の合同な正多角形を、正方形の側面でつないだ角柱。',
  prism4: '立体を4次元の方向へ平行に動かした跡がつくる柱体。',
  duoprism: '2つの正多角形を掛け合わせてできる4次元の図形。どの頂点も、2つの多角形の頂点を1つずつ組にしたものになる。',
};

const firstSentence = (text) => (text ? `${text.split('。')[0]}。` : '');
const fmt = (n) => n.toLocaleString();

/** Schläfli symbol of a regular card (ring at one end of a connected diagram). */
function regularSymbol(card) {
  if (!card.regular) return null;
  const labels = card.rings[0] ? card.labels : [...card.labels].reverse();
  return labels.map(labelText);
}

/** "○─5─○─3─○（環は2つ）": the diagram without showing which nodes are ringed. */
function skeleton(card) {
  if (card.labels.length === 0) return '図形は ○ がひとつ';
  const chain = card.labels.map((m) => (m === 2 ? '○　' : `○─${labelText(m)}─`)).join('') + '○';
  const side = card.side ? `、${card.side.at + 1}番目の ○ から枝分かれ（${labelText(card.side.label)}）` : '';
  const ringed = card.rings.filter((r) => r === 1).length;
  const hollow = card.rings.filter((r) => r === 2).length;
  const rings = [ringed ? `環は${ringed}つ` : '', hollow ? `白抜きの環が${hollow}つ` : ''].filter(Boolean).join('、');
  return `図形は ${chain}${side}（${rings}）`;
}

function stats(card, info, data) {
  if (card.affine) {
    if (card.dim !== 2) return { group: info.group };
    const sides = [...new Set(data.faces.map((f) => f.length))].sort((a, b) => a - b);
    return { group: info.group, config: vertexConfiguration(data), sides };
  }
  const [v, e, f] = [data.vertices.length, data.edges.length, data.faces.length];
  const out = { group: info.group, order: info.order, v, e };
  if (card.dim >= 3) out.f = f;
  if (card.dim === 4 && !info.star) out.c = v - e + f; // Euler: V − E + F − C = 0 for a convex 4-polytope
  if (card.dim === 3) out.sides = [...new Set(data.faces.map((x) => x.length))].sort((a, b) => a - b);
  return out;
}

function howMade(card, sym, info) {
  if (sym?.length === 2) return `面はすべて${polygonName(Number(sym[0]))}`;
  if (sym?.length === 3) return `胞はすべて${regularEntry(sym.slice(0, 2)).name}`;
  if (sym) return `${FAMILY_HINT[familyOf(sym)] ?? '正多胞体'}の${card.affine ? `${card.dim}次元空間版` : `${card.dim}次元版`}`;
  if (card.section === 'prism') return '2枚の同じ正多角形を、正方形でつないだ形';
  if (card.section === 'prism4') return '3次元の立体を、4次元の方向へのばした柱';
  if (card.section === 'duoprism') return '2つの多角形を掛け合わせた4次元の形';
  if (inWythoffTable(card.labels)) {
    const can = canonical(card.labels, card.rings);
    const { op, base } = operationOf(can.labels, can.rings.join(''));
    if (op && base) return `${base}に「${op}」の操作をした形`;
  }
  return `対称性は ${info.group}`;
}

function hintsOf(card, s, sym, info, exotic) {
  if (card.labels.length === 0) return ['頂点が 2 個', 'いちばん単純な図形', skeleton(card)];
  if (card.section === 'polygon') {
    const n = s.v;
    const deg = (180 * (n - 2)) / n;
    return [`内角は ${Number.isInteger(deg) ? deg : deg.toFixed(1)}°`, `頂点が ${n} 個`, skeleton(card)];
  }
  if (card.affine && card.dim === 2) {
    return [`使う面：${s.sides.map(polygonName).join('・')}`, `1つの頂点のまわり：${s.config}`, skeleton(card)];
  }
  const first = card.affine ? `対称性は ${s.group}` : `頂点 ${fmt(s.v)} 個・辺 ${fmt(s.e)} 本`;
  return [first, exotic?.how ?? howMade(card, sym, info), skeleton(card)];
}

function blurbOf(card, sym, info) {
  const extra = EXTRA_TEXT[card.name]?.text;
  if (extra) return firstSentence(extra);
  if (sym) {
    const text = REGULAR_TEXT[sym.join(',')]?.text ?? familyText(familyOf(sym), sym.length + 1).text;
    if (text) return firstSentence(text);
  }
  const uniform = UNIFORM_TEXT[card.name]?.text;
  if (uniform) return firstSentence(uniform);
  if (SECTION_BLURB[card.section]) return SECTION_BLURB[card.section];
  const made = howMade(card, null, info);
  return made.startsWith('対称性') ? '' : `${made}。`;
}

/**
 * @param {object} card entry of CARDS (without details)
 * @param {object} [exotic] its entry in EXOTIC_SHAPES, if any
 */
export function cardDetails(card, exotic) {
  const { info, data, problem } = realise(card, { force: true });
  if (problem) throw new Error(`${card.name}: ${problem}`);
  const sym = card.section === 'polygon' ? null : regularSymbol(card);
  const s = stats(card, info, data);
  const fam = sym ? familyOf(sym) : null;
  const example = sym ? EXAMPLES[sym.join(',')] ?? (fam ? FAMILY_EXAMPLES[fam] : undefined) : undefined;
  const polygonExample = card.section === 'polygon' && !card.labels.includes(2.5) ? EXAMPLES[String(s.v)] : undefined;
  return {
    hints: hintsOf(card, s, sym, info, exotic),
    blurb: blurbOf(card, sym, info) || (card.section === 'polygon' ? `${s.v}本の同じ長さの辺で囲まれた正多角形。` : ''),
    stats: s,
    example: example ?? polygonExample ?? null,
  };
}
