// Mirrors of a Coxeter group and reflections in them (shared by the Wythoff generators).

export const KEY_SCALE = 1e4;

export const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);

export function gramMatrix(m) {
  return m.map((row, i) =>
    row.map((mij, j) => (i === j ? 1 : -Math.cos(Math.PI / mij)))
  );
}

export function cholesky(G) {
  const n = G.length;
  const L = Array.from({ length: n }, () => new Array(n).fill(0));
  for (let i = 0; i < n; i++) {
    for (let j = 0; j <= i; j++) {
      let s = G[i][j];
      for (let k = 0; k < j; k++) s -= L[i][k] * L[j][k];
      if (i === j) {
        if (s <= 1e-12) throw new Error('Gram matrix is not positive definite');
        L[i][i] = Math.sqrt(s);
      } else {
        L[i][j] = s / L[j][j];
      }
    }
  }
  return L;
}

// Solve L x = b for lower-triangular L.
export function solveLower(L, b) {
  const x = [];
  for (let i = 0; i < b.length; i++) {
    let s = b[i];
    for (let k = 0; k < i; k++) s -= L[i][k] * x[k];
    x.push(s / L[i][i]);
  }
  return x;
}

// Mirrors are affine functions f(x) = n·x + c; reflection x -> x - 2 f(x) n.
export function buildMirrors(m, affine) {
  const G = gramMatrix(m);
  if (!affine) {
    return { normals: cholesky(G), offsets: G.map(() => 0) };
  }
  const d = m.length - 1;
  const sub = G.slice(0, d).map((r) => r.slice(0, d));
  const L = cholesky(sub);
  const last = solveLower(L, sub.map((_, i) => G[i][d]));
  return { normals: [...L, last], offsets: [...new Array(d).fill(0), 1] };
}

export function seedPoint(mirrors, weights, affine) {
  const r = weights.map(Number);
  if (!affine) return solveLower(mirrors.normals, r);
  const d = r.length - 1;
  const q = solveLower(mirrors.normals.slice(0, d), r.slice(0, d));
  const lambda = 1 / (r[d] - dot(mirrors.normals[d], q));
  return q.map((v) => v * lambda);
}

export const reflect = (x, n, c) => {
  const f = dot(n, x) + c;
  return x.map((v, i) => v - 2 * f * n[i]);
};

/** Rounded coordinates, used to recognise points that coincide. */
export const keyOf = (x) => x.map((v) => Math.round(v * KEY_SCALE)).join(',');
