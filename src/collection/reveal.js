// Moments shown in the middle of the screen, one after another: a newly found card flipping over,
// and a new stage of the curriculum opening.
import { THUMB } from './cardStyle.js';
import { drawPicture } from './painter.js';
import { no, stars } from './cardFaces.js';

const CARD_MS = 3600;
const STAGE_MS = 4800;

let queue = [];
let showing = false;

function cardHtml(card) {
  return `<div class="flip">
      <div class="side back"></div>
      <div class="side front">
        <span class="label">NEW CARD</span><span class="no">${no(card)}</span>
        <canvas width="${THUMB * 3}" height="${THUMB * 3}"></canvas>
        <b>${card.name}</b><span class="stars">${stars(card)}</span>
        <p>${card.blurb}</p>
      </div></div>`;
}

const stageHtml = (stage, step) => `<div class="unlock">
    <span class="label">STAGE ${step}　解放</span><b>${stage.title}</b><p>${stage.text}</p></div>`;

function next() {
  if (showing || queue.length === 0) return;
  const item = queue[0];
  queue = queue.slice(1);
  showing = true;

  const el = document.createElement('div');
  if (item.card) {
    el.className = `reveal r${item.card.rarity}${item.card.regular ? ' foil' : ''}`;
    el.innerHTML = cardHtml(item.card);
    const canvas = el.querySelector('canvas');
    item.picture(item.card)
      .then((pic) => drawPicture(canvas.getContext('2d'), pic, item.card.rarity, 0, 0, canvas.width))
      .catch(() => {});
  } else {
    el.className = 'reveal stage';
    el.innerHTML = stageHtml(item.stage, item.step);
  }
  document.body.appendChild(el);

  let timer = 0;
  const close = () => {
    clearTimeout(timer);
    el.classList.add('out');
    setTimeout(() => { el.remove(); showing = false; next(); }, 350);
  };
  el.addEventListener('click', close, { once: true });
  timer = setTimeout(close, item.card ? CARD_MS : STAGE_MS);
}

/**
 * @param {object} card
 * @param {(card: object) => Promise<object>} picture
 */
export function reveal(card, picture) {
  queue = [...queue, { card, picture }];
  next();
}

/** @param {{title:string, text:string}} stage @param {number} step 1-based stage number */
export function announceStage(stage, step) {
  queue = [...queue, { stage, step }];
  next();
}
