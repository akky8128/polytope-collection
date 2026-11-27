// Card collection: named shapes are discovered by building them with the collection's diagram,
// whose abilities grow stage by stage (see collection/curriculum.js).
import { CARDS } from './data/cards.js';
import { createStore } from './collectionStore.js';
import { SECTIONS } from './collection/cardStyle.js';
import { createPainter, drawPicture } from './collection/painter.js';
import { buildTransfer } from './collection/transfer.js';
import { collectionImage } from './collection/shareImage.js';
import { hiddenCard, foundCard, stars } from './collection/cardFaces.js';
import { ACHIEVEMENTS, checkAchievements } from './collection/achievements.js';
import { reveal, announceStage } from './collection/reveal.js';
import { createCardModal } from './collection/cardModal.js';
import { STAGES, SECTION_STAGE, stageIndex, stageById, nextGoal } from './collection/curriculum.js';
import { toast, notice } from './toast.js';
import { shareOrCopy, pageUrl } from './share.js';

const byName = new Map(CARDS.map((c) => [c.name, c]));
const byNo = (n) => CARDS[Number(n) - 1];
const sectionTitle = (id) => SECTIONS.find(([s]) => s === id)[1];
const stageFlag = (id) => `stage-${id}`;

/** One way of building a card; a plain chain read from either end counts once. */
function routeKey({ labels, rings, side }) {
  const code = rings.join('');
  const fwd = `${labels.join(',')}:${code}${side ? `:${side.at}-${side.label}` : ''}`;
  if (side) return fwd;
  const rev = `${[...labels].reverse().join(',')}:${[...rings].reverse().join('')}`;
  return fwd < rev ? fwd : rev;
}

function badgesHtml(store) {
  const got = ACHIEVEMENTS.filter((a) => store.hasBadge(a.id)).length;
  const items = ACHIEVEMENTS.map((a) => {
    const on = store.hasBadge(a.id);
    return `<li class="${on ? 'on' : ''}"><i>${on ? '◆' : '◇'}</i><b>${a.title}</b><span>${a.goal}</span></li>`;
  }).join('');
  return `<details class="badges"><summary>実績 <b>${got}</b> / ${ACHIEVEMENTS.length}</summary><ul>${items}</ul></details>`;
}

function stageHtml(store) {
  const i = stageIndex(store);
  const goal = nextGoal(store);
  const steps = STAGES.map((s, k) => `<i class="${k <= i ? 'on' : ''}" title="${s.title}"></i>`).join('');
  const next = goal
    ? `<span class="next">次は「${goal.stage.title}」：${goal.stage.goal.text}（${goal.have} / ${goal.need}）</span>`
    : '<span class="next">すべてのステージを解放しました</span>';
  return `<div class="stage-line"><span class="steps">${steps}</span><b>STAGE ${i + 1}　${STAGES[i].title}</b>${next}</div>`;
}

/**
 * @param {HTMLElement} pane collection pane
 * @param {{open: (card: object) => void, badge: HTMLElement}} out
 * @returns {{render: () => void, observe: (shape: object, how?: object) => void, editorHost: HTMLElement,
 *   caps: () => object, onCaps: (listener: (caps: object) => void) => void}}
 *   editorHost: where the collection's own diagram editor goes (only it discovers cards)
 */
