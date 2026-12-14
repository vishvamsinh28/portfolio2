/**
 * The hazard sheet: crates with warning stripes, spike rails, the slider
 * capsule and the laser emitters. Crates and spikes render per-width and
 * cache by it — adjacent grid cells merge into one sprite.
 */

import { INK } from "./sprite-tools.js";

export const createHazardSprites = (cached) => ({
  crate: (w) =>
    cached(`crate-${w}`, w, 22, (g) => {
      g.fillStyle = INK;
      g.fillRect(0, 0, w, 22);
      g.fillStyle = "#3a3f63";
      g.fillRect(1, 1, w - 2, 20);
      g.fillStyle = "#575e8f"; // top bevel
      g.fillRect(1, 1, w - 2, 2);
      g.fillStyle = "#262a49"; // bottom shadow
      g.fillRect(1, 18, w - 2, 3);
      // Hazard band.
      g.fillStyle = "#171a33";
      g.fillRect(1, 8, w - 2, 7);
      g.fillStyle = "#ffc93e";
      for (let x = -6; x < w; x += 10) {
        for (let i = 0; i < 5; i += 1) {
          const sx = x + i;
          if (sx >= 1 && sx < w - 1) g.fillRect(sx, 9 + i, 1, 1);
        }
        for (let i = 0; i < 5; i += 1) {
          const sx = x + i;
          if (sx >= 1 && sx < w - 1) g.fillRect(sx, 9 + i, 5 - i > 2 ? 2 : 1, 1);
        }
      }
      g.fillStyle = "#0d0f24";
      g.fillRect(1, 8, w - 2, 1);
      g.fillRect(1, 14, w - 2, 1);
      // Corner bolts.
      g.fillStyle = "#8b93c9";
      for (const [bx, by] of [
        [3, 3],
        [w - 5, 3],
        [3, 16],
        [w - 5, 16],
      ]) {
        g.fillRect(bx, by, 2, 2);
      }
    }),

  spikes: (w) =>
    cached(`spikes-${w}`, w, 14, (g) => {
      // Base rail.
      g.fillStyle = INK;
      g.fillRect(0, 11, w, 3);
      g.fillStyle = "#454b76";
      g.fillRect(1, 12, w - 2, 1);
      const n = Math.max(1, Math.round(w / 13));
      const step = w / n;
      for (let i = 0; i < n; i += 1) {
        const cx = Math.round(i * step + step / 2);
        // Pyramid, outlined, lit from the left.
        for (let y = 0; y < 10; y += 1) {
          const half = Math.round((y / 10) * 5) + 1;
          g.fillStyle = INK;
          g.fillRect(cx - half, 1 + y, half * 2, 1);
        }
        for (let y = 2; y < 10; y += 1) {
          const half = Math.round((y / 10) * 5);
          g.fillStyle = "#9aa3d8";
          g.fillRect(cx - half, 1 + y, half, 1);
          g.fillStyle = "#565e94";
          g.fillRect(cx, 1 + y, half, 1);
        }
        g.fillStyle = "#e8ecff";
        g.fillRect(cx - 1, 2, 1, 2); // glint
      }
    }),

  slider: () =>
    cached("slider", 54, 18, (g) => {
      g.fillStyle = INK;
      g.fillRect(0, 2, 54, 14);
      g.fillRect(2, 0, 50, 18);
      g.fillStyle = "#3a3f63";
      g.fillRect(3, 1, 48, 16);
      g.fillStyle = "#575e8f";
      g.fillRect(3, 1, 48, 2);
      g.fillStyle = "#262a49";
      g.fillRect(3, 13, 48, 4);
      // Thruster fins.
      g.fillStyle = "#8b93c9";
      g.fillRect(0, 6, 2, 6);
      g.fillRect(52, 6, 2, 6);
      // Warning lamp housing (lit at draw time).
      g.fillStyle = "#171a33";
      g.fillRect(23, 5, 8, 8);
    }),

  emitter: () =>
    cached("emitter", 10, 12, (g) => {
      g.fillStyle = INK;
      g.fillRect(0, 0, 10, 12);
      g.fillStyle = "#3a3f63";
      g.fillRect(1, 1, 8, 10);
      g.fillStyle = "#575e8f";
      g.fillRect(1, 1, 8, 2);
      g.fillStyle = "#171a33";
      g.fillRect(3, 4, 4, 4); // lens well
    }),
});
