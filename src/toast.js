// Small pop-up messages at the bottom of the screen.
const TOAST_MS = 3200;
const FADE_MS = 600;
const MAX_TOASTS = 2;

let box = null;

/**
 * @param {string} html trusted markup (built from our own data, never from user input)
 * @param {string} [cls] extra class, e.g. a rarity
 */
export function toast(html, cls = '') {
  if (!box) {
    box = document.createElement('div');
    box.className = 'toasts';
    document.body.appendChild(box);
  }
  const el = document.createElement('div');
  el.className = `toast ${cls}`;
  el.innerHTML = html;
  box.appendChild(el);
  [...box.children].slice(0, -MAX_TOASTS).forEach((old) => old.remove());
  setTimeout(() => el.classList.add('out'), TOAST_MS);
  setTimeout(() => el.remove(), TOAST_MS + FADE_MS);
}

/** One-line notice. @param {string} text plain text */
export function notice(text) {
  const span = document.createElement('b');
  span.textContent = text;
  toast(span.outerHTML, 'info');
}
