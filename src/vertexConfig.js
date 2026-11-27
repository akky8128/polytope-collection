// Vertex configuration (e.g. "3.4.3.4", "3.5/2.3.5/2") of a 3D polyhedron or a plane tiling.
import { faceSymbol } from './faceShape.js';

const value = (s) => s.split('/').map(Number).reduce((a, b) => a / b);
const compare = (x, y) => {
  for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return value(x[i]) - value(y[i]);
  return 0;
};

/**
 * Walk around vertex v through faces that share an edge at v.
 * @param {{faces: number[][]}} data
 * @param {number} v
 * @returns {string | null}
 */
export function vertexConfiguration(data, v = 0) {
  const around = data.faces.filter((f) => f.includes(v)).map((f) => {
    const i = f.indexOf(v);
    return { size: faceSymbol(f, data.vertices), a: f[(i + f.length - 1) % f.length], b: f[(i + 1) % f.length] };
  });
  if (around.length < 3) return null;
  const order = [around[0]];
  const used = new Set([0]);
  let w = around[0].b;
  while (order.length < around.length) {
    const k = around.findIndex((f, idx) => !used.has(idx) && (f.a === w || f.b === w));
    if (k < 0) return null;
    used.add(k);
    order.push(around[k]);
    w = around[k].a === w ? around[k].b : around[k].a;
  }
  const seq = order.map((f) => f.size);
  const candidates = [seq, [...seq].reverse()].flatMap((s) =>
    s.map((_, i) => [...s.slice(i), ...s.slice(0, i)]));
  candidates.sort(compare);
  return candidates[0].join('.');
}
