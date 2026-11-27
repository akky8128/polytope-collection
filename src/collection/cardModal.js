// A discovered card shown large: the shape turns in 3D on the front (drag to rotate),
// and a click turns the card over to a back full of explanations.
import { realise } from '../shape.js';
import { dynkinSvg } from '../dynkin.js';
import { cardFor } from '../editor.js';
import { createViewer } from '../viewer.js';
import { SECTIONS, THUMB } from './cardStyle.js';
import { drawPicture } from './painter.js';
import { no, stars } from './cardFaces.js';

const CLICK_MOVE = 6; // pointer movement (px) that still counts as a click, not a drag
const RARITY_NAME = { 1: 'コモン', 2: 'アンコモン', 3: 'レア', 4: 'スーパーレア' };
const sectionTitle = (id) => SECTIONS.find(([s]) => s === id)[1];
const fmt = (n) => n.toLocaleString();

/**
 * Generated shape and the encyclopedia card for it.
 * `live` is false only when the shape could not be generated (the card picture is shown instead).
 */
function describe(card) {
  const { info, data, problem } = realise(card, { force: true });
  if (problem) return { info, data: null, html: '', live: false };
  return { info, data, html: cardFor(info)(data), live: true };
}

function statLine(card) {
  const s = card.stats;
  const parts = [['頂点', s.v], ['辺', s.e], ['面', s.f], ['胞', s.c]].filter(([, v]) => v !== undefined);
  if (parts.length === 0) return s.config ? `頂点のまわり <b>${s.config}</b>` : '';
  return parts.map(([k, v]) => `${k} <b>${fmt(v)}</b>`).join('　');
}

function frontHtml(card, en) {
  const example = card.example
    ? `<p class="ex"><em>${card.example.label}</em>${card.example.text}</p>` : '';
  return `<div class="bc-head"><span>${no(card)}</span><span class="tag">${sectionTitle(card.section)}</span>
      <span class="bc-stars">${stars(card)}</span></div>
    <div class="bc-view"></div>
    <div class="bc-body">
      <h2>${card.name}</h2>${en ? `<div class="en">${en}</div>` : ''}
      <p class="stats">${statLine(card)}</p>
      <p class="blurb">${card.blurb}</p>${example}
    </div>`;
}

function backHtml(card, { info, html }, store) {
  const routes = Math.max(store.routeCount(card.name), 1);
  const hints = card.hints.map((h, i) => `<li><span>ヒント${i + 1}</span>${h}</li>`).join('');
  return `<div class="bc-head"><span>${no(card)}　${card.name}</span><span class="bc-stars">${stars(card)}</span></div>
    <div class="bc-scroll">
      ${html}
      <section class="bc-extra">
        <h3>コレクション</h3>
        <dl class="facts">
          <dt>レア度</dt><dd>${stars(card)}　${RARITY_NAME[card.rarity]}</dd>
          <dt>分類</dt><dd>${sectionTitle(card.section)}・${card.affine ? `${card.dim}次元空間の充填` : `${card.dim}次元`}</dd>
          <dt>代表の作り方</dt><dd>${dynkinSvg(card.labels, card.rings, card.side)}</dd>
          <dt>見つけた作り方</dt><dd><b>${routes}</b> 通り</dd>
          <dt>対称群の位数</dt><dd>${info.order && Number.isFinite(info.order) ? fmt(info.order) : '無限'}</dd>
        </dl>
        <h3>ヒント</h3><ul class="bc-hints">${hints}</ul>
      </section>
    </div>`;
}

/**
 * @param {{picture: (card: object) => Promise<object>, store: object, seen: (card: object) => void}} deps
 * @returns {{open: (card: object, list: object[]) => void}}
 */
export function createCardModal({ picture, store, seen }) {
  const root = document.createElement('div');
  root.className = 'card-modal';
  root.hidden = true;
  root.innerHTML = `<button class="bc-close" aria-label="閉じる">×</button>
    <button class="bc-nav prev" aria-label="前のカード">‹</button>
    <div class="big-card"><div class="bc-inner">
      <div class="bc-face bc-front"></div><div class="bc-face bc-back"></div>
    </div></div>
    <button class="bc-nav next" aria-label="次のカード">›</button>`;
  document.body.appendChild(root);
  const bigCard = root.querySelector('.big-card');
  const front = root.querySelector('.bc-front');
  const back = root.querySelector('.bc-back');
  const viewHost = document.createElement('div');
  viewHost.className = 'bc-canvas';
  let viewer = null;
  let list = [];
  let index = 0;

  function show(i) {
    index = (i + list.length) % list.length;
    const card = list[index];
    seen(card);
    const described = describe(card);
    const en = new DOMParser().parseFromString(described.html, 'text/html').querySelector('.en')?.textContent ?? '';
    bigCard.className = `big-card r${card.rarity}${card.regular ? ' foil' : ''}`;
    front.innerHTML = frontHtml(card, en);
    back.innerHTML = backHtml(card, described, store);
    back.querySelector('.bc-scroll').scrollTop = 0;
    const slot = front.querySelector('.bc-view');
    if (described.live) {
      slot.appendChild(viewHost);
      viewer ??= createViewer(viewHost);
      viewer.setRunning(true);
      viewer.show(described.data, { affine: card.affine });
    } else {
      // generation failed: show the card picture instead
      slot.innerHTML = `<canvas width="${THUMB * 4}" height="${THUMB * 4}"></canvas>`;
      viewer?.setRunning(false);
      const canvas = slot.querySelector('canvas');
      picture(card).then((pic) => drawPicture(canvas.getContext('2d'), pic, card.rarity, 0, 0, canvas.width)).catch(() => {});
    }
    root.querySelectorAll('.bc-nav').forEach((b) => { b.hidden = list.length < 2; });
  }

  const flip = () => bigCard.classList.toggle('flipped');

  function close() {
    root.hidden = true;
    document.body.classList.remove('modal-open');
    viewer?.setRunning(false);
    viewer?.clear();
  }

  // A press that barely moves is a click (turn the card over); otherwise it was a drag.
  let down = null;
  bigCard.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY }; });
  bigCard.addEventListener('pointerup', (e) => {
    if (!down || e.target.closest('a, button, select, input')) { down = null; return; }
    const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
    down = null;
    if (moved <= CLICK_MOVE && !window.getSelection()?.toString()) flip();
  });

  root.addEventListener('click', (e) => {
    if (e.target === root || e.target.closest('.bc-close')) close();
    else if (e.target.closest('.bc-nav.prev')) show(index - 1);
    else if (e.target.closest('.bc-nav.next')) show(index + 1);
  });
  document.addEventListener('keydown', (e) => {
    if (root.hidden) return;
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowLeft') show(index - 1);
    else if (e.key === 'ArrowRight') show(index + 1);
    else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); flip(); }
  });

  return {
    open(card, cards) {
      list = cards;
      root.hidden = false;
      document.body.classList.add('modal-open');
      show(Math.max(0, cards.indexOf(card)));
    },
  };
}
