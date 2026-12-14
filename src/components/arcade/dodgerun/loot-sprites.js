/**
 * Everything worth steering into: spinning coins (four squash frames of
 * one disc), the diamond, the star, and the power-up chips.
 */

import { INK } from "./sprite-tools.js";
import { drawTextInto } from "./pixel-font.js";

export const POWER_COLORS = {
  shield: "#4fd7ff",
  magnet: "#ff7a6c",
  double: "#ffd23e",
  ghost: "#cfd6ff",
};

export const createLootSprites = (cached) => {
  const coinFrame = (key, size, face, rim, frame) =>
    cached(`${key}-${frame}`, size + 2, size + 2, (g) => {
      const widths = [size, size - 3, 2, size - 3];
      const w = widths[frame];
      const x = Math.round((size + 2 - w) / 2);
      g.fillStyle = INK;
      g.fillRect(x - 1, 0, w + 2, size + 2);
      g.fillStyle = rim;
      g.fillRect(x, 1, w, size);
      if (w > 3) {
        g.fillStyle = face;
        g.fillRect(x + 1, 2, w - 2, size - 2);
        g.fillStyle = "#fff7d6";
        g.fillRect(x + 1, 2, Math.max(1, w - 5), 2); // shine
        if (key === "gold" && w > 5) {
          g.fillStyle = rim;
          g.fillRect(x + 2, 4, w - 4, size - 6); // double ring
          g.fillStyle = face;
          g.fillRect(x + 3, 5, w - 6, size - 8);
        }
      } else {
        g.fillStyle = "#ffffff";
        g.fillRect(x, 2, w, size - 2); // edge-on flash
      }
    });

  return {
    coin: (frame) => coinFrame("coin", 8, "#ffc93e", "#c98a12", frame),
    gold: (frame) => coinFrame("gold", 11, "#ffd76a", "#b97700", frame),

    diamond: () =>
      cached("diamond", 11, 10, (g) => {
        const rows = [
          [3, 5],
          [2, 7],
          [1, 9],
          [2, 7],
          [3, 5],
          [4, 3],
          [5, 1],
        ];
        rows.forEach(([x, w], y) => {
          g.fillStyle = INK;
          g.fillRect(x - 1, y + 1, w + 2, 1);
        });
        rows.forEach(([x, w], y) => {
          g.fillStyle = "#54e8e0";
          g.fillRect(x, y + 1, w, 1);
        });
        g.fillStyle = "#b8fffb";
        g.fillRect(3, 2, 2, 2); // sparkle facet
        g.fillStyle = "#1fa7a5";
        g.fillRect(6, 4, 3, 2);
      }),

    star: () =>
      cached("star", 13, 13, (g) => {
        const arm = (x, y, w, h) => {
          g.fillStyle = INK;
          g.fillRect(x - 1, y - 1, w + 2, h + 2);
        };
        arm(5, 0, 3, 13);
        arm(0, 5, 13, 3);
        g.fillStyle = "#ffd76a";
        g.fillRect(5, 0, 3, 13);
        g.fillRect(0, 5, 13, 3);
        g.fillStyle = "#fff2c0";
        g.fillRect(5, 1, 2, 5);
        g.fillRect(1, 5, 5, 2);
        g.fillStyle = "#c98a12";
        g.fillRect(7, 7, 4, 1);
        g.fillRect(7, 7, 1, 4);
      }),

    powerChip: (kind) =>
      cached(`pow-${kind}`, 16, 16, (g) => {
        const col = POWER_COLORS[kind];
        g.fillStyle = INK;
        g.fillRect(1, 0, 14, 16);
        g.fillRect(0, 1, 16, 14);
        g.fillStyle = "#1b1e3f";
        g.fillRect(1, 1, 14, 14);
        g.fillStyle = "rgba(255,255,255,0.14)";
        g.fillRect(1, 1, 14, 2);
        g.fillStyle = col;
        const px = (x, y, w = 1, h = 1) => g.fillRect(x, y, w, h);
        if (kind === "shield") {
          px(5, 3, 6, 1);
          px(4, 4, 8, 4);
          px(5, 8, 6, 2);
          px(6, 10, 4, 1);
          px(7, 11, 2, 1);
          g.fillStyle = "#dff7ff";
          px(6, 4, 2, 3);
        } else if (kind === "magnet") {
          px(4, 3, 3, 7);
          px(9, 3, 3, 7);
          px(4, 9, 8, 3);
          g.fillStyle = "#0d0f24";
          px(6, 9, 4, 3);
          g.fillStyle = "#ffffff";
          px(4, 3, 3, 2);
          px(9, 3, 3, 2);
        } else if (kind === "double") {
          drawTextInto(g, "2x", 4, 5, col);
        } else if (kind === "ghost") {
          px(5, 3, 6, 1);
          px(4, 4, 8, 7);
          px(4, 11, 2, 1);
          px(7, 11, 2, 1);
          px(10, 11, 2, 1);
          g.fillStyle = "#3b415e";
          px(6, 6, 1, 2);
          px(9, 6, 1, 2);
        }
      }),
  };
};
