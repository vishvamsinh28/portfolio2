/**
 * The track builder. Chunk patterns live in chunk-library.js; this module
 * turns their rows into entities and runs the spawner that stitches them
 * together — speed-scaled row gaps, a breather forced after long hazard
 * streaks, mirroring for free variety, and never two laser puzzles back
 * to back. Pure module — the headless sim imports it straight into Node.
 */

import {
  BLOCK_H,
  COL_W,
  FIELD_W,
  LASER_CYCLE,
  LASER_H,
  SLIDER_H,
  SPIKE_H,
  rowGap,
} from "./constants.js";
import { LIBRARY, CALM } from "./chunk-library.js";
import { makeRng } from "./rng.js";

const colX = (c) => c * COL_W + COL_W / 2;

/* --- row → entities -------------------------------------------------- */

let nextId = 1;

/** Contiguous runs of `ch` in a row string, as [startCol, len] pairs. */
const runs = (row, ch) => {
  const found = [];
  let start = -1;
  for (let c = 0; c <= row.length; c += 1) {
    if (row[c] === ch) {
      if (start < 0) start = c;
    } else if (start >= 0) {
      found.push([start, c - start]);
      start = -1;
    }
  }
  return found;
};

const COIN_CHARS = { o: "coin", g: "gold", d: "diamond", "*": "star" };

function buildRow(row, p, tier, rng, out, speedNow) {
  for (const [c, len] of runs(row, "#")) {
    out.obstacles.push({
      id: nextId++,
      kind: "crate",
      p,
      x: colX(c) + ((len - 1) * COL_W) / 2,
      w: len * COL_W,
      h: BLOCK_H,
    });
  }
  for (const [c, len] of runs(row, "^")) {
    out.obstacles.push({
      id: nextId++,
      kind: "spike",
      p,
      x: colX(c) + ((len - 1) * COL_W) / 2,
      w: len * COL_W,
      h: SPIKE_H,
    });
  }
  for (const [c, len] of runs(row, "=")) {
    out.obstacles.push({
      id: nextId++,
      kind: "laser",
      p,
      x: colX(c) + ((len - 1) * COL_W) / 2,
      w: len * COL_W,
      h: LASER_H,
      off: rng.range(0, 2.2), // decouple stacked beams
    });
  }
  for (let c = 0; c < row.length; c += 1) {
    const ch = row[c];
    if (ch === "~") {
      const w = 54;
      // Cap the sweep so a wall-hugging lane always survives it.
      const amp = Math.min(
        2.1 * COL_W,
        colX(c) - w / 2 - 34,
        FIELD_W - colX(c) - w / 2 - 34,
      );
      // Sweep slower as the world speeds up — the row arrives sooner, so
      // the barrier moving as fast too would leave no dodgeable window.
      const calm = Math.max(0.6, Math.min(1, 1.3 - speedNow / 460));
      out.obstacles.push({
        id: nextId++,
        kind: "slider",
        p,
        x: colX(c),
        x0: colX(c),
        amp,
        om: (rng.range(1.5, 2.1) + tier * 0.18) * calm,
        ph: rng.range(0, Math.PI * 2),
        w,
        h: SLIDER_H,
      });
    } else if (COIN_CHARS[ch]) {
      out.coins.push({
        id: nextId++,
        kind: COIN_CHARS[ch],
        p,
        x: colX(c),
        taken: false,
      });
    } else if (ch === "?") {
      out.powerSlots.push({ p, x: colX(c) });
    }
  }
}

/* --- moving-hazard positions (shared with bots + renderer) ----------- */

export const sliderX = (ob, t) => ob.x0 + Math.sin(t * ob.om + ob.ph) * ob.amp;

const LASER_PERIOD = LASER_CYCLE.idle + LASER_CYCLE.warn + LASER_CYCLE.on;

