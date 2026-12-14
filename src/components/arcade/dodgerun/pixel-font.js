/**
 * A 3×5 pixel font — digits plus the handful of glyphs the in-world
 * popups use (+12, x4!, and the 2X power chip). Drawn as fillRects so it
 * scales chunky and never blurs.
 */

import { INK } from "./sprite-tools.js";

const GLYPHS = {
  0: ["111", "101", "101", "101", "111"],
  1: ["010", "110", "010", "010", "111"],
  2: ["111", "001", "111", "100", "111"],
  3: ["111", "001", "011", "001", "111"],
  4: ["101", "101", "111", "001", "001"],
  5: ["111", "100", "111", "001", "111"],
  6: ["111", "100", "111", "101", "111"],
  7: ["111", "001", "010", "010", "010"],
  8: ["111", "101", "111", "101", "111"],
  9: ["111", "101", "111", "001", "111"],
  x: ["000", "101", "010", "101", "000"],
  "+": ["000", "010", "111", "010", "000"],
  "-": ["000", "000", "111", "000", "000"],
  "!": ["010", "010", "010", "000", "010"],
};

export function drawTextInto(g, text, x, y, color) {
  g.fillStyle = color;
  let cx = x;
  for (const ch of String(text)) {
    const glyph = GLYPHS[ch];
    if (!glyph) {
      cx += 2;
      continue;
    }
    for (let r = 0; r < 5; r += 1) {
      for (let c = 0; c < 3; c += 1) {
        if (glyph[r][c] === "1") g.fillRect(cx + c, y + r, 1, 1);
      }
    }
    cx += 4;
  }
  return cx - x;
}

export const textWidth = (text) => String(text).length * 4 - 1;

/** Pixel text with an ink shadow, straight onto the target context. */
export const text = (g, str, x, y, color) => {
  drawTextInto(g, str, x + 1, y + 1, INK);
  drawTextInto(g, str, x, y, color);
};
