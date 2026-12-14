/**
 * Bot runners. They read the same world a player sees — spawned hazards,
 * visible coins, the sweep of a slider — never the spawner's future, and
 * they steer through the same physics everyone else gets. Skill is three
 * dials: how often they re-read the road (react), how sloppily they aim
 * (err), and how often they commit to a bad line (mistake). Everything
 * else falls out.
 *
 * Pure module — the headless sim drives these brains to tune the track.
 */

import {
  FIELD_W,
  MAX_VX,
  PLAYER_R,
  COIN_VALUE,
  BOT_DIFFS,
} from "./constants.js";
import { laserPhase, sliderX } from "./chunks.js";
import { makeRng } from "./rng.js";

const LANE_MIN = PLAYER_R + 2;
const LANE_MAX = FIELD_W - PLAYER_R - 2;

/** Group obstacles into rows the way a player reads them: by track p. */
function nearestRow(world, fromP, horizon) {
  let rowP = Infinity;
  const row = [];
  for (const ob of world.obstacles) {
    const dy = ob.p - fromP;
    if (dy < 6 || dy > horizon) continue;
    if (ob.p < rowP - 24) {
      rowP = ob.p;
      row.length = 0;
      row.push(ob);
    } else if (Math.abs(ob.p - rowP) <= 24) {
      row.push(ob);
      rowP = Math.min(rowP, ob.p);
    }
  }
  return row.length ? { p: rowP, obs: row } : null;
}

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/** Blocked x-intervals of a row across this bot's whole crossing window —
 *  a slider keeps sweeping while you squeeze past, so sample the span it
 *  covers rather than one instant of it. */
function blockedAt(row, world, me, careless) {
  const arrive =
    (row.p - (world.dist + me.off + me.surge)) / Math.max(world.speed, 1);
  const crossT = 34 / Math.max(world.speed, 1); // time the row overlaps you
  const spans = [];
  for (const ob of row.obs) {
    if (ob.kind === "laser") {
      if (careless) continue;
      let hot = false;
      for (const dt of [0, crossT]) {
        const ph = laserPhase(ob, world.t + arrive + dt);
        if (ph.state === "on" || (ph.state === "warn" && ph.frac > 0.55)) hot = true;
      }
      if (!hot) continue;
      spans.push([ob.x - ob.w / 2 - PLAYER_R, ob.x + ob.w / 2 + PLAYER_R]);
    } else if (ob.kind === "slider") {
      let lo = Infinity;
      let hi = -Infinity;
      for (const dt of [-0.06, crossT * 0.5, crossT + 0.06]) {
        const x = sliderX(ob, world.t + arrive + dt);
        lo = Math.min(lo, x);
        hi = Math.max(hi, x);
      }
      spans.push([lo - ob.w / 2 - PLAYER_R - 4, hi + ob.w / 2 + PLAYER_R + 4]);
    } else {
      spans.push([ob.x - ob.w / 2 - PLAYER_R - 2, ob.x + ob.w / 2 + PLAYER_R + 2]);
    }
  }
  spans.sort((a, b) => a[0] - b[0]);
  return spans;
}

/** The complement of the blocked spans: where a runner fits. */
function freeGaps(spans) {
  const gaps = [];
  let cursor = LANE_MIN;
  for (const [x0, x1] of spans) {
    if (x0 - cursor >= PLAYER_R * 2 + 4) gaps.push([cursor, x0]);
    cursor = Math.max(cursor, x1);
  }
  if (LANE_MAX - cursor >= PLAYER_R * 2 + 4) gaps.push([cursor, LANE_MAX]);
  return gaps;
}

/** How far a runner can realistically shift sideways in t seconds. */
const reachable = (t) => Math.max(t - 0.09, 0) * MAX_VX + 14;

