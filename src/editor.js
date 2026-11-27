// Coxeter diagram editor: ring states, branch labels, nodes and an optional side branch.
// What may be used is limited by caps (the collection unlocks them step by step).
import {
  canonical, inWythoffTable, regularStarSymbol, PROBLEM_TEXT,
} from './diagram.js';
import { labelText } from './diagramGraph.js';
import { realise } from './shape.js';
import { regularCard, uniformCard, editorCard } from './card.js';
import { regularEntry } from './regular.js';
import { diagramHash, pageUrl, shareOrCopy } from './share.js';
import {
  ALL_CAPS, clampToCaps, cycleNode, addNode, removeNode, toggleSide, moveSide, setLabel, setSideLabel, canBranch,
} from './editorState.js';

const WHEEL_STEP = 40;
const DRAG_STEP = 18;
const S = (at, label = 3) => ({ at, label });
/** [name, labels, ring code (0 / 1 / h = hollow), side] */
const PRESETS = [
  ['立方体', [4, 3], '100'],
  ['切頂二十面体', [5, 3], '011'],
  ['正五角柱', [5, 2], '101'],
  ['正五角反柱', [2, 5], 'hhh'],
  ['変形立方体', [4, 3], 'hhh'],
  ['小星型十二面体', [2.5, 5], '100'],
  ['十二・十二面体', [2.5, 5], '010'],
  ['切頂三・六角形タイル', [6, 3], '111'],
  ['120胞体', [5, 3, 3], '1000'],
  ['全切頂24胞体', [3, 4, 3], '1111'],
  ['変形24胞体', [3, 4, 3], 'hh00'],
  ['6-8デュオプリズム', [6, 2, 8], '1001'],
  ['立方体充填', [4, 3, 4], '1000'],
  ['24胞体（枝分かれ）', [3, 3], '0100', S(1)],
  ['2₂₁多胞体', [3, 3, 3, 3], '100000', S(2)],
  ['5次元超立方体', [4, 3, 3, 3], '10000'],
];
const ringsOf = (code) => [...code].map((c) => (c === 'h' ? 2 : Number(c)));

/** Diagrams the random button picks from (all finite or Euclidean). */
const RANDOM_POOL = [
  [3, 3], [4, 3], [5, 3], [4, 4], [6, 3], [3, 2], [5, 2], [7, 2], [8, 2],
  [3, 3, 3], [4, 3, 3], [3, 4, 3], [5, 3, 3], [4, 3, 4], [5, 2, 3], [6, 2, 4], [5, 3, 2], [3, 3, 3, 3],
];

const KIND_TEXT = {
  hyperbolic: 'この図形は双曲空間に属するため、ユークリッド空間には描けません。',
  'product-affine': '充填を含む直積は、まだ表示できません。',
  'bad-alternation': PROBLEM_TEXT['bad-alternation'],
  'bad-star': PROBLEM_TEXT['bad-star'],
  'not-uniform': PROBLEM_TEXT['not-uniform'],
  degenerate: PROBLEM_TEXT.degenerate,
};

function statusText(info, problem) {
  if (KIND_TEXT[problem]) return KIND_TEXT[problem];
  const where = info.kind === 'affine' ? `${info.dim}次元空間の充填` : `${info.dim}次元`;
  const size = Number.isFinite(info.vertices) ? `・頂点 ${info.vertices.toLocaleString()}` : '';
  return `${info.name ?? ''}　${where}・${info.group}${size}`;
}

/** Choose the richest card available for the diagram. */
export function cardFor(info) {
  const { labels, rings, kind, connected } = info;
  const starSym = info.exotic ? regularStarSymbol(info) : null;
  if (starSym) return () => regularCard(regularEntry(starSym));
  if (info.exotic || labels.length === 0) return (data) => editorCard(info, data);
  const code = rings.join('');
  if (connected && inWythoffTable(labels)) {
    const can = canonical(labels, rings);
    const section = { affine: kind === 'affine' };
    return (data) => uniformCard({ section, row: { symbol: can.labels }, code: can.rings.join('') }, data);
  }
  if (connected && /^10*$|^0*1$/.test(code)) {
    const sym = (code[0] === '1' ? labels : [...labels].reverse()).map(String);
    return () => regularCard(regularEntry(sym));
  }
  return (data) => editorCard(info, data);
}

