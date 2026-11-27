// Links that rebuild a diagram (#d=4,3:110) and sharing through the OS or the clipboard.
import { BRANCH_VALUES, MIN_NODES, MAX_NODES } from './diagram.js';
import { notice } from './toast.js';

// d=<labels>:<rings>[:<at>-<label>]   e.g. d=4,3:110  d=5/2,5:100  d=3,3,3,3:100000:2-3
const DIAGRAM = /^d=((?:\d|5\/2)(?:,(?:\d|5\/2)){0,4})?:([01h]{1,6})(?::(\d)-(\d|5\/2))?$/;
const toLabel = (t) => (t === '5/2' ? 2.5 : Number(t));
const fromLabel = (m) => (m === 2.5 ? '5/2' : String(m));

/** Hash (without '#') that rebuilds a diagram. */
export function diagramHash(labels, rings, side = null) {
  const code = rings.map((r) => (r === 2 ? 'h' : String(r))).join('');
  const tail = side ? `:${side.at}-${fromLabel(side.label)}` : '';
  return `d=${labels.map(fromLabel).join(',')}:${code}${tail}`;
}

/**
 * @param {string} hash location.hash (with or without '#')
 * @returns {{labels:number[], rings:number[], side:{at:number,label:number}|null} | null} null unless valid
 */
export function parseDiagramHash(hash) {
  const m = DIAGRAM.exec(decodeURIComponent(hash.replace(/^#/, '')));
  if (!m) return null;
  const labels = m[1] ? m[1].split(',').map(toLabel) : [];
  const rings = [...m[2]].map((c) => (c === 'h' ? 2 : Number(c)));
  const side = m[3] ? { at: Number(m[3]), label: toLabel(m[4]) } : null;
  const chain = labels.length + 1;
  const nodes = chain + (side ? 1 : 0);
  const labelsOk = [...labels, ...(side ? [side.label] : [])].every((v) => BRANCH_VALUES.includes(v));
  const sideOk = !side || (side.at >= 1 && side.at <= chain - 2);
  const ok = rings.length === nodes && nodes >= MIN_NODES && nodes <= MAX_NODES && labelsOk && sideOk && rings.some(Boolean);
  return ok ? { labels, rings, side } : null;
}

/** Page URL with the given hash. */
export const pageUrl = (hash) => `${location.origin}${location.pathname}#${hash}`;

/**
 * Share with the OS share sheet when there is one, otherwise copy the URL.
 * @param {{title: string, text?: string, url: string, files?: File[]}} data
 */
export async function shareOrCopy(data) {
  const canShare = navigator.share && (!data.files || navigator.canShare?.({ files: data.files }));
  if (canShare) {
    try {
      await navigator.share(data);
      return;
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return; // the player closed the sheet
    }
  }
  if (data.files) {
    download(data.files[0]);
    return;
  }
  await copyText(data.url, 'リンクをコピーしました');
}

/** @param {string} text @param {string} done message after copying */
export async function copyText(text, done) {
  try {
    await navigator.clipboard.writeText(text);
    notice(done);
  } catch {
    window.prompt('コピーしてください', text); // clipboard blocked (http, old browser)
  }
}

/** Save a file through a temporary link. @param {File} file */
export function download(file) {
  const url = URL.createObjectURL(file);
  const a = Object.assign(document.createElement('a'), { href: url, download: file.name });
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
