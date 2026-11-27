// Card pictures are drawn in a worker, one shape at a time, and remembered for the visit.
import { RARITY_COLOR, THUMB } from './cardStyle.js';

/** Draw a picture's line segments on a 2D context at (x, y) with the given size. */
export function drawPicture(ctx, pic, rarity, x, y, size) {
  const k = size / THUMB;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, size, size); // honeycomb patches are larger than the box
  ctx.clip();
  ctx.translate(x, y);
  ctx.scale(k, k);
  ctx.strokeStyle = RARITY_COLOR[rarity];
  ctx.globalAlpha = pic.opacity;
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  for (let i = 0; i < pic.segs.length; i += 4) {
    ctx.moveTo(pic.segs[i], pic.segs[i + 1]);
    ctx.lineTo(pic.segs[i + 2], pic.segs[i + 3]);
  }
  ctx.stroke();
  ctx.restore();
}

/** @returns {(card: object) => Promise<{segs: Float32Array, opacity: number}>} */
export function createPainter() {
  const cache = new Map(); // name -> Promise of the picture
  const resolvers = new Map();
  let worker = null;
  let queue = [];
  let busy = false;

  const next = () => {
    if (busy || queue.length === 0) return;
    const card = queue[0];
    queue = queue.slice(1);
    busy = true;
    worker.postMessage({ id: card.name, labels: card.labels, rings: card.rings, side: card.side, affine: card.affine, size: THUMB });
  };

  const start = () => {
    if (worker) return;
    worker = new Worker(new URL('../thumbWorker.js', import.meta.url), { type: 'module' });
    worker.onmessage = ({ data }) => {
      busy = false;
      const { resolve, reject } = resolvers.get(data.id);
      resolvers.delete(data.id);
      if (data.error) reject(new Error(data.error));
      else resolve(data);
      next();
    };
  };

  return (card) => {
    if (!cache.has(card.name)) {
      start();
      cache.set(card.name, new Promise((resolve, reject) => resolvers.set(card.name, { resolve, reject })));
      queue = [...queue, card];
      next();
    }
    return cache.get(card.name);
  };
}