const option = (m, current) => `<option value="${m}"${m === current ? ' selected' : ''}>${labelText(m)}</option>`;
const options = (caps, current) => [...new Set([...caps.labels, current])].map((m) => option(m, current)).join('');
/** A select dressed as a drum roll: the neighbouring values show faintly above and below. */
function drum(caps, current, attr) {
  const values = [...new Set([...caps.labels, current])];
  const i = values.indexOf(current);
  const near = (k) => (values[k] === undefined ? '' : labelText(values[k]));
  return `<span class="drum"><i class="far">${near(i - 2)}</i><i>${near(i - 1)}</i><select ${attr} aria-label="枝の数">${options(caps, current)}</select><i>${near(i + 1)}</i><i class="far">${near(i + 2)}</i></span>`;
}

function nodeButton(state, i, fixed) {
  const cls = `dnode${state === 1 ? ' on' : ''}${state === 2 ? ' hollow' : ''}${fixed ? ' fixed' : ''}`;
  return `<button class="${cls}" data-node="${i}" aria-pressed="${Boolean(state)}"${fixed ? ' tabindex="-1"' : ''}></button>`;
}

/** Markup of the diagram: chain slots and branches, and the side node under its slot. */
function diagramHtml(d, caps) {
  const chain = d.labels.length + 1;
  const fixed = caps.ringMode === 'fixed';
  const slots = Array.from({ length: chain }, (_, i) => {
    const side = d.side?.at === i ? `<span class="side">
        <span class="vbranch${d.side.label === 2 ? ' off' : ''}">${drum(caps, d.side.label, 'data-side-label')}</span>
        ${nodeButton(d.rings[chain], chain, fixed)}
        <span class="side-move"><button data-side-move="-1" aria-label="枝を左へ">‹</button><button data-side-move="1" aria-label="枝を右へ">›</button></span>
      </span>` : '';
    const node = `<span class="slot">${nodeButton(d.rings[i], i, fixed)}${side}</span>`;
    if (i === chain - 1) return node;
    return `${node}<span class="branch${d.labels[i] === 2 ? ' off' : ''}">${drum(caps, d.labels[i], `data-branch="${i}"`)}</span>`;
  }).join('');
  const nodes = chain + (d.side ? 1 : 0);
  const sideButton = caps.branch
    ? `<button data-side-toggle class="side-toggle${d.side ? ' on' : ''}" ${canBranch(d, caps) ? '' : 'disabled'} aria-label="枝分かれ">⑂</button>` : '';
  return `<span class="chain">${slots}</span>
    <span class="node-ops">
      <button data-add ${nodes >= caps.maxNodes ? 'disabled' : ''} aria-label="ノードを増やす">＋</button>
      <button data-remove ${chain <= 1 ? 'disabled' : ''} aria-label="ノードを減らす">−</button>${sideButton}
    </span>`;
}

/**
 * @param {HTMLElement} root
 * @param {{show: (view: object) => void, message: (html: string) => void,
 *   built?: (info: object) => void, changed?: (d: object) => void}} out
 *   show({spec, data, render, from, to}); built is told about every analysed diagram; changed about every edit
 * @param {{presets?: boolean, start?: object, caps?: import('./editorState.js').Caps}} options
 * @returns {{refresh: () => void, load: (labels: number[], rings: number[], side?: object) => void,
 *   current: () => [number[], number[], object|null], setCaps: (caps: object) => void}}
 */