export function createBotBrain(seed, diffKey) {
  const diff = BOT_DIFFS[diffKey];
  const rng = makeRng(seed);
  let decideAt = 0;
  let targetX = FIELD_W / 2;
  let aimErr = 0;
  let lockRowP = -1; // the row we've committed a line through

  const loot = (world, fromP, x0, x1, span) => {
    let sum = 0;
    for (const coin of world.coins) {
      if (coin.taken) continue;
      const dy = coin.p - fromP;
      if (dy < 0 || dy > span) continue;
      if (coin.x < x0 - 14 || coin.x > x1 + 14) continue;
      sum += COIN_VALUE[coin.kind];
    }
    for (const pow of world.powers) {
      if (pow.taken) continue;
      const dy = pow.p - fromP;
      if (dy < 0 || dy > span) continue;
      if (pow.x < x0 - 14 || pow.x > x1 + 14) continue;
      sum += 16;
    }
    return sum;
  };

  const think = (world, me) => {
    const myP = world.dist + me.off + me.surge;
    // Sharper runners read further down the road and dive sooner; the
    // whole skill ladder lives in these two windows.
    const horizon = world.speed * (1.05 - diff.react);
    const reflexWin = 0.36 - diff.react * 0.45;
    const row = nearestRow(world, myP, horizon);
    const careless = rng.next() < diff.mistake * 0.5;

    /* Reflex lane check: something arrives imminently and we're in its
       path — dive for the nearest opening and stay committed to it. */
    if (row && me.ghostT <= 0) {
      const dy = row.p - myP;
      if (dy < world.speed * reflexWin) {
        const spans = blockedAt(row, world, me, false);
        const inDanger = spans.some(([a, b]) => me.x > a && me.x < b);
        if (inDanger) {
          const gaps = freeGaps(spans);
          if (gaps.length) {
            let best = gaps[0];
            for (const g of gaps) {
              const c = (g[0] + g[1]) / 2;
              if (Math.abs(c - me.x) < Math.abs((best[0] + best[1]) / 2 - me.x))
                best = g;
            }
            targetX = clamp(
              (best[0] + best[1]) / 2,
              best[0] + PLAYER_R,
              best[1] - PLAYER_R,
            );
            lockRowP = row.p;
            return Math.abs(targetX - me.x) < 3 ? 0 : Math.sign(targetX - me.x);
          }
        }
      }
    }

    /* Deliberate re-plans happen on a human-ish cadence — but a line
       already committed through the oncoming row stays committed, or a
       twitchy brain flip-flops itself straight into a crate edge. */
    const committed =
      row &&
      row.p === lockRowP &&
      row.p - myP < world.speed * 0.6;
    if (!committed && world.t >= decideAt) {
      decideAt = world.t + diff.react * (0.7 + rng.next() * 0.7);
      aimErr = rng.range(-diff.err, diff.err);

      if (row && me.ghostT <= 0) {
        const tArr = (row.p - myP) / Math.max(world.speed, 1);
        const reach = reachable(tArr);
        const spans = blockedAt(row, world, me, careless);
        const gaps = freeGaps(spans);
        if (gaps.length) {
          let best = null;
          let bestScore = -Infinity;
          for (const [g0, g1] of gaps) {
            const center = (g0 + g1) / 2;
            const width = g1 - g0;
            const gain = loot(world, row.p, g0, g1, 300);
            // The nearest point of the gap we could settle in, not just
            // its center — a wide gap counts as close if its edge is.
            const entry = clamp(me.x, g0 + PLAYER_R + 2, g1 - PLAYER_R - 2);
            const move = Math.abs(entry - me.x);
            // Traffic discounts the pot (someone up the line eats the
            // coins first) and adds a little bump risk — it doesn't make
            // a rich gap worthless.
            let crowd = 0;
            for (const other of world.players) {
              if (other.id === me.id || !other.alive) continue;
              const ox = other.x + other.vx * 0.25;
              if (ox > g0 - 10 && ox < g1 + 10) crowd += 1;
            }
            let score =
              (gain / (1 + crowd * 0.6)) * diff.greed * 1.6 -
              Math.abs(center - me.x) * 0.014 -
              (width < 52 ? (1 - diff.riskTaste) * 3 : 0) -
              crowd * diff.crowd * 0.4 +
              rng.range(-1, 1);
            if (move > reach * 0.92) score -= 60; // fantasy lines kill you
            if (g0 <= LANE_MIN + 1 || g1 >= LANE_MAX - 1) score -= 0.4;
            if (score > bestScore) {
              bestScore = score;
              best = [g0, g1, center, width];
            }
          }
          if (rng.next() < diff.mistake && gaps.length > 1) {
            const [g0, g1] = rng.pick(gaps);
            best = [g0, g1, (g0 + g1) / 2, g1 - g0];
          }

          /* The racing line: don't sit in the middle of this gap — exit
             it on the side nearest the NEXT row's opening, so wide
             lateral shifts start early instead of after the fact. */
          let aim = best[2];
          const row2 = nearestRow(world, row.p + 30, horizon + 260);
          if (row2) {
            const gaps2 = freeGaps(blockedAt(row2, world, me, careless));
            if (gaps2.length) {
              let nextC = null;
              for (const [h0, h1] of gaps2) {
                const c = (h0 + h1) / 2;
                if (nextC == null || Math.abs(c - aim) < Math.abs(nextC - aim))
                  nextC = c;
              }
              const margin = PLAYER_R + 5;
              aim = clamp(nextC, best[0] + margin, best[1] - margin);
            }
          }
          const wiggle = Math.min((best[3] - PLAYER_R * 2) / 2, 40);
          targetX = clamp(
            aim + clamp(aimErr, -wiggle, wiggle),
            best[0] + PLAYER_R,
            best[1] - PLAYER_R,
          );
          if (tArr < 0.55) lockRowP = row.p; // this close, the plan is final
        }
      } else {
        /* Open road (or ghosting): chase the richest thing in sight. */
        let bestX = null;
        let bestScore = 2.2; // not worth crossing the road for pennies
        for (const coin of world.coins) {
          if (coin.taken) continue;
          const dy = coin.p - myP;
          if (dy < 10 || dy > horizon) continue;
          const score =
            COIN_VALUE[coin.kind] * diff.greed -
            Math.abs(coin.x - me.x) * 0.012;
          if (score > bestScore) {
            bestScore = score;
            bestX = coin.x;
          }
        }
        for (const pow of world.powers) {
          if (pow.taken) continue;
          const dy = pow.p - myP;
          if (dy < 10 || dy > horizon) continue;
          const score = 16 * diff.greed - Math.abs(pow.x - me.x) * 0.012;
          if (score > bestScore) {
            bestScore = score;
            bestX = pow.x;
          }
        }
        targetX =
          bestX ??
          FIELD_W / 2 + aimErr * 2 + Math.sin(world.t * 0.6 + (seed % 7)) * 30;
      }
    }

    /* Steer like a driver, not a thermostat: ask for a velocity that
       shrinks with distance, so arrivals brake instead of overshooting
       into the far edge of the gap. */
    const dx = targetX - me.x;
    if (Math.abs(dx) < 3 && Math.abs(me.vx) < 40) return 0;
    const wantVx = clamp(dx * 7, -MAX_VX, MAX_VX);
    return clamp((wantVx - me.vx) / 60, -1, 1);
  };

  return { think, debug: () => ({ targetX }) };
}