/** Where a laser is in its dark → warn → firing loop at world-time t. */
export function laserPhase(ob, t) {
  const local = (t + ob.off * LASER_PERIOD) % LASER_PERIOD;
  if (local < LASER_CYCLE.idle) {
    return { state: "idle", frac: local / LASER_CYCLE.idle };
  }
  if (local < LASER_CYCLE.idle + LASER_CYCLE.warn) {
    return { state: "warn", frac: (local - LASER_CYCLE.idle) / LASER_CYCLE.warn };
  }
  return {
    state: "on",
    frac: (local - LASER_CYCLE.idle - LASER_CYCLE.warn) / LASER_CYCLE.on,
  };
}

/* --- the spawner ----------------------------------------------------- */

/** Difficulty tier by run time; danger mode never cools back down. The
 *  speed curve already ramps hard, so patterns unlock a beat later. */
const tierAt = (t, danger) => {
  if (danger) return 3;
  if (t < 16) return 0;
  if (t < 45) return 1;
  if (t < 85) return 2;
  return 3;
};

const mirrorRow = (row) => row.split("").reverse().join("");

export function createSpawner(seed) {
  const rng = makeRng(seed);
  let nextP = 0;
  let recent = []; // last few chunk names, to dodge repeats
  let hazardStreak = 0;
  let sincePower = 0; // track units since a power-up was offered
  let opening = ["warmup", "first-gate"]; // everyone's first steps are gentle

  const pickChunk = (t, danger) => {
    if (opening.length) {
      const name = opening.shift();
      return LIBRARY.find((c) => c.name === name);
    }
    const tier = tierAt(t, danger);
    if (hazardStreak >= 3 + (danger ? 1 : 0)) {
      hazardStreak = 0;
      return rng.pick(CALM);
    }
    const pool = LIBRARY.filter(
      (c) =>
        c.tier <= tier &&
        !recent.includes(c.name) &&
        // Old news reads as filler once the race heats up.
        (tier < 2 || c.tier >= tier - 2) &&
        // Back-to-back beam timing puzzles feel like a wall, not a track.
        !(c.laser && recent[0] && LIBRARY.find((l) => l.name === recent[0])?.laser),
    );
    const boosted = pool.map((c) => ({
      ...c,
      weight: c.weight * (danger && c.tier === 3 ? 1.7 : 1),
    }));
    return rng.weighted(boosted.length ? boosted : pool.length ? pool : CALM);
  };

  /** Populate the track out to `trackEnd` (in p units). */
  const fill = (world, trackEnd) => {
    while (nextP < trackEnd) {
      const chunk = pickChunk(world.runT, world.danger);
      recent = [chunk.name, recent[0]].filter(Boolean);
      hazardStreak = chunk.calm ? 0 : hazardStreak + 1;

      const mirrored = rng.chance(0.5);
      const gap = rowGap(world.speed);
      const out = {
        obstacles: world.obstacles,
        coins: world.coins,
        powerSlots: [],
      };
      const rows = chunk.rows;
      for (let i = 0; i < rows.length; i += 1) {
        // Bottom string row is nearest, so it gets the lowest p.
        const row = mirrored ? mirrorRow(rows[rows.length - 1 - i]) : rows[rows.length - 1 - i];
        buildRow(row, nextP + i * gap, chunk.tier, rng, out, world.speed);
      }
      const span = rows.length * gap;

      // Power-ups ride the track roughly every 2.6–3.4k units. Chunks
      // rarely author slots, so conjure one on a calm stretch when due.
      sincePower += span;
      if (sincePower > rng.range(2600, 3400)) {
        const slot = out.powerSlots[0] ?? {
          p: nextP + span - gap / 2,
          x: colX(rng.int(1, 6)),
        };
        world.powers.push({
          id: nextId++,
          kind: rng.weighted([
            { kind: "magnet", weight: 3 },
            { kind: "double", weight: 3 },
            { kind: "shield", weight: 2.6 },
            { kind: "ghost", weight: 1.6 },
          ]).kind,
          p: slot.p,
          x: slot.x,
          taken: false,
        });
        sincePower = 0;
      }

      // A beat of empty road between patterns keeps them legible.
      nextP += span + gap * rng.range(0.35, 0.7);
    }
  };

  return { fill };
}
