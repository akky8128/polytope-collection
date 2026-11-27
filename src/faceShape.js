// Star faces: a face whose corners go round its centre more than once (a pentagram goes twice).

/**
 * How many times the face's corners wind around its centre (1 for an ordinary polygon).
 * @param {number[]} face vertex indices in cyclic order
 * @param {number[][]} vertices
 */
export function faceWinding(face, vertices) {
  if (face.length < 5) return 1;
  const pts = face.map((i) => vertices[i]);
  const c = pts[0].map((_, k) => pts.reduce((s, p) => s + p[k], 0) / pts.length);
  const d = pts.map((p) => p.map((v, k) => v - c[k]));
  const dot = (a, b) => a.reduce((s, v, k) => s + v * b[k], 0);
  const u = d[0].map((v) => v / Math.hypot(...d[0]));
  const w0 = d[1].map((v, k) => v - dot(d[1], u) * u[k]);
  const w = w0.map((v) => v / Math.hypot(...w0));
  const angles = d.map((p) => Math.atan2(dot(p, w), dot(p, u)));
  let total = 0;
  angles.forEach((a, i) => {
    let step = angles[(i + 1) % angles.length] - a;
    while (step <= -Math.PI) step += 2 * Math.PI;
    while (step > Math.PI) step -= 2 * Math.PI;
    total += step;
  });
  return Math.max(1, Math.round(Math.abs(total) / (2 * Math.PI)));
}

/** "5" or "5/2" for a face. */
export const faceSymbol = (face, vertices) => {
  const w = faceWinding(face, vertices);
  return w > 1 ? `${face.length}/${w}` : String(face.length);
};
