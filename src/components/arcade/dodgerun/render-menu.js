/**
 * The menu backdrop: a quiet night over the city — stars, a two-layer
 * skyline built from hash noise, and the road line on the horizon.
 * Pure decor; menus never show live gameplay (or anything that peeks
 * out from behind the UI).
 */

import { BANDS, hash, rgba } from "./palette.js";
import { drawSky, drawStars } from "./render-env.js";

export const drawMenuScene = (bg, view, stars, t) => {
  const theme = BANDS[0];
  const { bufW, bufH } = view;
  drawSky(bg, view, theme);
  drawStars(bg, view, stars, theme, t * 9, t);

  // Skyline: two silhouette layers built from hash noise.
  for (const [layer, col, base, hMax] of [
    [1, "rgba(13,15,36,0.9)", 0.6, 90],
    [2, "rgba(7,8,22,1)", 0.72, 56],
  ]) {
    bg.fillStyle = col;
    const w = 14;
    for (let i = 0; i <= bufW / w; i += 1) {
      const h = 14 + hash(i * 13.7 + layer * 501) * hMax;
      bg.fillRect(i * w, Math.round(bufH * base - h), w, Math.round(h) + 2);
      if (hash(i * 3.3 + layer * 77) > 0.6) {
        bg.fillStyle = "rgba(255,201,62,0.35)";
        bg.fillRect(i * w + 4, Math.round(bufH * base - h + 6), 2, 2);
        bg.fillStyle = col;
      }
    }
    bg.fillRect(0, Math.round(bufH * base), bufW, bufH);
  }

  // The empty road on the horizon.
  const roadY = Math.round(bufH * 0.86);
  bg.fillStyle = "rgba(6,7,18,0.9)";
  bg.fillRect(0, roadY, bufW, bufH - roadY);
  bg.fillStyle = rgba(theme.rail, 0.65);
  bg.fillRect(0, roadY, bufW, 2);
  bg.fillStyle = rgba(theme.rail, 0.14);
  bg.fillRect(0, roadY + 2, bufW, 3);
};
