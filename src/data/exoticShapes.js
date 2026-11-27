// Named shapes that need hollow rings (alternation), the star label 5/2 or a side branch.
// Rings: 0 off, 1 ringed, 2 hollow. Labels: 2.5 means 5/2. side: {at, label} adds a node
// hanging from chain node `at`. Texts are original wording.

const E6 = { labels: [3, 3, 3, 3], side: { at: 2, label: 3 } };
const antiprism = (p, kanji) => ({
  name: `正${kanji}角反柱`, en: `${['', '', '', 'Triangular', 'Square', 'Pentagonal', 'Hexagonal', 'Heptagonal', 'Octagonal'][p]} antiprism`,
  section: 'snub', rarity: 2, labels: [2, p], rings: [2, 2, 2], side: null,
  text: `2枚の正${kanji}角形を少しずつねじって向かい合わせ、正三角形の帯でつないだ形（反角柱）。`,
  how: '2枚の同じ正多角形を、ねじって三角形でつないだ形',
});

/** @type {{name:string, en:string, text:string|null, how:string, section:string, rarity:number,
 *   labels:number[], rings:number[], side:{at:number,label:number}|null}[]} */
export const EXOTIC_SHAPES = [
  // ---- alternation (snub) ----
  antiprism(4, '四'), antiprism(5, '五'), antiprism(6, '六'), antiprism(7, '七'), antiprism(8, '八'),
  {
    name: '変形立方体', en: 'Snub cube', section: 'snub', rarity: 3, labels: [4, 3], rings: [2, 2, 2], side: null,
    text: '6枚の正方形と32枚の正三角形からなるアルキメデスの立体。立方体の面を離してねじり、すき間を正三角形で埋めた形で、鏡に映すと重ならない右手型と左手型がある。',
    how: '立方体の面を離して、ねじった形',
  },
  {
    name: '変形十二面体', en: 'Snub dodecahedron', section: 'snub', rarity: 3, labels: [5, 3], rings: [2, 2, 2], side: null,
    text: '12枚の正五角形と80枚の正三角形からなるアルキメデスの立体。アルキメデスの立体の中で面の数が最も多く、右手型と左手型がある。',
    how: '正十二面体の面を離して、ねじった形',
  },
  {
    name: '変形正方形タイル', en: 'Snub square tiling', section: 'snub', rarity: 3, labels: [4, 4], rings: [2, 2, 2], side: null,
    text: '正方形1枚と正三角形3枚が「3.3.4.3.4」の順に各頂点に集まる平面充填。',
    how: '正方形タイルをねじって、すき間を三角形で埋めた形',
  },
  {
    name: '変形三・六角形タイル', en: 'Snub trihexagonal tiling', section: 'snub', rarity: 3, labels: [6, 3], rings: [2, 2, 2], side: null,
    text: '正六角形1枚と正三角形4枚が各頂点に集まる平面充填。左右どちらかにねじれた模様で、鏡に映すと重ならない。',
    how: '六角形タイルをねじって、すき間を三角形で埋めた形',
  },
  {
    name: '四面体・八面体充填', en: 'Tetrahedral-octahedral honeycomb', section: 'snub', rarity: 3,
    labels: [4, 3, 4], rings: [2, 0, 0, 0], side: null,
    text: '正四面体と正八面体を交互に並べて空間を埋め尽くす充填。立方体充填の頂点を1つおきに取った形でもある。',
    how: '立方体充填の頂点を1つおきに取った形',
  },
  {
    name: '変形24胞体', en: 'Snub 24-cell', section: 'snub', rarity: 4, labels: [3, 4, 3], rings: [2, 2, 0, 0], side: null,
    text: '24個の正二十面体と120個の正四面体で囲まれた4次元の一様多胞体。600胞体から、24胞体の形に並んだ24個の頂点を取り除いた形でもある。',
    how: '切頂24胞体の頂点を1つおきに取った形',
  },
  {
    name: '変形立方体の柱体', en: 'Snub cubic prism', section: 'snub', rarity: 3, labels: [4, 3, 2], rings: [2, 2, 2, 1], side: null,
    text: '変形立方体を4次元の方向へ平行に動かした跡がつくる柱体。',
    how: 'ねじれた立体を、4次元の方向へのばした柱',
  },
  {
    name: '変形十二面体の柱体', en: 'Snub dodecahedral prism', section: 'snub', rarity: 3, labels: [5, 3, 2], rings: [2, 2, 2, 1], side: null,
    text: '変形十二面体を4次元の方向へ平行に動かした跡がつくる柱体。',
    how: 'ねじれた立体を、4次元の方向へのばした柱',
  },

  // ---- star (5/2) ----
  { name: '五芒星', en: 'Pentagram', section: 'star', rarity: 2, labels: [2.5], rings: [1, 0], side: null, text: null, how: '正五角形の頂点を1つおきに結んだ形' },
  {
    name: '星形五角柱', en: 'Pentagrammic prism', section: 'star', rarity: 2, labels: [2.5, 2], rings: [1, 0, 1], side: null,
    text: '2枚の五芒星を5枚の正方形でつないだ角柱。面どうしが交差する星型の一様多面体。',
    how: '星形の多角形を底面にした柱',
  },
  { name: '小星型十二面体', en: 'Small stellated dodecahedron', section: 'star', rarity: 3, labels: [2.5, 5], rings: [1, 0, 0], side: null, text: null, how: '面はすべて五芒星' },
  { name: '大十二面体', en: 'Great dodecahedron', section: 'star', rarity: 3, labels: [2.5, 5], rings: [0, 0, 1], side: null, text: null, how: '正五角形が、頂点のまわりに五芒星の形に集まる' },
  { name: '大星型十二面体', en: 'Great stellated dodecahedron', section: 'star', rarity: 3, labels: [2.5, 3], rings: [1, 0, 0], side: null, text: null, how: '五芒星が、1つの頂点に3枚ずつ集まる' },
  { name: '大二十面体', en: 'Great icosahedron', section: 'star', rarity: 3, labels: [2.5, 3], rings: [0, 0, 1], side: null, text: null, how: '正三角形が、頂点のまわりに五芒星の形に集まる' },
  {
    name: '十二・十二面体', en: 'Dodecadodecahedron', section: 'star', rarity: 3, labels: [2.5, 5], rings: [0, 1, 0], side: null,
    text: '12枚の正五角形と12枚の五芒星が交互に並ぶ星型一様多面体。小星型十二面体の辺の中点を頂点とする形。',
    how: '小星型十二面体に「中間」の操作をした形',
  },
  {
    name: '大二十・十二面体', en: 'Great icosidodecahedron', section: 'star', rarity: 3, labels: [2.5, 3], rings: [0, 1, 0], side: null,
    text: '20枚の正三角形と12枚の五芒星からなる星型一様多面体。頂点の配置は二十・十二面体と同じ。',
    how: '大星型十二面体に「中間」の操作をした形',
  },
  {
    name: '切頂大十二面体', en: 'Truncated great dodecahedron', section: 'star', rarity: 3, labels: [2.5, 5], rings: [0, 1, 1], side: null,
    text: '大十二面体の頂点を切り落とした星型一様多面体。12枚の五芒星と12枚の正十角形からなる。',
    how: '大十二面体に「切頂」の操作をした形',
  },
  {
    name: '大切頂二十面体', en: 'Great truncated icosahedron', section: 'star', rarity: 3, labels: [2.5, 3], rings: [0, 1, 1], side: null,
    text: '大二十面体の頂点を切り落とした星型一様多面体。12枚の五芒星と20枚の正六角形からなる。',
    how: '大二十面体に「切頂」の操作をした形',
  },
  {
    name: '斜方十二・十二面体', en: 'Rhombidodecadodecahedron', section: 'star', rarity: 3, labels: [2.5, 5], rings: [1, 0, 1], side: null,
    text: '30枚の正方形・12枚の正五角形・12枚の五芒星からなる星型一様多面体。',
    how: '小星型十二面体に「斜方」の操作をした形',
  },
  ...[
    ['3,5,5/2', '二十面体的120胞体'], ['5/2,5,3', '小星型120胞体'], ['5,5/2,5', '大120胞体'],
    ['5,3,5/2', '巨大120胞体'], ['5/2,3,5', '大星型120胞体'], ['5/2,5,5/2', '巨大星型120胞体'],
    ['5,5/2,3', '大巨大120胞体'], ['3,5/2,5', '大二十面体的120胞体'], ['3,3,5/2', '巨大600胞体'],
    ['5/2,3,3', '大巨大星型120胞体'],
  ].map(([sym, name]) => ({
    name, en: '', section: 'star', rarity: 4, labels: sym.split(',').map((s) => (s === '5/2' ? 2.5 : Number(s))),
    rings: [1, 0, 0, 0], side: null, text: null, how: '4次元の星型正多胞体（シュレーフリ＝ヘス多胞体）の1つ',
  })),

  // ---- branched diagrams ----
  {
    name: '5次元半超立方体', en: '5-demicube', section: 'branched', rarity: 4, labels: [3, 3, 3], rings: [0, 0, 0, 1, 0], side: { at: 2, label: 3 },
    text: '5次元超立方体の頂点を1つおきに取った形。16個の頂点を持ち、16胞体と5胞体で囲まれる。',
    how: '5次元超立方体の頂点を1つおきに取った形',
  },
  {
    name: '6次元半超立方体', en: '6-demicube', section: 'branched', rarity: 4, labels: [3, 3, 3, 3], rings: [0, 0, 0, 0, 1, 0], side: { at: 3, label: 3 },
    text: '6次元超立方体の頂点を1つおきに取った形。32個の頂点を持つ。',
    how: '6次元超立方体の頂点を1つおきに取った形',
  },
  {
    name: '2₂₁多胞体', en: '2_21 polytope', section: 'branched', rarity: 4, ...E6, rings: [1, 0, 0, 0, 0, 0],
    text: '27個の頂点を持つ6次元の一様多胞体（ゴセット多胞体）。27個の頂点は、3次曲面の上に必ず乗っている27本の直線と対応している。',
    how: 'E₆ という特別な群からだけ生まれる形',
  },
  {
    name: '1₂₂多胞体', en: '1_22 polytope', section: 'branched', rarity: 4, ...E6, rings: [0, 0, 0, 0, 0, 1],
    text: '72個の頂点を持つ6次元の一様多胞体。E₆ 格子のいちばん短いベクトル72本の向きに頂点を置いた形。',
    how: 'E₆ の短い枝の先に環を付けた形',
  },
  {
    name: '中間2₂₁多胞体', en: 'Rectified 2_21 polytope', section: 'branched', rarity: 4, ...E6, rings: [0, 1, 0, 0, 0, 0],
    text: '2₂₁多胞体の辺の中点を頂点とする6次元の一様多胞体。',
    how: '2₂₁多胞体に「中間」の操作をした形',
  },
  {
    name: '切頂2₂₁多胞体', en: 'Truncated 2_21 polytope', section: 'branched', rarity: 4, ...E6, rings: [1, 1, 0, 0, 0, 0],
    text: '2₂₁多胞体の頂点を切り落とした6次元の一様多胞体。',
    how: '2₂₁多胞体に「切頂」の操作をした形',
  },
  {
    name: '中間1₂₂多胞体', en: 'Rectified 1_22 polytope', section: 'branched', rarity: 4, ...E6, rings: [0, 0, 1, 0, 0, 0],
    text: '1₂₂多胞体の辺の中点を頂点とする6次元の一様多胞体。',
    how: '1₂₂多胞体に「中間」の操作をした形',
  },
];

/** Descriptions of shapes with no entry in the other text tables. */
export const EXTRA_TEXT = {
  線分: { en: 'Line segment', text: '2つの頂点を結ぶ、いちばん単純な図形。どの次元の図形も、辺という線分を組み合わせてできている。' },
  ...Object.fromEntries(EXOTIC_SHAPES.filter((s) => s.text).map((s) => [s.name, { en: s.en, text: s.text }])),
};
