// Dialog for moving the collection to another device with a save code.
import { encodeSave, decodeSave } from '../saveCode.js';
import { copyText } from '../share.js';

/**
 * @param {{names: () => string[], merge: (names: string[]) => number}} store
 * @param {() => void} changed called after cards were added
 * @returns {{open: () => void}}
 */
export function buildTransfer(store, changed) {
  const dialog = document.createElement('dialog');
  dialog.className = 'transfer';
  dialog.innerHTML = `<h3>引き継ぎ</h3>
    <label for="save-out">この端末のセーブコード</label>
    <div class="row"><input id="save-out" readonly spellcheck="false"><button data-copy>コピー</button></div>
    <label for="save-in">別の端末のセーブコード</label>
    <div class="row"><input id="save-in" placeholder="PZ1-…" spellcheck="false" autocomplete="off"><button data-load>読み込む</button></div>
    <p class="msg" role="status"></p>
    <button class="close" data-close>閉じる</button>`;
  document.body.appendChild(dialog);
  const out = dialog.querySelector('#save-out');
  const input = dialog.querySelector('#save-in');
  const msg = dialog.querySelector('.msg');

  const say = (text, bad = false) => {
    msg.textContent = text;
    msg.classList.toggle('bad', bad);
  };

  function load() {
    const result = decodeSave(input.value);
    if (!result.ok) { say(result.error, true); return; }
    const added = store.merge(result.names);
    out.value = encodeSave(store.names());
    say(added ? `${added}枚のカードを追加しました。` : '新しいカードはありませんでした。');
    if (added) changed();
  }

  dialog.addEventListener('click', (e) => {
    if (e.target === dialog || e.target.closest('[data-close]')) dialog.close();
    else if (e.target.closest('[data-copy]')) copyText(out.value, 'セーブコードをコピーしました');
    else if (e.target.closest('[data-load]')) load();
  });
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') load(); });

  return {
    open() {
      out.value = encodeSave(store.names());
      input.value = '';
      say('');
      dialog.showModal();
    },
  };
}
