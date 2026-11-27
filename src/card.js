// Encyclopedia card (HTML string) shown under the viewer.
import { faceColorCss } from './colors.js';
import { dynkinSvg } from './dynkin.js';
import { elementCounts, groupOrder, groupText } from './elements.js';
import { elementLabel, numerator, polygonName } from './names.js';
import { REGULARS, regularEntry, familyOf, isStar, kindOf, categoryOf } from './regular.js';
import { REGULAR_TEXT, SCHLAFLI_HESS_TEXT, familyText } from './data/regularText.js';
import { UNIFORM_TEXT, OPERATION_TEXT } from './data/uniformText.js';
import {
  nameOf, notationOf, duplicateOf, regularSymbolOf, operationOf, cellTypes,
} from './catalog.js';
import { vertexConfiguration } from './vertexConfig.js';
import { faceSymbol } from './faceShape.js';
import { readingOf } from './reading.js';
import { EXAMPLES, FAMILY_EXAMPLES } from './data/examples.js';
import { EXTRA_TEXT } from './data/exoticShapes.js';

const symText = (sym) => `{${sym.join(',')}}`;
const fmt = (n) => n.toLocaleString();
const swatch = (sides) => `<span class="sw" style="background:${faceColorCss(sides)}"></span>`;
const named = (sym) => `${regularEntry(sym).name} <span class="sym">${symText(sym)}</span>`;
const times = (count) => (count == null ? '' : ` <span class="count">× ${fmt(count)}</span>`);

function wikiLinks(name, en) {
  const ja = `https://ja.wikipedia.org/w/index.php?search=${encodeURIComponent(name)}`;
  const enLink = en ? `<a href="https://en.wikipedia.org/w/index.php?search=${encodeURIComponent(en)}" target="_blank" rel="noopener">English Wikipedia</a>` : '';
  return `<footer class="links"><a href="${ja}" target="_blank" rel="noopener">Wikipedia</a>${enLink}</footer>`;
}

function layout({ name, en, category, kind, text, note, facts, hint }) {
  const rows = facts.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('');
  return `<article class="card">
    <header><h2>${name}</h2>${en ? `<div class="en">${en}</div>` : ''}
      <span class="tag ${kind}">${category}</span></header>
    ${note ? `<p class="same">${note}</p>` : ''}
    ${hint ? `<p class="hint"><span>${hint.label}</span>${hint.text}</p>` : ''}
    ${text ? `<p class="desc">${text}</p>` : ''}
    <dl class="facts">${rows}</dl>
    ${wikiLinks(name, en)}
  </article>`;
}

const countsHtml = (counts) => counts
  .map((c, j) => `<span class="pair">${elementLabel(j)} <b>${fmt(c)}</b></span>`).join('');

function interiorAngle(s) {
  if (s === '∞') return '180°';
  const [p, q = 1] = s.split('/').map(Number);
  const deg = (180 * (p - 2 * q)) / p;
  return `${Number.isInteger(deg) ? deg : deg.toFixed(2)}°`;
}

function regularText(entry, counts) {
  const { sym } = entry;
  const n = sym.length + 1;
  const fam = familyOf(sym);
  const info = REGULAR_TEXT[sym.join(',')] ?? (fam ? familyText(fam, n) : { en: '', text: '' });
  if (n !== 4 || !isStar(entry)) return info;
  const same = { 120: '頂点の配置は600胞体と同じ。', 600: '頂点の配置は120胞体と同じ。' }[counts?.[0]] ?? '';
  const detail = `胞は${regularEntry(sym.slice(0, 2)).name}、頂点形状は${regularEntry(sym.slice(1)).name}。${same}`;
  return { en: info.en, text: SCHLAFLI_HESS_TEXT + detail };
}

