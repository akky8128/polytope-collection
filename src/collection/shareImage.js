// A 1200×630 picture of the collection, for posting on social media.
import { RARITY_COLOR, SECTIONS } from './cardStyle.js';
import { drawPicture } from './painter.js';

const W = 1200;
const H = 630;
const FONT = '"Hiragino Sans", "Noto Sans JP", system-ui, sans-serif';
const GRID_BOX = { x: 556, y: 22, w: 620, h: 586 };
/** Largest square cells that fit every card into the right-hand box. */
function gridFor(n) {
  let best = null;
  for (let cols = 1; cols <= n; cols++) {
    const rows = Math.ceil(n / cols);
    const step = Math.min(GRID_BOX.w / cols, GRID_BOX.h / rows);
    if (!best || step > best.step) best = { cols, step };
  }
  const gap = Math.max(2, Math.round(best.step * 0.08));
  return { x: GRID_BOX.x, y: GRID_BOX.y, cols: best.cols, cell: Math.floor(best.step - gap), gap };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawSummary(ctx, cards, has) {
  const got = cards.filter((c) => has(c.name)).length;
  ctx.fillStyle = '#9fd3ff';
  ctx.font = `600 22px ${FONT}`;
  ctx.fillText('多面体図鑑', 56, 78);
  ctx.fillStyle = '#e6e9ef';
  ctx.font = `700 40px ${FONT}`;
  ctx.fillText('コレクション', 56, 128);
  ctx.font = `700 76px ${FONT}`;
  ctx.fillText(String(got), 56, 226);
  const w = ctx.measureText(String(got)).width;
  ctx.fillStyle = '#8f99aa';
  ctx.font = `400 32px ${FONT}`;
  ctx.fillText(` / ${cards.length}`, 56 + w, 226);

  const bar = { x: 56, y: 250, w: 430, h: 10 };
  ctx.fillStyle = '#1a2030';
  roundRect(ctx, bar.x, bar.y, bar.w, bar.h, 5);
  ctx.fill();
  const grad = ctx.createLinearGradient(bar.x, 0, bar.x + bar.w, 0);
  grad.addColorStop(0, '#3d7bd9');
  grad.addColorStop(1, '#d9b44a');
  ctx.fillStyle = grad;
  roundRect(ctx, bar.x, bar.y, Math.max(bar.h, (bar.w * got) / cards.length), bar.h, 5);
  ctx.fill();

  ctx.font = `400 17px ${FONT}`;
  SECTIONS.forEach(([id, title], i) => {
    const deck = cards.filter((c) => c.section === id);
    const have = deck.filter((c) => has(c.name)).length;
    const y = 310 + i * 30;
    ctx.fillStyle = have === deck.length ? '#d9b44a' : '#e6e9ef';
    ctx.fillText(title, 56, y);
    ctx.fillStyle = have === deck.length ? '#d9b44a' : '#8f99aa';
    ctx.textAlign = 'right';
    ctx.fillText(`${have} / ${deck.length}`, 486, y);
    ctx.textAlign = 'left';
  });
}

/**
 * @param {{cards: object[], has: (name: string) => boolean, picture: (card: object) => Promise<object>}} input
 * @returns {Promise<File>}
 */
export async function collectionImage({ cards, has, picture }) {
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#121826');
  bg.addColorStop(1, '#0b0d12');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  drawSummary(ctx, cards, has);

  const pics = await Promise.all(cards.map((c) => (has(c.name) ? picture(c).catch(() => null) : null)));
  const { x: x0, y: y0, cols, cell, gap } = gridFor(cards.length);
  cards.forEach((card, i) => {
    const x = x0 + (i % cols) * (cell + gap);
    const y = y0 + Math.floor(i / cols) * (cell + gap);
    const found = has(card.name);
    ctx.fillStyle = found ? '#182031' : '#10131a';
    ctx.strokeStyle = found ? RARITY_COLOR[card.rarity] : '#262d3b';
    ctx.lineWidth = found ? 1.5 : 1;
    roundRect(ctx, x, y, cell, cell, 6);
    ctx.fill();
    ctx.stroke();
    if (found && pics[i]) drawPicture(ctx, pics[i], card.rarity, x + 3, y + 3, cell - 6);
    if (!found) {
      ctx.fillStyle = '#323a4a';
      ctx.font = `700 ${Math.round(cell * 0.4)}px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('?', x + cell / 2, y + cell * 0.62);
      ctx.textAlign = 'left';
    }
  });

  const blob = await new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('画像を作れませんでした'))), 'image/png'));
  return new File([blob], 'polytope-collection.png', { type: 'image/png' });
}