export function buildEditor(root, out, { presets = true, start = { labels: [4, 3], rings: [1, 0, 0], side: null }, caps: initialCaps = ALL_CAPS } = {}) {
  let caps = initialCaps;
  let state = clampToCaps({ side: null, ...start }, caps);
  let drawn = null; // last diagram on screen, the starting point of the next transition

  const presetBar = `<div class="presets">${PRESETS.map(([name], i) => `<button data-preset="${i}">${name}</button>`).join('')}
      <button data-random class="random">おまかせ</button></div>`;
  root.innerHTML = `<div class="editor${presets ? '' : ' bare'}">
    ${presets ? presetBar : ''}
    <div class="diagram"></div>
    <div class="status-row"><p class="status"></p><button class="share-link" data-share>共有</button></div>
  </div>`;
  const diagram = root.querySelector('.diagram');
  const status = root.querySelector('.status');

  const render = () => { diagram.innerHTML = diagramHtml(state, caps); };
  const setState = (next) => {
    if (next === state) return;
    state = next;
    render();
    update();
    out.changed?.(state);
  };

  function share() {
    const { info } = realise(state);
    const title = info.name ?? 'コクセター図形';
    shareOrCopy({ title: `${title}｜多面体図鑑`, text: title, url: pageUrl(diagramHash(state.labels, state.rings, state.side)) });
  }

  /** Redraw from scratch (the viewer may be showing another tab's shape). */
  function refresh() {
    drawn = null;
    update();
  }

  /** @param {{loaded?: boolean}} how loaded: the diagram was put there by code, not built by hand */
  function update({ loaded = false } = {}) {
    const { info, spec, data, problem } = realise(state);
    status.textContent = problem === 'tooLarge' || !problem ? statusText(info) : statusText(info, problem);
    status.classList.toggle('bad', Boolean(problem && problem !== 'tooLarge'));
    out.built?.(info, { loaded });
    if (problem) {
      drawn = null;
      out.message(problem === 'tooLarge'
        ? `<p class="error">頂点が ${info.vertices.toLocaleString()} 個あるため、表示を省略しました。</p>`
        : `<p class="error">${KIND_TEXT[problem] ?? ''}</p>`);
      return;
    }
    const plain = !info.exotic;
    const to = { labels: state.labels, rings: state.rings, side: state.side, affine: info.kind === 'affine', plain };
    out.show({ spec, data, render: cardFor(info), from: drawn, to });
    drawn = to;
  }

  function randomState() {
    for (;;) {
      const labels = RANDOM_POOL[Math.floor(Math.random() * RANDOM_POOL.length)];
      const rings = labels.concat(0).map(() => (Math.random() < 0.5 ? 1 : 0));
      if (!rings.some(Boolean)) continue;
      const r = realise({ labels, rings });
      if (!r.problem && r.info.dim >= 3) return { labels, rings, side: null };
    }
  }

  root.addEventListener('click', (e) => {
    const t = e.target.closest('button');
    if (!t) return;
    if (t.hasAttribute('data-share')) share();
    else if (t.dataset.node !== undefined) setState(cycleNode(state, Number(t.dataset.node), caps));
    else if (t.dataset.preset !== undefined) {
      const [, labels, code, side = null] = PRESETS[Number(t.dataset.preset)];
      setState({ labels, rings: ringsOf(code), side });
    } else if (t.hasAttribute('data-random')) setState(randomState());
    else if (t.hasAttribute('data-add')) setState(addNode(state, caps));
    else if (t.hasAttribute('data-remove')) setState(removeNode(state, caps));
    else if (t.hasAttribute('data-side-toggle')) setState(toggleSide(state, caps));
    else if (t.dataset.sideMove !== undefined) setState(moveSide(state, Number(t.dataset.sideMove)));
  });
  root.addEventListener('change', (e) => {
    const value = Number(e.target.value);
    if (e.target.dataset.branch !== undefined) setState(setLabel(state, Number(e.target.dataset.branch), value));
    else if (e.target.hasAttribute('data-side-label')) setState(setSideLabel(state, value));
  });

  // Branch numbers can also be scrolled: mouse wheel, or a vertical drag on touch screens.
  const labelSelect = (t) => t.closest?.('select[data-branch], select[data-side-label]');
  const stepSelect = (sel, step) => {
    const i = Math.min(sel.options.length - 1, Math.max(0, sel.selectedIndex + step));
    if (i === sel.selectedIndex) return;
    sel.selectedIndex = i;
    sel.dispatchEvent(new Event('change', { bubbles: true }));
  };
  let wheelAcc = 0;
  root.addEventListener('wheel', (e) => {
    const sel = labelSelect(e.target);
    if (!sel) return;
    e.preventDefault();
    wheelAcc += e.deltaY;
    if (Math.abs(wheelAcc) < WHEEL_STEP) return;
    stepSelect(sel, Math.sign(wheelAcc));
    wheelAcc = 0;
  }, { passive: false });
  let drag = null;
  root.addEventListener('touchstart', (e) => {
    const sel = labelSelect(e.target);
    drag = sel ? { key: sel.dataset.branch ?? 'side', y: e.touches[0].clientY, moved: false } : null;
  }, { passive: true });
  root.addEventListener('touchmove', (e) => {
    if (!drag) return;
    const sel = root.querySelector(drag.key === 'side' ? 'select[data-side-label]' : `select[data-branch="${drag.key}"]`);
    const dy = e.touches[0].clientY - drag.y;
    if (!sel || Math.abs(dy) < DRAG_STEP) { if (drag.moved) e.preventDefault(); return; }
    e.preventDefault();
    drag = { ...drag, y: e.touches[0].clientY, moved: true };
    stepSelect(sel, dy > 0 ? 1 : -1);
  }, { passive: false });
  root.addEventListener('touchend', (e) => { if (drag?.moved) e.preventDefault(); drag = null; });

  render();
  return {
    refresh,
    load(labels, rings, side = null) {
      state = clampToCaps({ labels, rings, side }, caps);
      render();
      update({ loaded: true });
    },
    current: () => [state.labels, state.rings, state.side],
    setCaps(next) {
      caps = next;
      const clamped = clampToCaps(state, caps);
      const changed = JSON.stringify(clamped) !== JSON.stringify(state);
      state = clamped;
      render();
      if (changed) update();
    },
  };
}
