// Coxeter–Dynkin diagram as an inline SVG string: a chain of nodes, optionally with one side node.
// A branch labelled 2 is not drawn (the nodes are independent); 3 is drawn without a number.
// Ringed nodes are filled with a ring around them; hollow (alternated) nodes keep only the ring.

const GAP = 34;
const PAD = 12;
const R = 5;
const NODE_Y = 22;
const SIDE_DROP = 26;

const text = (m) => (Number(m) === 2.5 ? '5/2' : String(m));

/**
 * @param {(string|number)[]} labels branch labels between consecutive chain nodes
 * @param {number[]} rings 0 off, 1 ringed, 2 hollow (side node last)
 * @param {{at:number, label:number}|null} [side]
 * @returns {string}
 */
export function dynkinSvg(labels, rings, side = null) {
  const chain = labels.length + 1;
  const width = PAD * 2 + (chain - 1) * GAP;
  const height = side ? NODE_Y + SIDE_DROP + 14 : 34;
  const pos = (i) => (i < chain ? [PAD + i * GAP, NODE_Y] : [PAD + side.at * GAP, NODE_Y + SIDE_DROP]);
  const parts = [];
  const branch = (a, b, m) => {
    if (text(m) === '2') return;
    const [x1, y1] = pos(a);
    const [x2, y2] = pos(b);
    parts.push(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" />`);
    if (text(m) !== '3') {
      const vertical = x1 === x2;
      parts.push(`<text x="${vertical ? x1 + 11 : (x1 + x2) / 2}" y="${vertical ? (y1 + y2) / 2 + 3 : y1 - 8}">${text(m)}</text>`);
    }
  };
  labels.forEach((m, i) => branch(i, i + 1, m));
  if (side) branch(side.at, chain, side.label);
  rings.forEach((state, i) => {
    const [x, y] = pos(i);
    parts.push(`<circle cx="${x}" cy="${y}" r="${R}" class="node${state === 1 ? ' on' : ''}${state === 2 ? ' hollow' : ''}" />`);
    if (state) parts.push(`<circle cx="${x}" cy="${y}" r="${R + 3.5}" class="ring" />`);
  });
  return `<svg class="dynkin" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${parts.join('')}</svg>`;
}
