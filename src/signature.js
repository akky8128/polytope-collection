// A short fingerprint of a generated shape, used to recognise the same shape built from
// different diagrams (an alternated cube is a tetrahedron, D₄ with its centre ringed is the 24-cell).

/**
 * Polytopes (scaled to circumradius 1): dimension, numbers of vertices, edges and 2-faces, and the
 * edge length. Honeycombs: what meets at one vertex (number of edges and sizes of the faces).
 * @param {{dim:number, vertices:number[][], edges:[number,number][], faces:number[][]}} data
 * @param {boolean} affine
 */
export function signatureOf(data, affine) {
  if (!affine) {
    const [a, b] = data.edges[0] ?? [0, 0];
    const len = Math.hypot(...data.vertices[a].map((v, i) => v - data.vertices[b][i]));
    return `f|${data.dim}|${data.vertices.length}|${data.edges.length}|${data.faces.length}|${len.toFixed(3)}`;
  }
  const degree = data.edges.filter(([a, b]) => a === 0 || b === 0).length;
  const sizes = data.faces.filter((f) => f.includes(0)).map((f) => f.length).sort((x, y) => x - y);
  return `a|${data.dim}|${degree}|${sizes.join('.')}`;
}
