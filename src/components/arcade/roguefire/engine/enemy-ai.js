/**
 * The verbs enemy brains are written in: find a player, face them, walk,
 * patrol, shoot, lob, hover. Every enemy definition composes these so
 * behaviour stays readable — and so bosses and large units speak the
 * same language.
 */

import { DT } from "../core/constants.js";
import { approach, clamp, cx, cy, damp, dirIndex, dist } from "../core/math.js";
import { ENEMY_SHOTS } from "../content/weapons.js";
import { floorBelow, ledgeAhead, lineClear } from "./tiles.js";
import { spawnShot } from "./projectiles.js";
import { throwGrenade } from "./grenades.js";

export function nearestPlayer(world, x, y, maxD = Infinity, team = 1) {
  let best = null;
  let bd = maxD;
  for (const p of world.players) {
    if (p.dead || p.downed || p.team === team) continue;
    const d = dist(x, y, cx(p), cy(p));
    if (d < bd) {
      bd = d;
      best = p;
    }
  }
  return best;
}

/** The player this enemy is after: in sight, or remembered for a moment. */
export function acquire(world, e) {
  const sight = e.def.sight ?? 260;
  const t = nearestPlayer(world, cx(e), cy(e), e.alert ? sight * 1.6 : sight, e.team);
  if (t && (e.alert || e.def.xray || lineClear(world.map, cx(e), cy(e) - 4, cx(t), cy(t)))) {
    if (!e.target) world.emit({ type: "detect", x: cx(e), y: e.y, eid: e.id });
    e.target = t;
    e.lostT = 0;
    e.alert = 1;
    return t;
  }
  if (e.target && !e.target.dead && !e.target.downed) {
    e.lostT += DT;
    if (e.lostT < 2.5) return e.target;
  }
  e.target = null;
  return null;
}

export const distTo = (e, t) => dist(cx(e), cy(e), cx(t), cy(t));
export const dxTo = (e, t) => cx(t) - cx(e);
export const face = (e, t) => {
  e.facing = cx(t) < cx(e) ? -1 : 1;
};

export function walk(e, dir, speed, acc = 1500) {
  e.vx = approach(e.vx, dir * speed, acc * DT);
  e.moving = Math.abs(e.vx) > 8;
}

export function halt(e, acc = 1800) {
  e.vx = approach(e.vx, 0, acc * DT);
  e.moving = false;
}

export function hop(e, v = 330) {
  if (e.onGround) {
    e.vy = -v;
    e.onGround = false;
  }
}

/** Walk back and forth, turning at walls and ledges. */
export function patrol(world, e, speed) {
  if (!e.pdir) e.pdir = e.facing || -1;
  if (e.wallHit || ledgeAhead(world.map, e, e.pdir)) e.pdir = -e.pdir;
  walk(e, e.pdir, speed);
  e.facing = e.pdir;
}

/** Approach a target on foot, hopping small gaps, stopping at cliffs. */
export function chase(world, e, t, speed, o = {}) {
  const dir = dxTo(e, t) < 0 ? -1 : 1;
  if (ledgeAhead(world.map, e, dir) && e.onGround) {
    if (o.jumpGaps) hop(e, 340);
    else {
      halt(e);
      return false;
    }
  }
  if (e.wallHit && e.onGround && o.jumpWalls !== false) hop(e, 320);
  walk(e, dir, speed);
  e.facing = dir;
  return true;
}