/** Card for a regular polytope or regular honeycomb. */
export function regularCard(entry, { note = '' } = {}) {
  const { sym, affine = false } = entry;
  const n = sym.length + 1;
  const counts = affine ? null : elementCounts(sym);
  const facts = [
    ['シュレーフリ記号', `<span class="sym big">${symText(sym)}</span>`],
    ['記号の読み方', readingOf(sym)],
    ['コクセター図形', dynkinSvg(sym, [1, ...sym.map(() => 0)])],
    ['対称群', groupText(sym, affine)],
  ];
  if (counts) facts.push(['要素の数', countsHtml(counts)]);
  if (n === 2) facts.push(['内角', interiorAngle(sym[0])]);
  if (affine && n >= 3) {
    const vf = elementCounts(sym.slice(1));
    if (vf) facts.push(['1頂点のまわり', `辺 <b>${vf[0]}</b> 本・${elementLabel(n - 1)} <b>${vf.at(-1)}</b> 個`]);
  }
  if (n >= 3) facts.push(['面', `${swatch(numerator(sym[0]))}${named([sym[0]])}${times(counts?.[2])}`]);
  if (n >= 4) facts.push(['胞', `${named(sym.slice(0, 2))}${times(counts?.[3])}`]);
  if (n >= 5) facts.push(['ファセット', `${named(sym.slice(0, -1))}${times(counts?.[n - 1])}`]);
  if (n >= 3) facts.push(['頂点形状', named(sym.slice(1))]);
  const dual = [...sym].reverse();
  facts.push(['双対', dual.join(',') === sym.join(',') ? '自己双対' : named(dual)]);
  const { en, text } = regularText(entry, counts);
  const fam = familyOf(sym);
  const hint = EXAMPLES[sym.join(',')] ?? (fam ? FAMILY_EXAMPLES[fam] : undefined);
  return layout({ name: entry.name, en, category: categoryOf(entry), kind: kindOf(entry), text, note, facts, hint });
}

function uniformCategory(rank, affine) {
  if (rank === 3) return affine ? 'アルキメデスの平面充填' : 'アルキメデスの立体';
  return affine ? '一様空間充填' : '4次元一様多胞体';
}

const STAR_NAMES = { '5/2': '五芒星', '10/3': '十芒星' };

/** Faces grouped by kind (sides, or a star like 5/2), with counts for finite shapes. */
function faceBreakdown(data, finite) {
  const byKind = new Map();
  data.faces.forEach((f) => {
    const kind = faceSymbol(f, data.vertices);
    byKind.set(kind, (byKind.get(kind) ?? 0) + 1);
  });
  const value = (k) => k.split('/').map(Number).reduce((a, b) => a / b);
  return [...byKind].sort((a, b) => value(a[0]) - value(b[0]))
    .map(([kind, count]) => {
      const sides = Number(kind.split('/')[0]);
      const label = kind.includes('/') ? (STAR_NAMES[kind] ?? `{${kind}}`) : polygonName(sides);
      return `<span class="pair">${swatch(sides)}${label}${finite ? times(count) : ''}</span>`;
    })
    .join('');
}

const TYPE_TEXT = {
  hollow: '白抜きの環は「交代」を表す。環をすべて付けた形から頂点を1つおきに残し、辺の長さがそろうように整えた形になる。',
  star: '5/2 の枝は、2枚の鏡が 72° で交わることを表す。面どうしが交差する星型の図形になる。',
  side: '枝分かれしたコクセター図形からできる形。一直線の図形では作れない対称性を持つ。',
  product: 'それぞれの部分がつくる形を掛け合わせた形（直積）。どの頂点も、各部分の頂点を1つずつ組にしたものになる。',
};

function editorCategory(dim, finite) {
  if (!finite) return `${dim}次元空間の一様充填`;
  if (dim === 1) return '線分';
  if (dim === 2) return '多角形';
  if (dim === 3) return '一様多面体';
  return `${dim}次元の一様多胞体`;
}

