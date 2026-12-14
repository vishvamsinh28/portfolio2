/**
 * Logical position → board position. The engine says "piece 2-1 is at
 * step 17"; this turns that into a centre point in cell units, stacks
 * pieces that share a cell with a small offset and a shrink so every
 * one stays visible, seats finished pieces in their wedge of the
 * centre, and parks base pieces in their slots. Pure, so the animator
 * and the React layer compute the exact same resting spots.
 */

import { BASES, HOME_STEP, cellAt, cellCentre } from "./board.js";

const STACKS = {
  1: [[0, 0]],
  2: [
    [-0.17, -0.12],
    [0.17, 0.12],
  ],
  3: [
    [-0.2, -0.14],
    [0.2, -0.14],
    [0, 0.19],
  ],
  4: [
    [-0.19, -0.19],
    [0.19, -0.19],
    [-0.19, 0.19],
    [0.19, 0.19],
  ],
};
const STACK_SCALE = [1, 1, 0.84, 0.76, 0.7];

function stackOffsets(count) {
  if (STACKS[count]) return STACKS[count];
  const out = [];
  for (let i = 0; i < count; i += 1) {
    const a = (i / count) * Math.PI * 2 - Math.PI / 2;
    out.push([Math.cos(a) * 0.27, Math.sin(a) * 0.27]);
  }
  return out;
}

/** Centre (in cell units) of a cell id. */
export const cellPoint = (cellId) => cellCentre(cellId);

/**
 * Resting spots for every piece: Map id → { x, y, scale, z } in cell units,
 * with (0,0) at the board face's top-left corner.
 */
export function layoutPieces(state) {
  const out = new Map();
  const groups = new Map(); // cell id → pieces
  for (const piece of state.pieces) {
    const seat = state.players[piece.player].seat;
    if (piece.step < 0) {
      const slot = BASES[seat].slots[piece.index % 4];
      out.set(piece.id, { x: slot.x, y: slot.y, scale: 1, z: 1 });
      continue;
    }
    const id = cellAt(seat, piece.step);
    if (!groups.has(id)) groups.set(id, []);
    groups.get(id).push(piece);
  }
  for (const [cellId, pieces] of groups) {
    const centre = cellCentre(cellId);
    const first = pieces[0];
    if (first.step === HOME_STEP) {
      // Finished pieces line up along their wedge of the centre square.
      const seat = state.players[first.player].seat;
      const horizontal = seat === 0 || seat === 2;
      pieces.forEach((piece, i) => {
        const along = (i - (pieces.length - 1) / 2) * 0.58;
        out.set(piece.id, {
          x: centre.x + (horizontal ? along : 0),
          y: centre.y + (horizontal ? 0 : along),
          scale: 0.6,
          z: 2,
        });
      });
      continue;
    }
    const offsets = stackOffsets(pieces.length);
    const scale = STACK_SCALE[Math.min(pieces.length, 4)] ?? 0.62;
    // Stable order so a stack never reshuffles when a third piece joins.
    const sorted = [...pieces].sort((a, b) => (a.id < b.id ? -1 : 1));
    sorted.forEach((piece, i) => {
      out.set(piece.id, {
        x: centre.x + offsets[i][0],
        y: centre.y + offsets[i][1],
        scale,
        z: 10 + Math.round(centre.y * 2) + i,
      });
    });
  }
  return out;
}
