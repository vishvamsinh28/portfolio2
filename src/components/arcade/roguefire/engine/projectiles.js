/**
 * Every shot in the game, pooled. A projectile is a point with a size
 * moved in substeps so fast rounds never skip a wall; `kind` selects
 * the behaviour on flight and impact (bullet, rocket, plasma, flame,
 * beam, orb, ricochet). Arc shots resolve instantly and never occupy a
 * slot. Teams decide who a shot can touch — props are fair game to all.
 */

import { DT, MAX_PROJECTILES, TEAM, TILE } from "../core/constants.js";
import { cx, cy, dist, overlaps } from "../core/math.js";
import { createPool } from "../core/pool.js";
import { damageTile, solidAt, tileAt } from "./tiles.js";
import { candidates, explode, hurt } from "./damage.js";

const T_BREAK = 4;
const T_GLASS = 11;

const fresh = () => ({
  x: 0, y: 0, px: 0, py: 0, vx: 0, vy: 0, team: 1, dmg: 0, pen: 0, area: 0, areaDmg: 0,
  range: 0, traveled: 0, kind: "bullet", src: null, crit: false, color: "#fff", size: 3,
  gravity: 0, accel: 0, bounces: 0, burn: 0, life: 0, age: 0, hits: [], emp: 0, knock: 0,
  homing: 0, targetId: null, seed: 0, big: false, orbT: 0, pid: null, wid: null,
});

const reset = (b) => {
  b.hits.length = 0;
  b.traveled = 0;
  b.age = 0;
  b.pen = 0;
  b.area = 0;
  b.areaDmg = 0;
  b.gravity = 0;
  b.accel = 0;
  b.bounces = 0;
  b.burn = 0;
  b.life = 0;
  b.emp = 0;
  b.knock = 0;
  b.homing = 0;
  b.targetId = null;
  b.crit = false;
  b.big = false;
  b.orbT = 0;
  b.src = null;
  b.pid = null;
  b.wid = null;
};

export const createProjectilePool = () => createPool(MAX_PROJECTILES, fresh, reset);

const scratch = [];

/** Fire a projectile. `o` mirrors the pool fields; missing ones default. */
export function spawnShot(world, o) {
  if (o.kind === "arc") return arcShot(world, o);
  const b = world.projectiles.take();
  b.x = b.px = o.x;
  b.y = b.py = o.y;
  b.vx = o.vx;
  b.vy = o.vy;
  b.team = o.team ?? TEAM.ENEMY;
  b.dmg = o.dmg ?? 8;
  b.pen = o.pen ?? 0;
  b.area = o.area ?? 0;
  b.areaDmg = o.areaDmg ?? 0;
  b.range = o.range ?? 400;
  b.kind = o.kind ?? "bullet";
  b.src = o.src ?? null;
  b.pid = o.src?.kind === "player" ? o.src.id : null;
  b.wid = o.wid ?? null;
  b.crit = !!o.crit;
  b.color = o.color ?? "#fff";
  b.size = o.size ?? 3;
  b.gravity = o.gravity ?? (b.kind === "flame" ? -40 : 0);
  b.accel = o.accel ?? 0;
  b.bounces = o.bounces ?? 0;
  b.burn = o.burn ? 3 : 0;
  b.life = o.life ?? (b.kind === "flame" ? 0.42 : b.kind === "orb" ? 1.4 : 4);
  b.emp = o.emp ?? 0;
  b.knock = o.knock ?? (b.kind === "bullet" ? 40 : 90);
  b.homing = o.homing ?? 0;
  b.targetId = o.targetId ?? null;
  b.seed = (world.tick * 7 + b.pi * 13) & 1023;
  b.big = !!o.big;
  // Anything already overlapping the spawn point is hit at once (point-blank).
  const r0 = b.size / 2;
  for (const t of candidates(world, b.team, scratch)) {
    if (t.kind === "prop" || t.hp <= 0) continue;
    if (b.x + r0 <= t.x || b.x - r0 >= t.x + t.w || b.y + r0 <= t.y || b.y - r0 >= t.y + t.h) continue;
    if (t.parts) {
      const part = bossPartHit(world, t, b);
      if (part) world.hitBossPart?.(t, part, b);
    }
    const done = hitEntity(world, b, t, b.x, b.y);
    if (b.dmgSave != null) {
      b.dmg = b.dmgSave;
      b.dmgSave = null;
    }
    if (done) return null;
    break;
  }
  return b;
}

