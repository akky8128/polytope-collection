// Save codes: the discovered cards as one bit each (in SAVE_ORDER), with a checksum.
import { SAVE_ORDER } from './data/saveOrder.js';

const PREFIX = 'PZ1-';

const toBase64Url = (bytes) => btoa(String.fromCharCode(...bytes))
  .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

function fromBase64Url(text) {
  const b64 = text.replace(/-/g, '+').replace(/_/g, '/');
  return Uint8Array.from(atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4)), (c) => c.charCodeAt(0));
}

const checksum = (bytes) => bytes.reduce((s, b, i) => (s + b * (i + 1)) % 251, 7);

/**
 * @param {Iterable<string>} names discovered card names
 * @returns {string}
 */
export function encodeSave(names) {
  const found = new Set(names);
  const bits = new Uint8Array(Math.ceil(SAVE_ORDER.length / 8));
  SAVE_ORDER.forEach((name, i) => { if (found.has(name)) bits[i >> 3] |= 1 << (i & 7); });
  return PREFIX + toBase64Url([...bits, checksum(bits)]);
}

/**
 * @param {string} code text the player pasted
 * @returns {{ok: true, names: string[]} | {ok: false, error: string}}
 */
export function decodeSave(code) {
  const text = String(code).trim();
  if (!text.startsWith(PREFIX)) return { ok: false, error: 'セーブコードの形式が違います。' };
  let bytes;
  try {
    bytes = fromBase64Url(text.slice(PREFIX.length));
  } catch {
    return { ok: false, error: 'セーブコードに使えない文字が含まれています。' };
  }
  const bits = bytes.slice(0, -1);
  if (bytes.length < 2 || checksum(bits) !== bytes.at(-1)) {
    return { ok: false, error: 'セーブコードが途中で欠けているか、書き換わっています。' };
  }
  const names = SAVE_ORDER.filter((_, i) => (bits[i >> 3] ?? 0) & (1 << (i & 7)));
  return { ok: true, names };
}
