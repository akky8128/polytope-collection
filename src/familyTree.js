// Family tree of regular polytopes / honeycombs with integer Schläfli symbols.
// Parent of {p,q,...,r} is its facet {p,q,...}; rows go down by rank.
import { regularEntry, kindOf, familyOf } from './regular.js';
import { thumbnailPath } from './thumbnail.js';
import { readingOf } from './reading.js';

const MAX_RANK = 7; // symbols up to length 7 (8D polytopes, 7D honeycombs)
const NODE_W = 112;
const NODE_H = 78;
const ROW_H = 116;
const GAP = 12;
const LABEL_W = 150;
const ICON = 40;
const TOP = 18;
const SVG_NS = 'http://www.w3.org/2000/svg';

const ROOTS = [['3'], ['4'], ['5'], ['6']];
const rep = (s, n) => new Array(Math.max(n, 0)).fill(s);
const keyOf = (sym) => sym.join(',');

/** All integer regular symbols of length `rank` (finite + Euclidean). */
function symbolsOfRank(rank) {
  if (rank === 1) return ROOTS;
  if (rank === 2) return ['3,3', '3,4', '3,5', '3,6', '4,3', '4,4', '5,3', '6,3'].map((s) => s.split(','));
  if (rank === 3) return ['3,3,3', '3,3,4', '3,3,5', '3,4,3', '4,3,3', '4,3,4', '5,3,3'].map((s) => s.split(','));
  if (rank === 4) return ['3,3,3,3', '3,3,3,4', '3,3,4,3', '3,4,3,3', '4,3,3,3', '4,3,3,4'].map((s) => s.split(','));
  return [rep('3', rank), [...rep('3', rank - 1), '4'], ['4', ...rep('3', rank - 1)], ['4', ...rep('3', rank - 2), '4']];
}

const ROW_LABELS = {
  1: ['2次元', '正多角形', null],
  2: ['3次元', '正多面体', '平面の正充填'],
  3: ['4次元', '正多胞体', '空間の正充填'],
};
const rowLabel = (rank) => ROW_LABELS[rank] ?? [`${rank + 1}次元`, '正多胞体', `${rank}次元の正充填`];

/** How many convex regular polytopes / regular honeycombs exist, by rank. */
const POLYTOPE_COUNT = { 1: '∞', 2: 5, 3: 6 };
const HONEYCOMB_COUNT = { 2: 3, 3: 1, 4: 3 };
const polytopeCount = (rank) => POLYTOPE_COUNT[rank] ?? 3;
const honeycombCount = (rank) => HONEYCOMB_COUNT[rank] ?? 1;

export const FAMILIES = [
  ['simplex', '単体の一族', '正三角形 → 正四面体 → …'],
  ['cube', '超立方体の一族', '正方形 → 立方体 → …'],
  ['orthoplex', '正軸体の一族', '正八面体 → 16胞体 → …'],
  ['cubicHoneycomb', '方眼の一族', '正方形タイル → 立方体充填 → …'],
];

/** Build rows ordered so that children sit under their parents. */
function layoutRows() {
  const rows = [ROOTS.map((sym) => ({ sym, parent: null }))];
  for (let rank = 2; rank <= MAX_RANK; rank++) {
    const prev = rows[rows.length - 1];
    const parentOf = (sym) => prev.findIndex((n) => keyOf(n.sym) === keyOf(sym.slice(0, -1)));
    const nodes = symbolsOfRank(rank)
      .map((sym) => ({ sym, parent: parentOf(sym) }))
      .filter((n) => n.parent >= 0)
      .sort((a, b) => a.parent - b.parent || Number(a.sym.at(-1)) - Number(b.sym.at(-1)));
    rows.push(nodes);
  }
  return rows;
}

const el = (tag, attrs = {}, text) => {
  const e = document.createElementNS(SVG_NS, tag);
  Object.entries(attrs).forEach(([k, v]) => e.setAttribute(k, v));
  if (text !== undefined) e.textContent = text;
  return e;
};

function countLabel(y, cls, text, count) {
  const t = el('text', { x: 10, y, class: cls });
  t.appendChild(el('tspan', {}, `${text} `));
  t.appendChild(el('tspan', { class: 'row-count' }, String(count)));
  if (count !== '∞') t.appendChild(el('tspan', {}, ' 種'));
  return t;
}

/** Keys of every node on the same line of descent (ancestors and descendants). */
function lineageOf(sym, allKeys) {
  const k = keyOf(sym);
  return new Set(allKeys.filter((other) =>
    other === k || other.startsWith(`${k},`) || k.startsWith(`${other},`)));
}

/**
 * @param {HTMLElement} root
 * @param {(entry: object, node: Element) => void} onSelect
 * @returns {(sym: string[]) => void} programmatic select
 */