function release(world, b) {
  world.projectiles.release(b);
}

function impactFx(world, b, solid) {
  world.emit({
    type: "impact",
    x: b.x,
    y: b.y,
    kind: b.kind,
    color: b.color,
    dir: b.vx > 0 ? 1 : -1,
    solid,
    big: b.big || b.size >= 5,
  });
}

function detonate(world, b) {
  explode(world, b.x, b.y, b.area, b.areaDmg, {
    team: b.team,
    src: b.src,
    big: b.area >= 48,
    emp: b.emp,
    burn: b.burn,
    fx: b.kind === "plasma" ? "plasma" : b.kind === "orb" ? "void" : "boom",
    shake: b.area >= 30,
  });
  release(world, b);
}

function hitEntity(world, b, t, nx, ny) {
  const dir = b.vx > 0 ? 1 : b.vx < 0 ? -1 : t.x + t.w / 2 < b.x ? -1 : 1;
  const kbMul = t.kind === "player" ? 0.6 : 1;
  const dealt = hurt(world, t, b.dmg, {
    x: nx,
    y: ny,
    dir,
    kb: b.knock * kbMul,
    up: b.kind === "beam" ? 60 : 0,
    kind: b.kind === "beam" ? "beam" : "bullet",
    src: b.src,
    team: b.team,
    crit: b.crit,
    burn: b.burn,
    emp: b.emp,
  });
  b.hits.push(t.id);
  if (b.area > 0 && (b.kind === "rocket" || b.kind === "orb" || b.kind === "plasma")) {
    if (b.kind === "plasma" && b.pen > 0) {
      // Plasma splashes lightly and keeps going.
      explode(world, b.x, b.y, b.area, b.areaDmg, { team: b.team, src: b.src, shake: false, fx: "plasma" });
      b.pen -= 1;
      return false;
    }
    detonate(world, b);
    return true;
  }
  if (b.pen > 0 && dealt >= 0) {
    b.pen -= 1;
    impactFx(world, b, false);
    return false;
  }
  impactFx(world, b, false);
  release(world, b);
  return true;
}

function hitSolid(world, b, tx, ty) {
  const t = tileAt(world.map, tx, ty);
  // Doors and gates stand on solid tiles: the shot hits the door itself.
  for (const pr of world.props) {
    if (!pr.def.blocks || pr.dead || !pr.destructible) continue;
    const px = tx * TILE + TILE / 2;
    const py = ty * TILE + TILE / 2;
    if (px < pr.x || px > pr.x + pr.w || py < pr.y || py > pr.y + pr.h) continue;
    if (b.hits.includes(pr.id)) break;
    pr.lastHitBy = b.src;
    hurt(world, pr, b.dmg, { x: b.x, y: b.y, dir: b.vx > 0 ? 1 : -1, kind: "bullet", src: b.src, team: b.team, crit: b.crit });
    b.hits.push(pr.id);
    if (b.kind === "rocket" || b.kind === "orb") {
      detonate(world, b);
      return true;
    }
    impactFx(world, b, false);
    release(world, b);
    return true;
  }
  if (t === T_BREAK || t === T_GLASS) {
    if (damageTile(world.map, tx, ty, Math.max(b.dmg, b.areaDmg || 0)))
      world.emit({ type: "tileBreak", x: tx * TILE + 8, y: ty * TILE + 8, glass: t === T_GLASS });
  }
  if (b.kind === "rocket" || b.kind === "orb") {
    detonate(world, b);
    return true;
  }
  if (b.kind === "ricochet" && b.bounces > 0) {
    b.bounces -= 1;
    b.dmg = Math.round(b.dmg * 1.5);
    // Reflect off whichever axis we crossed; step back to the previous point.
    const crossedX = Math.floor(b.px / TILE) !== tx;
    if (crossedX) b.vx = -b.vx;
    else b.vy = -b.vy;
    b.x = b.px;
    b.y = b.py;
    b.hits.length = 0;
    world.emit({ type: "ricochet", x: b.x, y: b.y, color: b.color });
    return false;
  }
  if (b.kind === "plasma" && b.area > 0) {
    explode(world, b.px, b.py, b.area, b.areaDmg, { team: b.team, src: b.src, shake: false, fx: "plasma" });
    release(world, b);
    return true;
  }
  if (b.kind !== "flame") impactFx(world, b, true);
  release(world, b);
  return true;
}

