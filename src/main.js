import { generate } from './coxeter.js';
import { SECTIONS, columnsFor, linearMatrix, nameOf, duplicateOf, regularSymbolOf } from './catalog.js';
import { regularCard, uniformCard } from './card.js';
import { parseSym } from './names.js';
import { buildRegularTables } from './regularTable.js';
import { buildFamilyTree } from './familyTree.js';
import { createViewer } from './viewer.js';
import { buildEditor } from './editor.js';
import { vertexCount, MAX_DRAWN_VERTICES, PATCH_VERTICES } from './diagram.js';
import { buildCollection } from './collection.js';
import { diagramHash, parseDiagramHash } from './share.js';

/** Patch settings of a honeycomb tiling `dim`-dimensional space (none for polytopes). */
const patchOf = (affine, dim) => (affine ? { radius: 1.5, minVertices: PATCH_VERTICES[dim] ?? 200 } : {});

const viewer = createViewer(document.getElementById('viewer'));
const info = document.getElementById('info');
const dots = (code) => [...code].map((c) => (c === '1' ? '●' : '○')).join('');

/**
 * Show a shape in the viewer and render its card.
 * @param {Element | null} cell clicked element (gets the active highlight)
 * @param {{m:number[][], rings:number[], affine:boolean, radius?:number}} spec
 * @param {(data: object) => string} renderCard
 * @param {{data?: object, from?: object, to?: object}} [options] data: already generated;
 *   from / to: diagrams before and after an edit (for a continuous change)
 */
function show(cell, spec, renderCard, { data: given = null, from = null, to = null } = {}) {
  document.querySelectorAll('.pane .active').forEach((c) => c.classList.remove('active'));
  cell?.classList.add('active');
  try {
    const data = given ?? generate(spec);
    const union = from && to && morphUnion(from, to, spec);
    if (union) viewer.morphTo(data, union, { affine: spec.affine, fromW: from.rings, toW: to.rings });
    else viewer.show(data, { affine: spec.affine, keepView: Boolean(from) });
    info.innerHTML = renderCard(data);
    info.scrollTop = 0;
  } catch (err) {
    info.innerHTML = `<p class="error">この図形を生成できませんでした（${err instanceof Error ? err.message : String(err)}）。</p>`;
  }
}

/**
 * When only the rings change, the shape can slide continuously from the old ring pattern
 * to the new one: generate the shape ringed at every node ringed in either.
 * Only for plain diagrams (no hollow ring, 5/2 or side branch) of polytopes.
 */
function morphUnion(from, to, spec) {
  const same = from.labels.join() === to.labels.join() && from.rings.join() !== to.rings.join();
  if (!same || !from.plain || !to.plain || to.affine || from.affine) return null;
  const rings = to.rings.map((r, i) => (r || from.rings[i] ? 1 : 0));
  if (vertexCount(to.labels, rings) > MAX_DRAWN_VERTICES) return null;
  return generate({ ...spec, rings });
}

function showRegular(entry, cell) {
  const symbol = entry.sym.map(parseSym);
  show(cell, {
    m: linearMatrix(symbol),
    rings: [1, ...symbol.map(() => 0)],
    affine: Boolean(entry.affine),
    ...patchOf(Boolean(entry.affine), symbol.length),
  }, () => regularCard(entry));
}

function buildWythoffTable(section) {
  const wrap = document.createElement('section');
  const cols = columnsFor(section.rank);
  wrap.innerHTML = `<h3>${section.title}</h3>`;
  const table = document.createElement('table');
  table.className = 'wythoff';
  table.innerHTML = `<tr><th></th>${cols.map(({ code, label }) =>
    `<th class="col"><div class="op">${label}</div><div class="code">${dots(code)}</div></th>`).join('')}</tr>`;
  section.rows.forEach((row) => {
    const tr = document.createElement('tr');
    tr.innerHTML = `<th class="rowhead">${row.label}<small>[${row.symbol.join(',')}]</small></th>`;
    cols.forEach(({ code }) => {
      const td = document.createElement('td');
      const { duplicate } = duplicateOf(row.symbol, code);
      const regular = regularSymbolOf(row.symbol, code) !== null;
      td.className = `cell${regular ? ' regular' : ''}${duplicate ? ' dup' : ''}`;
      td.textContent = nameOf(row.symbol, code);
      td.addEventListener('click', () => show(td, {
        m: linearMatrix(row.symbol),
        rings: [...code].map(Number),
        affine: section.affine,
        ...patchOf(section.affine, row.symbol.length),
      }, (data) => uniformCard({ section, row, code }, data)));
      tr.appendChild(td);
    });
    table.appendChild(tr);
  });
  wrap.appendChild(table);
  return wrap;
}

