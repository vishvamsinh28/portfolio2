/**
 * The per-substep pieces of the simulation: steering physics, the
 * shoulder-bump exchange, damage, and pickups. engine.js owns the clock
 * and calls these at 120Hz. Pure module — everything arrives as
 * arguments, nothing here touches the DOM.
 */

import {
  ACCEL,
  BUMP_NEAR,
  BUMP_RESTITUTION,
  BUMP_STUN,
  COIN_VALUE,
  DANGER_COIN_MULT,
  FIELD_W,
  FORGIVE,
  FRICTION,
  HIT_INVULN,
  HIT_KNOCK,
  MAGNET_PULL,
  MAGNET_RANGE,
  MAX_VX,
  PLAYER_R,
  POWER_TIME,
  SURGE_HIT,
  SURGE_MIN,
  TURN_BOOST,
  comboMult,
} from "./constants.js";
import { laserPhase, sliderX } from "./chunks.js";

const STEP = 1 / 120;

/** A runner's true position along the track. */
export const trackPos = (world, pl) => world.dist + pl.off + pl.surge;

export const movePlayer = (pl, axis, dt) => {
  const control = pl.stun > 0 ? 0.3 : 1;
  if (axis !== 0) {
    const reversing = axis * pl.vx < 0;
    pl.vx += axis * ACCEL * (reversing ? TURN_BOOST : 1) * control * dt;
  } else {
    const drop = FRICTION * control * dt;
    pl.vx = Math.abs(pl.vx) <= drop ? 0 : pl.vx - Math.sign(pl.vx) * drop;
  }
  pl.vx = Math.max(-MAX_VX, Math.min(MAX_VX, pl.vx));
  pl.x += pl.vx * dt;
  if (pl.x < PLAYER_R) {
    pl.x = PLAYER_R;
    pl.vx = Math.abs(pl.vx) * 0.35;
  } else if (pl.x > FIELD_W - PLAYER_R) {
    pl.x = FIELD_W - PLAYER_R;
    pl.vx = -Math.abs(pl.vx) * 0.35;
  }
};

/** Shoulder-to-shoulder physics: no damage, all consequences. Contact
 *  needs both lateral overlap and actual proximity along the track —
 *  and trading paint costs both runners a little forward ground. */
export const bumpPlayers = (world, emit) => {
  const active = world.players.filter((p) => p.alive && p.ghostT <= 0);
  for (let i = 0; i < active.length; i += 1) {
    for (let j = i + 1; j < active.length; j += 1) {
      const a = active[i];
      const b = active[j];
      if (Math.abs(trackPos(world, a) - trackPos(world, b)) > BUMP_NEAR)
        continue;
      const gap = b.x - a.x;
      const overlap = PLAYER_R * 2 - Math.abs(gap);
      if (overlap <= 0) continue;
      const dir = gap === 0 ? (a.slot < b.slot ? -1 : 1) : Math.sign(gap);
      a.x -= (dir * overlap) / 2;
      b.x += (dir * overlap) / 2;
      const approach = (a.vx - b.vx) * dir;
      if (approach > 0) {
        const impulse = ((1 + BUMP_RESTITUTION) * approach) / 2;
        a.vx -= dir * impulse;
        b.vx += dir * impulse;
        const force = Math.min(approach / MAX_VX, 1);
        a.stun = Math.max(a.stun, BUMP_STUN * force);
        b.stun = Math.max(b.stun, BUMP_STUN * force);
        a.surge = Math.max(a.surge - 5 * force, SURGE_MIN);
        b.surge = Math.max(b.surge - 5 * force, SURGE_MIN);
        if (force > 0.12) {
          emit("bump", {
            x: (a.x + b.x) / 2,
            p: (trackPos(world, a) + trackPos(world, b)) / 2,
            force,
          });
        }
      } else {
        // Drifting overlap: just shrug apart.
        a.vx -= dir * 30 * STEP * 60;
        b.vx += dir * 30 * STEP * 60;
      }
    }
  }
};

