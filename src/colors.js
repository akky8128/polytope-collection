// Face colours by number of polygon sides (shared by the viewer and the info card).

export const FACE_COLORS = {
  3: 0x4f9dff, 4: 0xffb347, 5: 0x7ee081, 6: 0xff6f91, 8: 0xc39bff, 10: 0x5fe0d6, 12: 0xf2e86d,
};
export const DEFAULT_FACE_COLOR = 0xaaaaaa;

/** @param {number} sides */
export const faceColorHex = (sides) => FACE_COLORS[sides] ?? DEFAULT_FACE_COLOR;

/** @param {number} sides */
export const faceColorCss = (sides) => `#${faceColorHex(sides).toString(16).padStart(6, '0')}`;