/** Card for a shape built in the diagram editor that has no table entry. */
export function editorCard(info, data) {
  const { labels, rings, side, kind, dim, group, order, name, connected, exotic } = info;
  const finite = kind === 'finite';
  const facts = [];
  if (connected && !exotic && labels.length) facts.push(['記号', `<span class="sym big">${notationOf(labels, rings.join(''))}</span>`]);
  facts.push(['コクセター図形', dynkinSvg(labels, rings, side)]);
  facts.push(['対称群', `${group}（${finite ? `位数 ${fmt(order)}` : '無限群'}）`]);
  if (finite && dim >= 2) {
    const counts = [data.vertices.length, data.edges.length, data.faces.length].slice(0, dim === 2 ? 2 : 3);
    facts.push(['要素の数', countsHtml(counts)]);
  }
  if (dim === (finite ? 3 : 2)) {
    const config = vertexConfiguration(data);
    if (config) facts.push(['頂点配置', `<span class="sym big">${config}</span>`]);
  }
  if (dim >= 3 || (!finite && dim === 2)) facts.push(['面', faceBreakdown(data, finite)]);
  const known = EXTRA_TEXT[name];
  let text = known?.text ?? '';
  if (!text && info.hollow) text = TYPE_TEXT.hollow;
  else if (!text && info.star) text = TYPE_TEXT.star;
  else if (!text && side) text = TYPE_TEXT.side;
  else if (!text && !connected) text = TYPE_TEXT.product;
  return layout({
    name, en: known?.en ?? '', category: editorCategory(dim, finite), kind: finite ? (info.star ? 'star' : 'sphere') : 'euclid', text, note: '', facts,
  });
}

/** Card for a cell of the Wythoff table. */
export function uniformCard({ section, row, code }, data) {
  const { symbol } = row;
  const affine = section.affine;
  const name = nameOf(symbol, code);
  const { duplicate, sameAs } = duplicateOf(symbol, code);
  let note = '';
  if (duplicate) note = sameAs === name ? 'この欄の形は、表の別の欄と同じです。' : `「${name}」は「${sameAs}」と同じ形です。`;

  const regSym = regularSymbolOf(symbol, code);
  const regular = regSym ? regularEntry(regSym) : REGULARS.find((e) => e.name === sameAs);
  if (regular) return regularCard(regular, { note });

  const sym = symbol.map(String);
  const rank = code.length;
  const finite = Number.isFinite(groupOrder(sym));
  const facts = [
    ['記号', `<span class="sym big">${notationOf(symbol, code)}</span>`],
    ['コクセター図形', dynkinSvg(sym, [...code].map(Number))],
    ['対称群', groupText(sym, affine)],
  ];
  const cells = rank === 4 ? cellTypes(symbol, code) : [];
  if (finite) {
    const counts = [data.vertices.length, data.edges.length, data.faces.length];
    if (rank === 4) counts.push(cells.reduce((s, c) => s + c.count, 0));
    facts.push(['要素の数', countsHtml(counts)]);
  }
  if (rank === 3) {
    const config = vertexConfiguration(data);
    if (config) facts.push(['頂点配置', `<span class="sym big">${config}</span>`]);
  }
  facts.push(['面', faceBreakdown(data, finite)]);
  if (rank === 4) {
    facts.push(['胞', cells.map((c) => `<span class="pair">${c.name}${times(c.count)}</span>`).join('')]);
  }

  const known = UNIFORM_TEXT[sameAs] ?? UNIFORM_TEXT[name];
  let text = known?.text;
  if (!text) {
    const { op, base } = operationOf(symbol, code);
    const kind = uniformCategory(rank, affine).replace('4次元', '');
    const orderNote = op === '全切頂' && finite ? `頂点の数 ${fmt(data.vertices.length)} は対称群の位数と一致する。` : '';
    text = `${base}に「${op}」の操作を施してできる${kind}。${OPERATION_TEXT[op] ?? ''}${orderNote}`;
  }
  return layout({
    name, en: known?.en ?? '', category: uniformCategory(rank, affine),
    kind: affine ? 'euclid' : 'sphere', text, note, facts,
  });
}
