// Achievements: goals shown on the collection page, unlocked once and kept in the store.
import { CARDS } from '../data/cards.js';

const count = (store) => store.count();
const deckDone = (section) => (store) =>
  CARDS.filter((c) => c.section === section).every((c) => store.has(c.name));
const maxRoutes = (store) => Math.max(0, ...CARDS.map((c) => store.routeCount(c.name)));

const SECTION_BADGES = [
  ['polygon', '正多角形の達人', '線分と正多角形をすべて発見'],
  ['platonic', 'プラトンの5兄弟', '正多面体を5種すべて発見'],
  ['archimedean', 'アルキメデスの工房', 'アルキメデスの立体をすべて発見'],
  ['prism', '角柱コレクター', '角柱をすべて発見'],
  ['tiling', 'タイル職人', '平面充填をすべて発見'],
  ['regular4', '4次元の住人', '4次元の正多胞体を6種すべて発見'],
  ['uniform4', '一様多胞体博士', '4次元一様多胞体をすべて発見'],
  ['prism4', '柱の向こう側', '多面体の柱体をすべて発見'],
  ['duoprism', '掛け算の名人', 'デュオプリズムをすべて発見'],
  ['honeycomb', '空間の大工', '空間充填をすべて発見'],
  ['star', '星を集める人', '星型の図形をすべて発見'],
  ['snub', 'ねじれの達人', '交代でできる図形をすべて発見'],
  ['higher', '高次元の旅人', '高次元の図形をすべて発見'],
  ['branched', '例外の発見者', '枝分かれ図形をすべて発見'],
];

/** @type {{id: string, title: string, goal: string, test: (store: object) => boolean}[]} */
export const ACHIEVEMENTS = [
  { id: 'first', title: 'はじめの1枚', goal: 'カードを1枚発見', test: (s) => count(s) >= 1 },
  { id: 'c10', title: '駆け出しの収集家', goal: 'カードを10枚発見', test: (s) => count(s) >= 10 },
  { id: 'c30', title: '図鑑の常連', goal: 'カードを30枚発見', test: (s) => count(s) >= 30 },
  { id: 'c60', title: '多胞体マニア', goal: 'カードを60枚発見', test: (s) => count(s) >= 60 },
  { id: 'all', title: '図鑑完成', goal: `カードを${CARDS.length}枚すべて発見`, test: (s) => count(s) >= CARDS.length },
  ...SECTION_BADGES.map(([section, title, goal]) => ({ id: `deck-${section}`, title, goal, test: deckDone(section) })),
  {
    id: 'rare', title: 'レアハンター', goal: '★★★★ のカードを3枚発見',
    test: (s) => CARDS.filter((c) => c.rarity === 4 && s.has(c.name)).length >= 3,
  },
  {
    id: 'giant', title: '巨大図形', goal: '頂点が1万個を超える図形を発見',
    test: (s) => CARDS.some((c) => (c.stats.v ?? 0) > 10000 && s.has(c.name)),
  },
  { id: 'route2', title: '別の道', goal: '同じカードを2通りの図形から作る', test: (s) => maxRoutes(s) >= 2 },
  { id: 'route3', title: '三つの道', goal: '同じカードを3通りの図形から作る', test: (s) => maxRoutes(s) >= 3 },
  {
    id: 'self', title: '自力で発見', goal: 'ヒントを見ずに20枚発見',
    test: (s) => CARDS.filter((c) => s.has(c.name) && s.hintStage(c.name) === 0).length >= 20,
  },
  { id: 'hyperbolic', title: '双曲空間をのぞく', goal: 'ユークリッド空間に描けない図形を作る', test: (s) => s.hasFlag('hyperbolic') },
];

/**
 * Unlock every achievement whose goal is met.
 * @returns {object[]} the achievements unlocked by this call
 */
export function checkAchievements(store) {
  return ACHIEVEMENTS.filter((a) => !store.hasBadge(a.id) && a.test(store) && store.unlock(a.id));
}
