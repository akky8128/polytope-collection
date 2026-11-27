import { OVERVIEW, PQ_VALUES, POLYHEDRA, lookup, classifyPQ, kindOf } from './regular.js';

const fmt = (sym) => `{${sym.join(',')}}`;

/**
 * @param {HTMLElement} root
 * @param {(entry: object, cell: HTMLElement) => void} onSelect
 */
export function buildRegularTables(root, onSelect) {
  const entryCell = (entry, label) => {
    const td = document.createElement('td');
    td.className = `cell ${kindOf(entry)}`;
    td.innerHTML = `${label ?? entry.name}<br><small>${fmt(entry.sym)}</small>`;
    td.addEventListener('click', () => onSelect(entry, td));
    return td;
  };
  const blank = (cls, text = '') => {
    const td = document.createElement('td');
    td.className = `cell ${cls}`;
    td.textContent = text;
    return td;
  };
  const section = (title, note) => {
    const s = document.createElement('section');
    s.innerHTML = `<h3>${title}</h3>${note ? `<p class="note">${note}</p>` : ''}`;
    root.appendChild(s);
    return s;
  };
  const table = (parent, headers) => {
    const t = document.createElement('table');
    t.innerHTML = `<tr>${headers.map((h) => `<th>${h}</th>`).join('')}</tr>`;
    parent.appendChild(t);
    return t;
  };
  const row = (t, head, cells) => {
    const tr = document.createElement('tr');
    tr.innerHTML = `<th>${head}</th>`;
    cells.forEach((c) => tr.appendChild(c));
    t.appendChild(tr);
  };

  root.insertAdjacentHTML('beforeend', `<p class="legend">
    <span class="cell sphere">凸正多胞体</span><span class="cell star">星型</span>
    <span class="cell euclid">正充填（ユークリッド）</span><span class="cell hyperbolic">双曲（範囲外）</span></p>`);

  // 1. dimension x family
  const s1 = section('次元 × 族', '5次元以上は単体・超立方体・正軸体と立方体充填の4種だけになる。');
  const t1 = table(s1, ['次元', '単体', '超立方体', '正軸体', '正充填', 'その他（例外）']);
  OVERVIEW.forEach(({ n, families, others }) => {
    const extra = document.createElement('td');
    const wrap = document.createElement('div');
    wrap.className = 'others';
    others.forEach((e) => {
      const chip = entryCell(e);
      const div = document.createElement('div');
      div.className = chip.className;
      div.innerHTML = chip.innerHTML;
      div.addEventListener('click', () => onSelect(e, div));
      wrap.appendChild(div);
    });
    extra.appendChild(wrap);
    row(t1, `${n}`, [...families.map((e) => entryCell(e)), extra]);
  });

  // 2. {p,q}
  const s2 = section('{p, q}：多面体と平面充填', '(p−2)(q−2) が 4 より小さいと球面、4 で平面、4 より大きいと双曲。');
  const t2 = table(s2, ['p ＼ q', ...PQ_VALUES]);
  PQ_VALUES.forEach((p) => {
    row(t2, p, PQ_VALUES.map((q) => {
      const e = lookup([p, q]);
      if (e) return entryCell(e);
      return classifyPQ(p, q) === 'hyperbolic' ? blank('hyperbolic', '双曲') : blank('empty');
    }));
  });

  // 3. {p,q,r}
  const s3 = section('{p, q, r}：胞 {p,q} × 頂点形状 {q,r}', '空欄は q が合わない組。× は存在しない（または双曲）。');
  const t3 = table(s3, ['胞 ＼ 頂点形状', ...POLYHEDRA.map(fmt)]);
  POLYHEDRA.forEach(([p, q]) => {
    row(t3, fmt([p, q]), POLYHEDRA.map(([q2, r]) => {
      if (q !== q2) return blank('empty');
      const e = lookup([p, q, r]);
      return e ? entryCell(e) : blank('hyperbolic', '×');
    }));
  });
}