export function buildFamilyTree(root, onSelect) {
  const rows = layoutRows();
  const maxCount = Math.max(...rows.map((r) => r.length));
  const width = LABEL_W + maxCount * (NODE_W + GAP);
  const height = rows.length * ROW_H + TOP;
  const svg = el('svg', { viewBox: `0 0 ${width} ${height}`, class: 'tree', role: 'img' });

  const pos = rows.map((nodes, r) => {
    const rowWidth = nodes.length * (NODE_W + GAP) - GAP;
    const x0 = LABEL_W + ((width - LABEL_W) - rowWidth) / 2;
    return nodes.map((_, i) => ({ x: x0 + i * (NODE_W + GAP), y: r * ROW_H + TOP }));
  });

  const links = [];
  rows.forEach((nodes, r) => {
    svg.appendChild(el('rect', { x: 0, y: r * ROW_H + TOP - 12, width, height: ROW_H, class: `band ${r % 2 ? 'odd' : ''}` }));
    const [dim, polytope, honeycomb] = rowLabel(r + 1);
    svg.appendChild(el('text', { x: 10, y: r * ROW_H + TOP + 14, class: 'row-dim' }, dim));
    const y0 = r * ROW_H + TOP;
    svg.appendChild(countLabel(y0 + 36, 'row-label', polytope, polytopeCount(r + 1)));
    if (honeycomb) svg.appendChild(countLabel(y0 + 56, 'row-label sub', honeycomb, honeycombCount(r + 1)));
  });
  rows.forEach((nodes, r) => nodes.forEach((n, i) => {
    if (n.parent === null) return;
    const a = pos[r - 1][n.parent];
    const b = pos[r][i];
    const ax = a.x + NODE_W / 2;
    const bx = b.x + NODE_W / 2;
    const midY = (a.y + NODE_H + b.y) / 2;
    const fam = familyOf(n.sym);
    const path = el('path', { class: `link${fam ? ` fam-${fam}` : ''}`, d: `M${ax},${a.y + NODE_H} C${ax},${midY} ${bx},${midY} ${bx},${b.y}` });
    links.push({ child: keyOf(n.sym), path });
    svg.appendChild(path);
  }));

  const nodeEls = new Map();
  rows.forEach((nodes, r) => nodes.forEach((n, i) => {
    const entry = regularEntry(n.sym);
    const { x, y } = pos[r][i];
    const fam = familyOf(n.sym);
    const g = el('g', { class: `node ${kindOf(entry)}${fam ? ` fam-${fam}` : ''}`, transform: `translate(${x},${y})` });
    g.appendChild(el('title', {}, `${entry.name}：${readingOf(n.sym)}`));
    g.appendChild(el('rect', { width: NODE_W, height: NODE_H, rx: 8 }));
    const thumb = thumbnailPath(entry, ICON);
    if (thumb) {
      g.appendChild(el('path', {
        class: 'thumb', d: thumb.d, 'stroke-opacity': thumb.opacity,
        transform: `translate(${(NODE_W - ICON) / 2},5)`,
      }));
    }
    g.appendChild(el('text', { x: NODE_W / 2, y: 58, 'text-anchor': 'middle', class: 'name' }, entry.name));
    g.appendChild(el('text', { x: NODE_W / 2, y: 71, 'text-anchor': 'middle', class: 'sym' }, `{${keyOf(n.sym)}}`));
    nodeEls.set(keyOf(n.sym), { g, entry });
    svg.appendChild(g);
  }));

  const last = pos[0].at(-1);
  const ghost = el('g', { class: 'ghost', transform: `translate(${last.x + NODE_W + GAP},${last.y})` });
  ghost.appendChild(el('rect', { width: NODE_W, height: NODE_H, rx: 8 }));
  ghost.appendChild(el('text', { x: NODE_W / 2, y: 34, 'text-anchor': 'middle', class: 'name' }, '{7}, {8}, …'));
  ghost.appendChild(el('text', { x: NODE_W / 2, y: 52, 'text-anchor': 'middle', class: 'sym' }, 'どこまでも続く'));
  svg.appendChild(ghost);

  const allKeys = [...nodeEls.keys()];
  const select = (sym) => {
    const lit = lineageOf(sym, allKeys);
    nodeEls.forEach(({ g }, k) => g.classList.toggle('lit', lit.has(k)));
    links.forEach(({ child, path }) => path.classList.toggle('lit', lit.has(child)));
    const { g, entry } = nodeEls.get(keyOf(sym));
    onSelect(entry, g);
  };
  nodeEls.forEach(({ entry }, k) => nodeEls.get(k).g.addEventListener('click', () => select(entry.sym)));

  root.innerHTML = `<p class="lead">凸の正多胞体は、2次元では無限にあり、3次元では5種、4次元では6種。5次元から先は、どの次元でもたった3種しかない。</p>
    <p class="caption">線は、上の図形を「面」や「胞」として組み立てると下の図形になる、というつながり。緑の枠は空間を埋め尽くす充填。</p>
    <div class="families">${FAMILIES.map(([id, name, chain]) =>
    `<span class="fam fam-${id}"><i></i><b>${name}</b>${chain}</span>`).join('')}</div>`;
  root.appendChild(svg);
  return select;
}
