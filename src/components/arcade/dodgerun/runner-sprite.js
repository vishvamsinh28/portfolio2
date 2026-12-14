/**
 * The runner: 12×15, feet on the bottom row, four-frame cycle (contact,
 * pass, contact with legs swapped, pass). One drawing recolors into all
 * five team liveries via the cache key.
 */

import { INK, shade } from "./sprite-tools.js";

export const createRunnerSprite = (cached) => (color, frame) =>
  cached(`run-${color.key}-${frame}`, 12, 15, (g) => {
    const B = color.body;
    const Bd = shade(color.body, 0.62);
    const T = color.trim;
    const bob = frame % 2 === 1 ? 1 : 0; // pass frames ride 1px higher

    const px = (x, y, w, h, col) => {
      g.fillStyle = col;
      g.fillRect(x, y + bob, w, h);
    };

    // Helmet dome + visor.
    px(3, 0, 6, 1, INK);
    px(2, 1, 8, 1, INK);
    px(3, 1, 6, 1, T);
    px(2, 2, 8, 2, INK);
    px(3, 2, 6, 1, T);
    px(3, 3, 6, 2, "#e9fbff"); // visor
    px(2, 3, 1, 2, INK);
    px(9, 3, 1, 2, INK);
    px(4, 3, 2, 1, "#8ef2ff"); // visor glint
    px(2, 5, 8, 1, INK);
    // Torso.
    px(2, 6, 8, 4, INK);
    px(3, 6, 6, 3, B);
    px(3, 8, 6, 1, Bd);
    px(5, 6, 2, 1, T); // collar light
    // Arms swing opposite the legs.
    const armUp = frame === 0 ? 0 : frame === 2 ? 2 : 1;
    px(1, 6 + armUp, 1, 3, INK);
    px(10, 8 - armUp, 1, 3, INK);
    px(1, 7 + armUp, 1, 1, Bd);
    px(10, 9 - armUp, 1, 1, Bd);
    // Hips.
    px(3, 10, 6, 1, INK);
    // Legs: contact frames stride, pass frames tuck.
    if (frame === 0) {
      px(2, 11, 2, 2, INK); // left forward
      px(2, 13, 2, 1, Bd);
      px(7, 11, 2, 1, INK); // right trailing
      px(8, 12, 2, 2, INK);
    } else if (frame === 2) {
      px(8, 11, 2, 2, INK);
      px(8, 13, 2, 1, Bd);
      px(3, 11, 2, 1, INK);
      px(2, 12, 2, 2, INK);
    } else {
      px(4, 11, 2, 3, INK);
      px(6, 11, 2, 2, INK);
      px(6, 12, 2, 1, Bd);
    }
  });