function bossPartHit(world, boss, b) {
  if (!boss.parts) return null;
  for (const part of boss.parts) {
    if (part.dead) continue;
    const box = { x: boss.x + part.ox, y: boss.y + part.oy, w: part.w, h: part.h };
    const r = b.size / 2;
    if (b.x + r > box.x && b.x - r < box.x + box.w && b.y + r > box.y && b.y - r < box.y + box.h) return part;
  }
  return null;
}

export function stepProjectiles(world) {
  const pool = world.projectiles;
  const map = world.map;
  for (let i = 0; i < pool.size; i += 1) {
    const b = pool.items[i];
    if (!b.active) continue;
    b.age += DT;
    if (b.age > b.life) {
      if ((b.kind === "orb" || b.kind === "rocket") && b.area > 0) detonate(world, b);
      else release(world, b);
      continue;
    }
    if (b.accel) {
      const sp = Math.hypot(b.vx, b.vy) || 1;
      const ns = sp + b.accel * DT;
      b.vx = (b.vx / sp) * ns;
      b.vy = (b.vy / sp) * ns;
    }
    if (b.gravity) b.vy += b.gravity * DT;
    if (b.kind === "flame") {
      b.vx *= 0.94;
      b.vy *= 0.94;
    }
    if (b.homing) {
      const tgt = homingTarget(world, b);
      if (tgt) {
        const sp = Math.hypot(b.vx, b.vy) || 1;
        const ang = Math.atan2(b.vy, b.vx);
        const want = Math.atan2(cy(tgt) - b.y, cx(tgt) - b.x);
        let d = want - ang;
        while (d > Math.PI) d -= Math.PI * 2;
        while (d < -Math.PI) d += Math.PI * 2;
        const turn = Math.max(-b.homing * DT, Math.min(b.homing * DT, d));
        b.vx = Math.cos(ang + turn) * sp;
        b.vy = Math.sin(ang + turn) * sp;
      }
    }
    if (b.kind === "orb") orbPull(world, b);

    const speed = Math.hypot(b.vx, b.vy);
    const steps = Math.max(1, Math.ceil((speed * DT) / 7));
    const sx = (b.vx * DT) / steps;
    const sy = (b.vy * DT) / steps;
    const targets = candidates(world, b.team, scratch);
    let done = false;
    for (let s = 0; s < steps && !done; s += 1) {
      b.px = b.x;
      b.py = b.y;
      b.x += sx;
      b.y += sy;
      b.traveled += Math.hypot(sx, sy);
      if (b.traveled > b.range) {
        if (b.kind === "rocket" || b.kind === "orb") detonate(world, b);
        else release(world, b);
        done = true;
        break;
      }
      const tx = Math.floor(b.x / TILE);
      const ty = Math.floor(b.y / TILE);
      if (b.y < -64 || b.y > map.h * TILE + 64) {
        release(world, b);
        done = true;
        break;
      }
      if (solidAt(map, tx, ty)) {
        done = hitSolid(world, b, tx, ty);
        continue;
      }
      const r = b.size / 2;
      for (const t of targets) {
        if (t.dead || t.hp <= 0) continue;
        if (b.hits.length && b.hits.includes(t.id)) continue;
        if (b.x + r <= t.x || b.x - r >= t.x + t.w || b.y + r <= t.y || b.y - r >= t.y + t.h) continue;
        if (t.parts) {
          const part = bossPartHit(world, t, b);
          if (part) {
            world.hitBossPart?.(t, part, b);
          } else if (t.armoredWhileParts && t.parts.some((p) => !p.dead)) {
            b.dmgSave = b.dmg;
            b.dmg = Math.max(1, Math.round(b.dmg * 0.3));
          }
        }
        done = hitEntity(world, b, t, b.x, b.y);
        if (b.dmgSave != null) {
          b.dmg = b.dmgSave;
          b.dmgSave = null;
        }
        if (done) break;
      }
    }
  }
}