const tree = document.getElementById('tree');
const selectInTree = buildFamilyTree(tree, showRegular);
buildRegularTables(document.getElementById('regular'), showRegular);
const tables = document.getElementById('tables');
tables.insertAdjacentHTML('beforeend',
  '<p class="caption">行はコクセター群、列は環（●）の付け方。金枠は正多胞体、薄い欄は他の欄と同じ形。</p>');
SECTIONS.forEach((s) => tables.appendChild(buildWythoffTable(s)));

const message = (html) => { viewer.clear(); info.innerHTML = html; };

const collection = buildCollection(document.getElementById('collection'), {
  badge: document.querySelector('nav .badge'),
  open: (card) => collectionEditor.load(card.labels, card.rings, card.side),
});

const setHash = (hash) => history.replaceState(null, '', `#${hash}`);

const editorOut = {
  show: ({ spec, data, render, from, to }) => show(null, spec, render, { data, from, to }),
  message,
};
// Its URL always rebuilds the diagram on screen, so the address bar can be shared as it is.
const editor = buildEditor(document.getElementById('editor'), {
  ...editorOut,
  changed: ({ labels, rings, side }) => setHash(diagramHash(labels, rings, side)),
});
// Only shapes built with the collection's own diagram count as discoveries; what it can do
// grows with the curriculum.
const collectionEditor = buildEditor(collection.editorHost, {
  ...editorOut,
  built: (shape, how) => collection.observe(shape, how),
}, { presets: false, start: { labels: [], rings: [1], side: null }, caps: collection.caps() });
collection.onCaps((caps) => collectionEditor.setCaps(caps));

// Published build: only the collection is reachable. Set to false to bring back every tab.
const COLLECTION_ONLY = true;
document.querySelector('nav').hidden = COLLECTION_ONLY;

const panes = [...document.querySelectorAll('.pane')];
const tabButtons = [...document.querySelectorAll('nav button')];

/** Switch to a tab; the editor tab may start from a shared diagram. */
function openTab(name, diagram = null) {
  tabButtons.forEach((b) => b.classList.toggle('on', b.dataset.tab === name));
  panes.forEach((pane) => { pane.hidden = pane.id !== name; });
  if (name === 'editor') {
    if (diagram) editor.load(diagram.labels, diagram.rings, diagram.side);
    else editor.refresh();
  }
  if (name === 'collection') { collection.render(); collectionEditor.refresh(); }
  if (name !== 'editor') setHash(name);
}
tabButtons.forEach((btn) => btn.addEventListener('click', () => {
  openTab(btn.dataset.tab);
  if (btn.dataset.tab === 'editor') setHash(diagramHash(...editor.current()));
}));

/** Open whatever the URL names: a diagram (#d=4,3:110) or a tab (#collection). */
function openFromUrl() {
  if (COLLECTION_ONLY) { openTab('collection'); return; }
  const diagram = parseDiagramHash(location.hash);
  const tab = location.hash.slice(1);
  if (diagram) openTab('editor', diagram);
  else if (panes.some((p) => p.id === tab) && tab !== 'tree') openTab(tab);
  else { openTab('tree'); selectInTree(['5', '3']); }
}
window.addEventListener('hashchange', openFromUrl);
openFromUrl();

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('sw.js').catch(() => { /* works without it, just without update checks */ });
}
