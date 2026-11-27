// HTML of collection cards: hidden (with hints), and found (front and back).
import { THUMB } from './cardStyle.js';

export const MAX_HINTS = 3;
export const no = (c) => `No.${String(c.no).padStart(3, '0')}`;
export const stars = (c) => '★'.repeat(c.rarity);
const escape = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

/** Undiscovered card: "???" and the hints opened so far. */
export function hiddenCard(card, stage) {
  const dots = Array.from({ length: MAX_HINTS }, (_, i) => (i < stage ? '●' : '○')).join('');
  const latest = stage > 0 ? `<span class="hint">${escape(card.hints[stage - 1])}</span>` : '';
  const all = card.hints.slice(0, stage).map((h, i) => `ヒント${i + 1}：${h}`).join('\n');
  return `<button class="tcard r${card.rarity} hidden${stage ? ' hinted' : ''}" data-hint="${card.no}"${all ? ` title="${escape(all)}"` : ''}>
    <span class="no">${no(card)}</span><span class="q">???</span>${latest}
    <span class="dots" aria-label="ヒント ${stage} / ${MAX_HINTS}">${dots}</span>
    <span class="stars">${stars(card)}</span></button>`;
}

/** Discovered card (opens large when clicked). */
export function foundCard(card, { isNew }) {
  return `<button class="tcard r${card.rarity} found${card.regular ? ' foil' : ''}${isNew ? ' new' : ''}" data-card="${card.no}">
    <span class="face front">
      <span class="no">${no(card)}</span>
      <canvas width="${THUMB * 2}" height="${THUMB * 2}"></canvas>
      <span class="name">${card.name}</span><span class="stars">${stars(card)}</span>
    </span></button>`;
}