export function buildCollection(pane, { open, badge }) {
  pane.innerHTML = '<div class="col-editor"></div><div class="col-grid"></div>';
  const editorHost = pane.querySelector('.col-editor');
  const root = pane.querySelector('.col-grid');
  const store = createStore(new Set(byName.keys()));
  const picture = createPainter();
  let badgesOpen = false;
  let capsListeners = [];
  let stage = stageIndex(store);
  STAGES.slice(0, stage + 1).forEach((s) => store.setFlag(stageFlag(s.id))); // reached earlier: no fanfare
  checkAchievements(store); // goals already met by earlier progress unlock quietly

  const updateBadge = () => {
    const n = store.newCount();
    badge.textContent = n ? String(n) : '';
    badge.hidden = n === 0;
  };

  const modal = createCardModal({
    picture,
    store,
    seen: (card) => {
      store.markSeen(card.name);
      root.querySelector(`.tcard[data-card="${card.no}"]`)?.classList.remove('new');
      updateBadge();
    },
  });

  function paint(canvas, card) {
    picture(card).then((pic) => {
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      drawPicture(ctx, pic, card.rarity, 0, 0, canvas.width);
    }).catch(() => { /* picture failed: the card keeps its name and stars */ });
  }

  const cardHtml = (card) => (store.has(card.name)
    ? foundCard(card, { isNew: store.isNew(card.name) })
    : hiddenCard(card, store.hintStage(card.name)));

  function deckHtml([id, title]) {
    const cards = CARDS.filter((c) => c.section === id);
    const have = cards.filter((c) => store.has(c.name)).length;
    const opensAt = stageById(SECTION_STAGE[id]);
    if (opensAt > stage && have === 0) {
      return `<section class="deck locked"><h3>${title}<small>STAGE ${opensAt + 1}「${STAGES[opensAt].title}」で解放　${cards.length}枚</small></h3></section>`;
    }
    const done = have === cards.length ? ' done' : '';
    return `<section class="deck${done}"><h3>${title}<small>${have} / ${cards.length}</small></h3>
      <div class="cards">${cards.map(cardHtml).join('')}</div></section>`;
  }

  function render() {
    const total = CARDS.length;
    const got = store.count();
    root.innerHTML = `<div class="collection">
      ${stageHtml(store)}
      <div class="progress"><span><b>${got}</b> / ${total}</span>
        <div class="bar"><i style="width:${(100 * got) / total}%"></i></div>
        <span class="col-actions"><button data-act="transfer">引き継ぎ</button><button data-act="image">画像で共有</button></span></div>
      ${badgesHtml(store)}
      ${SECTIONS.map(deckHtml).join('')}</div>`;
    const details = root.querySelector('details.badges');
    details.open = badgesOpen;
    details.addEventListener('toggle', () => { badgesOpen = details.open; });
    root.querySelectorAll('.tcard.found').forEach((el) => paint(el.querySelector('canvas'), byNo(el.dataset.card)));
    updateBadge();
  }

  const refresh = () => { updateBadge(); if (!pane.hidden) render(); };

  /** Unlock and announce achievements. @returns {object[]} the ones unlocked now */
  const announceBadges = () => {
    const unlocked = checkAchievements(store);
    unlocked.forEach((a) => {
      toast(`<span class="label">実績解除</span><b>${a.title}</b><span class="meta">${a.goal}</span>`, 'complete');
    });
    return unlocked;
  };

  /** Open the stages whose goals are now met, with a fanfare for each new one. */
  function advanceStage() {
    const reached = stageIndex(store);
    if (reached === stage) return false;
    STAGES.slice(stage + 1, reached + 1).forEach((s, k) => {
      if (!store.hasFlag(stageFlag(s.id))) announceStage(s, stage + 2 + k);
      store.setFlag(stageFlag(s.id));
    });
    stage = reached;
    capsListeners.forEach((f) => f(STAGES[stage].caps));
    return true;
  }

  const transfer = buildTransfer(store, () => { advanceStage(); announceBadges(); refresh(); });

  async function shareImage(button) {
    button.disabled = true;
    try {
      const file = await collectionImage({ cards: CARDS, has: store.has, picture });
      const text = `多面体図鑑のコレクション ${store.count()} / ${CARDS.length}`;
      await shareOrCopy({ title: '多面体図鑑', text, url: pageUrl('collection'), files: [file] });
    } catch (err) {
      notice(`画像を作れませんでした（${err instanceof Error ? err.message : String(err)}）`);
    } finally {
      button.disabled = false;
    }
  }

  function openHint(el) {
    const card = byNo(el.dataset.hint);
    if (store.hintStage(card.name) >= card.hints.length) return;
    store.nextHint(card.name);
    el.outerHTML = hiddenCard(card, store.hintStage(card.name));
  }

  /** Open the card large (and put its diagram in the collection's editor behind it). */
  function pickCard(el) {
    const card = byNo(el.dataset.card);
    open(card); // clears the previous highlight in every pane
    el.classList.add('active');
    modal.open(card, CARDS.filter((c) => store.has(c.name)));
  }

  root.addEventListener('click', (e) => {
    const action = e.target.closest('[data-act]');
    if (action?.dataset.act === 'transfer') { transfer.open(); return; }
    if (action?.dataset.act === 'image') { shareImage(action); return; }
    const hidden = e.target.closest('.tcard.hidden');
    if (hidden) { openHint(hidden); return; }
    const found = e.target.closest('.tcard.found');
    if (found) pickCard(found);
  });

  function discovered(card) {
    reveal(card, picture);
    const deck = CARDS.filter((c) => c.section === card.section);
    if (deck.every((c) => store.has(c.name))) {
      toast(`<span class="label">COMPLETE</span><b>${sectionTitle(card.section)}</b><span class="meta">${deck.length}枚すべて発見</span>`, 'complete');
    }
  }

  /**
   * Every shape on the collection's diagram passes through here.
   * @param {object} shape result of analyse() (named after generation for exotic diagrams)
   * @param {{loaded?: boolean}} how loaded: put there by clicking a card, so not built by hand
   */
  function observe(shape, { loaded = false } = {}) {
    if (loaded) return;
    if (shape.kind === 'hyperbolic') store.setFlag('hyperbolic');
    const card = shape.name ? byName.get(shape.name) : undefined;
    let changed = false;
    if (card) {
      const isNew = store.add(card.name);
      const newRoute = store.addRoute(card.name, routeKey(shape));
      changed = isNew || newRoute;
      if (isNew) discovered(card);
      else if (newRoute && store.routeCount(card.name) >= 2) {
        toast(`<span class="label">別の作り方</span><b>${card.name}</b><span class="meta">${store.routeCount(card.name)}通り目　<em class="r${card.rarity}">${stars(card)}</em></span>`, `r${card.rarity}`);
      }
    }
    const advanced = advanceStage();
    const unlocked = announceBadges();
    if (changed || advanced || unlocked.length > 0) refresh();
  }

  updateBadge();
  return {
    render,
    observe,
    editorHost,
    caps: () => STAGES[stage].caps,
    onCaps: (listener) => { capsListeners = [...capsListeners, listener]; },
  };
}
