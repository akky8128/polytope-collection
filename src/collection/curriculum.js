// Curriculum of the collection: what the diagram can do grows step by step, each step unlocked
// by finding cards with what the previous step allowed.
import { CARDS } from '../data/cards.js';

const PLAIN = [3, 4, 5, 6, 7, 8];
const WITH_TWO = [2, ...PLAIN];
const WITH_STAR = [...WITH_TWO, 2.5];

const caps = (maxNodes, ringMode, labels, extra = {}) => ({ maxNodes, ringMode, labels, hollow: false, branch: false, ...extra });
const inSections = (store, sections) => CARDS.filter((c) => sections.includes(c.section) && c.name !== '線分' && store.has(c.name)).length;

/**
 * goal: what unlocks this stage (counted with the previous stage's abilities).
 * @type {{id:string, title:string, text:string, caps:object, goal?:{text:string, need:number, count:(store:object)=>number}}[]}
 */
export const STAGES = [
  { id: 'line', title: '線分', text: '1つの ○ から始まる。', caps: caps(1, 'fixed', [3]) },
  {
    id: 'plane', title: '2次元', text: '○ を2つにすると、多角形が作れる。', caps: caps(2, 'fixed', PLAIN),
    goal: { text: '線分を発見', need: 1, count: (s) => (s.has('線分') ? 1 : 0) },
  },
  {
    id: 'space', title: '3次元', text: '○ を3つ並べると、立体や平面のタイル張りが作れる。', caps: caps(3, 'fixed', WITH_TWO),
    goal: { text: '正多角形を3種', need: 3, count: (s) => inSections(s, ['polygon']) },
  },
  {
    id: 'rings', title: '環', text: '○ を押すと環を付け外しできる。環の付け方しだいで形が変わる。', caps: caps(3, 'free', WITH_TWO),
    goal: { text: '正多面体を3種', need: 3, count: (s) => inSections(s, ['platonic']) },
  },
  {
    id: '4d', title: '4次元', text: '○ を4つまで並べられる。4次元の図形と空間の充填が作れる。', caps: caps(4, 'free', WITH_TWO),
    goal: { text: 'アルキメデスの立体を4種', need: 4, count: (s) => inSections(s, ['archimedean']) },
  },
  {
    id: 'star', title: '星型', text: '枝の数に 5/2 が加わる。面が交差する星型の図形が作れる。', caps: caps(4, 'free', WITH_STAR),
    goal: { text: '4次元の図形を6種', need: 6, count: (s) => inSections(s, ['regular4', 'uniform4', 'prism4', 'duoprism']) },
  },
  {
    id: 'snub', title: '交代', text: '環の付いた ○ をもう一度押すと白抜きの環になる。頂点を1つおきに取った、ねじれた図形が作れる。',
    caps: caps(4, 'free', WITH_STAR, { hollow: true }),
    goal: { text: '星型の図形を3種', need: 3, count: (s) => inSections(s, ['star']) },
  },
  {
    id: 'higher', title: '高次元', text: '○ を6つまで並べられる。5次元・6次元の図形が作れる。', caps: caps(6, 'free', WITH_STAR, { hollow: true }),
    goal: { text: '交代でできる図形を3種', need: 3, count: (s) => inSections(s, ['snub']) },
  },
  {
    id: 'branch', title: '枝分かれ', text: '⑂ で、並んだ ○ の途中から枝を出せる。', caps: caps(6, 'free', WITH_STAR, { hollow: true, branch: true }),
    goal: { text: '高次元の図形を3種', need: 3, count: (s) => inSections(s, ['higher']) },
  },
];

/** The stage at which each card section opens. */
export const SECTION_STAGE = {
  polygon: 'line', platonic: 'space', tiling: 'space', archimedean: 'rings', prism: 'rings',
  regular4: '4d', uniform4: '4d', prism4: '4d', duoprism: '4d', honeycomb: '4d',
  star: 'star', snub: 'snub', higher: 'higher', branched: 'branch',
};

/** Index of the highest stage reached (stages unlock in order). */
export function stageIndex(store) {
  let i = 0;
  while (i + 1 < STAGES.length && STAGES[i + 1].goal.count(store) >= STAGES[i + 1].goal.need) i++;
  return i;
}

export const stageById = (id) => STAGES.findIndex((s) => s.id === id);

/** What is needed for the next stage, or null when everything is open. */
export function nextGoal(store) {
  const next = STAGES[stageIndex(store) + 1];
  if (!next) return null;
  return { stage: next, have: Math.min(next.goal.count(store), next.goal.need), need: next.goal.need };
}