export const hurt = (world, emit, pl, obX, kind) => {
  if (pl.inv > 0 || pl.ghostT > 0) return;
  if (pl.shield) {
    pl.shield = false;
    pl.inv = 0.9;
    pl.surge = Math.min(pl.surge, -14); // staggered, not floored
    emit("shieldBreak", { pid: pl.id, x: pl.x, p: trackPos(world, pl) });
    return;
  }
  pl.lives -= 1;
  pl.inv = HIT_INVULN;
  pl.stun = 0.25;
  pl.streak = 0;
  pl.mult = 1;
  pl.surge = SURGE_HIT; // hurled back down the screen; the climb restarts
  pl.vx = (pl.x <= obX ? -1 : 1) * HIT_KNOCK;
  emit("hit", { pid: pl.id, x: pl.x, p: trackPos(world, pl), lives: pl.lives, kind });
  if (pl.lives <= 0) {
    pl.alive = false;
    pl.distOut = world.dist;
    emit("eliminated", { pid: pl.id, x: pl.x, p: trackPos(world, pl) });
  }
};

export const collideHazards = (world, emit, pl) => {
  const pp = trackPos(world, pl);
  for (const ob of world.obstacles) {
    const dy = ob.p - pp;
    const reach = ob.h / 2 + PLAYER_R - FORGIVE;
    if (dy > reach || dy < -reach) continue;
    let ox = ob.x;
    if (ob.kind === "slider") ox = sliderX(ob, world.t);
    else if (ob.kind === "laser" && laserPhase(ob, world.t).state !== "on")
      continue;
    const half = ob.w / 2 + PLAYER_R - FORGIVE;
    if (pl.x > ox - half && pl.x < ox + half) {
      hurt(world, emit, pl, ox, ob.kind);
      if (!pl.alive) return;
    }
  }
};

export const collectables = (world, emit, pl, dt) => {
  const pp = trackPos(world, pl);
  const dangerMult = world.danger ? DANGER_COIN_MULT : 1;
  for (const coin of world.coins) {
    if (coin.taken) continue;
    if (pl.magnetT > 0) {
      const dx = pl.x - coin.x;
      const dy = pp - coin.p;
      const d2 = dx * dx + dy * dy;
      if (d2 < MAGNET_RANGE * MAGNET_RANGE && d2 > 1) {
        const d = Math.sqrt(d2);
        const pull = MAGNET_PULL * dt;
        coin.x += (dx / d) * pull;
        coin.p += (dy / d) * pull;
      }
    }
    const dx = coin.x - pl.x;
    const dy = coin.p - pp;
    if (dx * dx + dy * dy > 13 * 13) continue;
    coin.taken = true;
    pl.streak += 1;
    const mult = comboMult(pl.streak);
    const gained =
      COIN_VALUE[coin.kind] * mult * (pl.doubleT > 0 ? 2 : 1) * dangerMult;
    pl.score += gained;
    pl.coins += 1;
    emit("coin", {
      pid: pl.id,
      kind: coin.kind,
      x: coin.x,
      p: coin.p,
      points: gained,
      streak: pl.streak,
    });
    if (mult > pl.mult) {
      pl.mult = mult;
      pl.bestCombo = Math.max(pl.bestCombo, mult);
      emit("combo", { pid: pl.id, mult, x: pl.x, p: pp });
    }
  }
  for (const pow of world.powers) {
    if (pow.taken) continue;
    const dx = pow.x - pl.x;
    const dy = pow.p - pp;
    if (dx * dx + dy * dy > 15 * 15) continue;
    pow.taken = true;
    if (pow.kind === "shield") pl.shield = true;
    else if (pow.kind === "magnet") pl.magnetT = POWER_TIME.magnet;
    else if (pow.kind === "double") pl.doubleT = POWER_TIME.double;
    else if (pow.kind === "ghost") pl.ghostT = POWER_TIME.ghost;
    emit("power", { pid: pl.id, kind: pow.kind, x: pow.x, p: pow.p });
  }
};
