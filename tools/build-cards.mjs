// Generates src/data/cards.js (every named shape that can be discovered), src/data/saveOrder.js
// (append-only order used by save codes) and src/data/shapeNames.js (recognising shapes built
// with hollow rings, 5/2 or a side branch). Run from the project root: node tools/build-cards.mjs
import { writeFileSync, existsSync } from 'node:fs';
import { analyse, MIN_NODES, MAX_NODES } from '../src/diagram.js';
import { realise } from '../src/shape.js';
import { signatureOf } from '../src/signature.js';
import { EXOTIC_SHAPES } from '../src/data/exoticShapes.js';
import { cardDetails } from './cardDetails.mjs';

const PLAIN_LABELS = [2, 3, 4, 5, 6, 7, 8];
const MAX_DUOPRISM_SIDES = 8;
const PLATONIC = ['正四面体', '立方体', '正八面体', '正十二面体', '正二十面体'];
const REGULAR4 = ['5胞体', '8胞体', '16胞体', '24胞体', '120胞体', '600胞体'];
const SECTION_ORDER = ['polygon', 'platonic', 'archimedean', 'prism', 'tiling', 'regular4', 'uniform4', 'prism4',
  'duoprism', 'honeycomb', 'star', 'snub', 'higher', 'branched'];
const H4_ORDER = 14400;

function* labelLists(n) {
  if (n === 0) { yield []; return; }
  for (const rest of labelLists(n - 1)) for (const v of PLAIN_LABELS) yield [...rest, v];
}

function duoprismSides(name) {
  const m = /^(\d+)-(\d+)デュオプリズム$/.exec(name);
  return m ? [Number(m[1]), Number(m[2])] : null;
}

function sectionOf(info) {
  const { name, dim, kind } = info;
  if (name === '線分') return 'polygon';
  const duo = duoprismSides(name);
  if (duo) return duo.every((s) => s <= MAX_DUOPRISM_SIDES) ? 'duoprism' : null;
  if (/^一様|×/.test(name) || dim < 2) return null;
  if (kind === 'affine') return dim === 2 ? 'tiling' : dim === 3 ? 'honeycomb' : 'higher';
  if (dim === 2) return 'polygon';
  if (dim === 3) return PLATONIC.includes(name) ? 'platonic' : name.endsWith('角柱') ? 'prism' : 'archimedean';
  if (dim === 4) return REGULAR4.includes(name) ? 'regular4' : name.endsWith('の柱体') ? 'prism4' : 'uniform4';
  return name.endsWith('の柱体') ? null : 'higher';
}

function rarityOf(section, info) {
  if (section === 'polygon' || section === 'prism') return 1;
  if (['platonic', 'archimedean', 'tiling', 'prism4', 'duoprism'].includes(section)) return 2;
  if (section === 'higher' || info.order === H4_ORDER) return 4;
  return 3;
}

const better = (a, b) => {
  const i = a.findIndex((v, k) => v !== b[k]);
  return i >= 0 && a[i] < b[i];
};

// ---- plain linear diagrams ----
const found = new Map();
for (let nodes = MIN_NODES; nodes <= MAX_NODES; nodes++) {
  for (const labels of labelLists(nodes - 1)) {
    const kind = analyse(labels, labels.concat(1).map(() => 1)).kind;
    if (kind === 'hyperbolic' || kind === 'product-affine') continue;
    for (let mask = 1; mask < 2 ** nodes; mask++) {
      const rings = [...Array(nodes)].map((_, i) => (mask >> i) & 1);
      const info = analyse(labels, rings);
      const section = sectionOf(info);
      if (!section) continue;
      // Recipe shown for the card: fewest nodes, then connected, then a regular ring pattern, then fewest rings.
      const regularRecipe = info.connected && /^10*$|^0*1$/.test(rings.join(''));
      const score = [nodes, info.connected ? 0 : 1, regularRecipe ? 0 : 1, rings.filter(Boolean).length];
      const prev = found.get(info.name);
      if (prev && !better(score, prev.score)) continue;
      found.set(info.name, { score, section, info, labels, rings, side: null, seq: prev?.seq ?? found.size });
    }
  }
}