function homingTarget(world, b) {
  let best = null;
  let bd = 260;
  for (const t of candidates(world, b.team, scratch)) {
    if (t.kind === "prop") continue;
    const d = dist(b.x, b.y, cx(t), cy(t));
    if (d < bd) {
      bd = d;
      best = t;
    }
  }
  return best;
}

function orbPull(world, b) {
  for (const t of candidates(world, b.team, scratch)) {
    if (t.kind === "prop" || t.boss || t.mass === Infinity) continue;
    const d = dist(b.x, b.y, cx(t), cy(t));
    if (d > 96 || d < 4) continue;
    const k = (1 - d / 96) * 900 * DT;
    t.vx += ((b.x - cx(t)) / d) * k;
    t.vy += ((b.y - cy(t)) / d) * k * 0.6;
    t.pulledT = 0.1;
  }
}

/** Chain lightning: instant hits that hop to nearby enemies. */
function arcShot(world, o) {
  const targets = candidates(world, o.team, scratch);
  const points = [{ x: o.x, y: o.y }];
  let fromX = o.x;
  let fromY = o.y;
  const hit = [];
  const dirx = o.vx;
  const diry = o.vy;
  let dmg = o.dmg;
  for (let hop = 0; hop <= (o.chain ?? 2); hop += 1) {
    let best = null;
    let bd = hop === 0 ? o.range : 110;
    for (const t of targets) {
      if (t.dead || hit.includes(t.id) || t.kind === "prop") continue;
      const tx = cx(t);
      const ty = cy(t);
      const d = dist(fromX, fromY, tx, ty);
      if (d > bd) continue;
      if (hop === 0) {
        // Only ahead of the muzzle, in a wide cone.
        const dot = ((tx - fromX) * dirx + (ty - fromY) * diry) / (d || 1);
        if (dot < 0.35) continue;
      }
      bd = d;
      best = t;
    }
    if (!best) break;
    hit.push(best.id);
    hurt(world, best, dmg, { x: cx(best), y: cy(best), dir: cx(best) > fromX ? 1 : -1, kb: 30, kind: "beam", src: o.src, team: o.team, crit: o.crit, emp: 0.4 });
    points.push({ x: cx(best), y: cy(best) });
    fromX = cx(best);
    fromY = cy(best);
    dmg = Math.round(dmg * 0.8);
  }
  if (points.length === 1) points.push({ x: o.x + dirx * 60, y: o.y + diry * 60 });
  world.emit({ type: "arc", points, color: o.color });
  return null;
}

/** Sweep a melee box; returns how many things it hit. */
export function meleeSweep(world, box, dmg, o) {
  let n = 0;
  for (const t of candidates(world, o.team, scratch)) {
    if (!overlaps(box, t)) continue;
    const dealt = hurt(world, t, dmg, { x: cx(t), y: cy(t), dir: o.dir, kb: o.kb ?? 220, up: o.up ?? 90, kind: "melee", src: o.src, team: o.team });
    if (dealt > 0) n += 1;
  }
  return n;
}