/** Fire one enemy shot at a target; returns the projectile. */
export function shootAt(world, e, t, key, o = {}) {
  const s = ENEMY_SHOTS[key] ?? ENEMY_SHOTS.bullet;
  const mx = cx(e) + e.facing * (o.ox ?? e.w * 0.25) + (o.dx ?? 0);
  const my = e.y + (o.oy ?? e.h * 0.4);
  let tx = t ? cx(t) : mx + e.facing * 100;
  let ty = t ? cy(t) : my;
  if (t && o.lead) {
    tx += t.vx * o.lead;
    ty += t.vy * o.lead * 0.5;
  }
  let a = o.angle != null ? o.angle : Math.atan2(ty - my, tx - mx);
  if (o.arc) {
    // Lob: aim higher so gravity brings it down on them.
    a = Math.atan2(ty - my - Math.abs(tx - mx) * 0.55, tx - mx);
  }
  a += ((o.spread ?? 0) * Math.PI) / 180 * world.rng.float(-1, 1);
  const sp = s.speed * (o.speedMul ?? 1);
  const b = spawnShot(world, {
    x: mx,
    y: my,
    vx: Math.cos(a) * sp,
    vy: Math.sin(a) * sp,
    team: e.team,
    dmg: s.dmg * (o.dmgMul ?? 1) * (world.enemyDmgMul ?? 1),
    kind: s.kind,
    size: s.size,
    color: s.color,
    area: s.area,
    areaDmg: (s.areaDmg ?? 0) * (world.enemyDmgMul ?? 1),
    accel: s.accel,
    gravity: s.gravity,
    burn: s.burn,
    homing: o.homing ?? 0,
    range: o.range ?? 560,
    src: e,
    knock: o.knock ?? 60,
    life: s.kind === "flame" ? 0.38 : undefined,
  });
  world.emit({ type: "shot", x: mx, y: my, aim: dirIndex(Math.cos(a), Math.sin(a)), team: e.team, sfx: o.sfx ?? key, enemy: true, dir: e.facing, eid: e.id });
  return b;
}

/** Toss a grenade so it lands about where the target stands. */
export function lobAt(world, e, t, o = {}) {
  const x = cx(e);
  const y = e.y + 6;
  const dx = cx(t) - x;
  const time = clamp(Math.abs(dx) / 160, 0.6, 1.4);
  const vx = dx / time;
  const vy = -(cy(t) - y) / time - 0.5 * 900 * time;
  return throwGrenade(world, { x, y, vx: vx * 0.98, vy: clamp(vy, -420, -80), team: e.team, type: o.type ?? "frag", fuse: o.fuse ?? time + 0.35, src: e, dmgMul: (o.dmgMul ?? 0.8) * (world.enemyDmgMul ?? 1) });
}

/** Fly toward a point with damping; caps speed. */
export function hover(e, tx, ty, o = {}) {
  const k = o.k ?? 3;
  const maxV = o.maxV ?? 150;
  const wantX = clamp((tx - cx(e)) * k, -maxV, maxV);
  const wantY = clamp((ty - cy(e)) * k, -maxV, maxV);
  e.vx = damp(e.vx, wantX, o.resp ?? 4, DT);
  e.vy = damp(e.vy, wantY, o.resp ?? 4, DT);
  e.facing = e.target ? (cx(e.target) < cx(e) ? -1 : 1) : e.vx < 0 ? -1 : 1;
}

/**
 * A burst controller. Call every tick with the pattern; it fires
 * `count` shots `gap` seconds apart then rests `rest`. Returns true on
 * the ticks a shot should fire.
 */
export function burst(e, count, gap, rest) {
  if (!e.b) e.b = { left: 0, t: 0, resting: false };
  const b = e.b;
  b.t -= DT;
  if (b.t > 0) return false;
  if (b.left <= 0) {
    if (b.resting) {
      b.resting = false;
      b.left = count;
    } else {
      b.left = count;
    }
  }
  b.left -= 1;
  if (b.left <= 0) {
    b.t = rest;
    b.resting = true;
  } else b.t = gap;
  return true;
}

export const resetBurst = (e) => {
  if (e.b) {
    e.b.left = 0;
    e.b.t = 0;
    e.b.resting = false;
  }
};

export const floorAt = (world, x, y) => floorBelow(world.map, x, y);

/** The eight-way index an enemy is pointing at the target (for sprites). */
export const aimAt = (e, t) => (t ? dirIndex(cx(t) - cx(e), cy(t) - cy(e)) : e.facing > 0 ? 0 : 4);
