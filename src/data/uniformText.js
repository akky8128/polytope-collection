// Encyclopedia text for uniform (non-regular) Wythoff shapes (original wording).
// Keyed by Japanese display name.

/** @type {Record<string, {en: string, text: string}>} */
export const UNIFORM_TEXT = {
  // ---- Archimedean solids ----
  '切頂四面体': { en: 'Truncated tetrahedron', text: '正四面体の4つの頂点を切り落とした形。4枚の正三角形と4枚の正六角形からなる。' },
  '立方八面体': { en: 'Cuboctahedron', text: '立方体（または正八面体）の辺の中点を頂点とする形で、8枚の正三角形と6枚の正方形からなる。中心から頂点までの距離が辺の長さと等しく、1つの球のまわりに同じ球を最密に12個並べたときの中心の配置になる。' },
  '切頂立方体': { en: 'Truncated cube', text: '立方体の頂点を切り落とし、各面を正八角形にした形。8枚の正三角形と6枚の正八角形からなる。' },
  '切頂八面体': { en: 'Truncated octahedron', text: '正八面体の頂点を切り落とした形で、6枚の正方形と8枚の正六角形からなる。この立体だけで空間を埋め尽くせる（二重切頂立方体充填）。ケルビン卿が石けんの泡の構造のモデルに用いた。' },
  '斜方立方八面体': { en: 'Rhombicuboctahedron', text: '8枚の正三角形と18枚の正方形からなる。立方体の6面を外側へ押し出し、できた隙間を正方形と正三角形で埋めた形とみなせる。' },
  '斜方切頂立方八面体': { en: 'Truncated cuboctahedron', text: '12枚の正方形・8枚の正六角形・6枚の正八角形からなる。B₃ 群のすべての鏡から等距離の点を頂点に選んだ形で、頂点の数48は対称群の位数と一致する。' },
  '二十・十二面体': { en: 'Icosidodecahedron', text: '正十二面体（または正二十面体）の辺の中点を頂点とする形で、20枚の正三角形と12枚の正五角形からなる。辺は6本の大円上に並び、それぞれが正十角形の輪をつくる。' },
  '切頂十二面体': { en: 'Truncated dodecahedron', text: '正十二面体の頂点を切り落とした形で、20枚の正三角形と12枚の正十角形からなる。' },
  '切頂二十面体': { en: 'Truncated icosahedron', text: '正二十面体の頂点を切り落とした形で、12枚の正五角形と20枚の正六角形からなる。サッカーボールの模様や、炭素原子60個でできたフラーレン C₆₀ の形として知られる。' },
  '斜方二十・十二面体': { en: 'Rhombicosidodecahedron', text: '20枚の正三角形・30枚の正方形・12枚の正五角形からなる。正十二面体の面を外側へ押し出し、隙間を埋めた形とみなせる。' },
  '斜方切頂二十・十二面体': { en: 'Truncated icosidodecahedron', text: '30枚の正方形・20枚の正六角形・12枚の正十角形からなり、アルキメデスの立体の中で頂点と辺が最も多い。頂点の数120は H₃ 群の位数と一致する。' },

  // ---- Archimedean tilings ----
  '切頂正方形タイル': { en: 'Truncated square tiling', text: '正方形1枚と正八角形2枚が各頂点に集まる平面充填。床のタイル模様によく使われる。' },
  '三・六角形タイル': { en: 'Trihexagonal tiling', text: '正三角形と正六角形を交互に並べた平面充填。竹かごの「かごめ」模様として知られ、物理学ではカゴメ格子と呼ばれる。' },
  '切頂六角形タイル': { en: 'Truncated hexagonal tiling', text: '正三角形1枚と正十二角形2枚が各頂点に集まる平面充填。' },
  '斜方三・六角形タイル': { en: 'Rhombitrihexagonal tiling', text: '正三角形・正方形・正六角形を、正方形をはさみながら並べた平面充填。' },
  '切頂三・六角形タイル': { en: 'Truncated trihexagonal tiling', text: '正方形・正六角形・正十二角形が各頂点に1枚ずつ集まる平面充填。' },

  // ---- convex uniform honeycombs ----
  '切頂立方体充填': { en: 'Truncated cubic honeycomb', text: '切頂立方体と正八面体で3次元空間を埋め尽くす一様充填。' },
  '中間立方体充填': { en: 'Rectified cubic honeycomb', text: '正八面体と立方八面体で3次元空間を埋め尽くす一様充填。' },
  '二重切頂立方体充填': { en: 'Bitruncated cubic honeycomb', text: '切頂八面体だけで3次元空間を埋め尽くす一様充填。各切頂八面体の中心は体心立方格子をなす。泡の構造のモデル（ケルビン構造）の土台にもなった。' },
  '斜方立方体充填': { en: 'Cantellated cubic honeycomb', text: '斜方立方八面体・立方八面体・立方体で3次元空間を埋め尽くす一様充填。' },
  '斜方切頂立方体充填': { en: 'Cantitruncated cubic honeycomb', text: '斜方切頂立方八面体・切頂八面体・立方体で3次元空間を埋め尽くす一様充填。' },
  'ランシ切頂立方体充填': { en: 'Runcitruncated cubic honeycomb', text: '斜方立方八面体・切頂立方体・正八角柱・立方体で3次元空間を埋め尽くす一様充填。' },
  '全切頂立方体充填': { en: 'Omnitruncated cubic honeycomb', text: '斜方切頂立方八面体と正八角柱で3次元空間を埋め尽くす一様充填。' },
};

/** Short explanation of each Wythoff operation, used for 4D shapes without their own text. */
export const OPERATION_TEXT = {
  切頂: 'すべての頂点を辺の途中まで切り落とした形（truncation）。元の胞は切頂された形になり、切り口には頂点形状が現れる。',
  中間: '頂点を辺の中点まで切り落とした形（rectification）。元の辺の中点が新しい頂点になる。',
  二重切頂: '元の図形とその双対のちょうど中間で切頂した形（bitruncation）。双対の側から見ても同じ操作になる。',
  斜方: '2次元の面を外側へ押し広げ、できた隙間を新しい胞で埋めた形（cantellation）。',
  ランシ: '胞を外側へ押し広げ、隙間を角柱などで埋めた形（runcination）。元の図形の胞と双対の胞が両方現れる。',
  斜方切頂: '斜方化と切頂を同時に行った形（cantitruncation）。',
  ランシ切頂: 'ランシ化と切頂を同時に行った形（runcitruncation）。',
  全切頂: 'すべての鏡から等距離の点を頂点に選んだ形（omnitruncation）。',
};