// ---- shapes needing hollow rings, 5/2 or a side branch ----
EXOTIC_SHAPES.forEach((s, i) => {
  if (found.has(s.name)) throw new Error(`duplicate card ${s.name}`);
  const info = analyse(s.labels, s.rings, s.side);
  found.set(s.name, {
    section: s.section, info, labels: s.labels, rings: s.rings, side: s.side, seq: 10000 + i, rarity: s.rarity, exotic: s,
  });
});

const byOrder = (a, b) => {
  if (a.exotic || b.exotic || a.info.kind === 'affine') return a.seq - b.seq;
  if (['polygon', 'prism', 'platonic', 'duoprism'].includes(a.section)) {
    return a.info.dim - b.info.dim || a.info.vertices - b.info.vertices || a.seq - b.seq;
  }
  return a.info.dim - b.info.dim || a.info.order - b.info.order || a.info.vertices - b.info.vertices;
};

const cards = [...found.entries()].map(([name, c]) => ({ ...c, name }))
  .sort((a, b) => SECTION_ORDER.indexOf(a.section) - SECTION_ORDER.indexOf(b.section) || byOrder(a, b))
  .map((c, i) => ({
    no: i + 1,
    name: c.name,
    section: c.section,
    dim: c.info.dim,
    affine: c.info.kind === 'affine',
    labels: c.labels,
    rings: c.rings,
    side: c.side,
    rarity: c.rarity ?? rarityOf(c.section, c.info),
    regular: Boolean(c.info.connected && !c.side && !c.rings.includes(2) && /^10*$|^0*1$/.test(c.rings.join(''))),
  }))
  .map((c) => ({ ...c, ...cardDetails(c, EXOTIC_SHAPES.find((s) => s.name === c.name)) }));

// ---- names recognised from geometry ----
const names = {};
cards.forEach((c) => {
  const r = realise(c, { force: true });
  if (r.problem) throw new Error(`${c.name}: ${r.problem}`);
  if (c.regular && c.labels.includes(2.5)) return; // named from the symbol (see regularStarSymbol)
  const sig = signatureOf(r.data, c.affine);
  if (names[sig] && names[sig] !== c.name) console.warn(`same signature: ${names[sig]} / ${c.name} (${sig})`);
  names[sig] ??= c.name;
  if (r.info.exotic && r.info.name !== c.name && !r.info.name.startsWith('交代') && !r.info.name.startsWith('星型')
    && !r.info.name.startsWith('一様')) {
    console.warn(`${c.name} recognised as ${r.info.name}`);
  }
});

const out = (file, text) => writeFileSync(new URL(`../src/data/${file}`, import.meta.url), text);
out('cards.js', `// Generated by tools/build-cards.mjs — do not edit by hand.\n/** Named shapes that can be discovered in the diagram editor. */\nexport const CARDS = [\n${cards.map((c) => `  ${JSON.stringify(c)},`).join('\n')}\n];\n`);
out('shapeNames.js', `// Generated by tools/build-cards.mjs — do not edit by hand.\n/** Shape signature (see signature.js) → card name. */\nexport const SHAPE_NAMES = ${JSON.stringify(names, null, 1)};\n`);

// Save codes address cards by their position in SAVE_ORDER, so it may only grow at the end.
const orderUrl = new URL('../src/data/saveOrder.js', import.meta.url);
const oldOrder = existsSync(orderUrl) ? (await import(orderUrl.href)).SAVE_ORDER : [];
const saveOrder = [...oldOrder, ...cards.map((c) => c.name).filter((n) => !oldOrder.includes(n))];
out('saveOrder.js', `// Generated by tools/build-cards.mjs. Append-only: save codes store one bit per entry, in this order.\nexport const SAVE_ORDER = ${JSON.stringify(saveOrder)};\n`);

const bySection = {};
cards.forEach((c) => { bySection[c.section] = (bySection[c.section] ?? 0) + 1; });
console.log(cards.length, bySection, Object.keys(names).length, 'signatures');
