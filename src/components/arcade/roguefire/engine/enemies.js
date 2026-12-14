/**
 * Enemies: spawning, the shared per-tick lifecycle (timers, stagger,
 * EMP, burning, physics, death) and the activation window. What each
 * type actually does lives in enemy-defs.js as a `think` function.
 */

import { DT, GRAVITY, MAX_FALL, TEAM, TILE } from "../core/constants.js";
import { approach, cx, cy } from "../core/math.js";
import { ENEMY_DEFS } from "./enemy-defs.js";
import { conveyorPush, hazardUnder, moveX, moveY } from "./tiles.js";
import { creditKill, explode, hurt } from "./damage.js";
import { spawnPickup } from "./pickups.js";
import { landOnPlatforms, applyRide } from "./props.js";

export { ENEMY_DEFS };

export function spawnEnemy(world, type, x, y, o = {}) {
  const def = ENEMY_DEFS[type];
  if (!def) throw new Error(`unknown enemy ${type}`);
  const hpMul = (o.hpMul ?? 1) * (world.enemyHpMul ?? 1) * (o.elite ? 2.4 : 1);
  const e = {
    id: world.nextId(),
    kind: "enemy",
    type,
    def,
    team: o.team ?? TEAM.ENEMY,
    x: x - def.w / 2,
    y: y - def.h,
    w: def.w,
    h: def.h,
    vx: 0,
    vy: 0,
    hp: Math.round(def.hp * hpMul),
    hpMax: Math.round(def.hp * hpMul),
    facing: o.facing ?? -1,
    state: "idle",
    t: 0,
    cd: def.cd0 ?? 0.6,
    flash: 0,
    staggerT: 0,
    staggerAt: def.staggerAt ?? 12,
    staggerLen: def.staggerLen ?? 0.2,
    noStagger: !!def.noStagger,
    mass: def.mass ?? 1,
    onGround: false,
    groundTile: 0,
    flying: !!def.flying,
    robot: !!def.robot,
    shield: !!def.shield,
    armorMul: def.armorMul ?? null,
    elite: !!o.elite,
    patrol: o.patrol ?? def.patrol ?? false,
    home: x,
    wave: o.wave ?? null,
    anim: "idle",
    animT: 0,
    alert: o.alert ? 1 : 0,
    burnT: 0,
    burnTick: 0,
    empT: 0,
    dropT: 0,
    target: null,
    lostT: 0,
    phase: 0,
    dying: false,
    dead: false,
    deathT: 0,
    spawnT: o.spawnT ?? 0,
    awake: !!o.wave || !!o.awake,
    wallHit: false,
    moving: false,
    pdir: o.facing ?? -1,
    aim: 0,
    ride: null,
    ceiling: !!o.ceiling,
    seed: (world.tick * 31 + world.enemies.length * 17) & 1023,
    boss: false,
    noBurn: !!def.noBurn,
    big: !!def.big,
    label: o.label ?? null,
    b: null,
    exploded: false,
    fromSpawner: !!o.spawner,
  };
  if (e.elite) {
    e.mass *= 1.5;
    e.staggerAt *= 2;
  }
  def.onSpawn?.(world, e, o);
  world.enemies.push(e);
  world.emit({ type: "enemySpawn", x: cx(e), y: cy(e), etype: type, eid: e.id, drop: !!o.drop });
  return e;
}

export function killEnemy(world, e, killer) {
  if (e.dying || e.dead) return;
  e.dying = true;
  e.state = "dying";
  e.deathT = e.def.deathT ?? 0.45;
  e.vx *= 0.3;
  creditKill(world, e, killer ?? e.lastHitBy);
  world.emit({ type: "enemyDie", x: cx(e), y: cy(e), etype: e.type, eid: e.id, big: !!e.def.big, w: e.w, h: e.h, elite: e.elite, robot: e.robot, dir: e.vx < 0 ? -1 : 1 });
  if (e.def.explode && !e.def.explodeAtEnd) {
    e.exploded = true;
    explode(world, cx(e), cy(e), e.def.explode.r, e.def.explode.dmg * (world.enemyDmgMul ?? 1), { team: e.team, big: e.def.explode.r >= 56, burn: e.def.explode.burn, burnPatch: e.def.explode.burn ? 2 : 0, src: e, fx: e.def.explode.fx });
  }
  dropLoot(world, e);
  e.def.onDeath?.(world, e, killer);
}

function dropLoot(world, e) {
  const rng = world.rng;
  const d = e.def.drops ?? {};
  const x = cx(e);
  const y = e.y + e.h;
  const toss = (k, v) => spawnPickup(world, k, x, y - 4, { vx: rng.float(-60, 60), vy: rng.float(-200, -110), value: v, life: 12 });
  const gen = world.dropMul ?? 1;
  if (rng.chance((d.hp ?? 0.08) * gen)) toss("hp");
  if (rng.chance((d.ammo ?? 0.1) * gen)) toss("ammo");
  if (rng.chance((d.gren ?? 0.05) * gen)) toss("gren");
  if (rng.chance((d.armor ?? 0.03) * gen)) toss("armor");
  if (e.elite) {
    toss("scrap", rng.int(12, 24));
    toss(rng.chance(0.5) ? "hp" : "ammo");
  }
  if (d.scrap && rng.chance(d.scrap[0])) toss("scrap", rng.int(d.scrap[1], d.scrap[2]));
  if (d.weapon && rng.chance(d.weapon[0])) toss(`weapon:${rng.pick(d.weapon[1])}`);
}

export function removeEnemy(world, e) {
  const i = world.enemies.indexOf(e);
  if (i >= 0) world.enemies.splice(i, 1);
  e.dead = true;
}

export function stepEnemies(world) {
  const cam = world.cam;
  const map = world.map;
  const enemies = world.enemies;
  for (let i = enemies.length - 1; i >= 0; i -= 1) {
    const e = enemies[i];
    const def = e.def;
    e.flash = Math.max(0, e.flash - DT);
    e.animT += DT;
    if (e.spawnT > 0) {
      e.spawnT -= DT;
      continue;
    }
    if (e.dying) {
      e.deathT -= DT;
      def.dyingTick?.(world, e);
      if (!e.flying && !e.noGravity) {
        e.vy = Math.min(e.vy + GRAVITY * DT, MAX_FALL);
        moveX(map, e, e.vx * DT);
        if (moveY(map, e, e.vy * DT) === "ground") e.vy = 0;
      } else if (e.flying) {
        e.vy = Math.min(e.vy + 400 * DT, 300);
        e.x += e.vx * DT;
        e.y += e.vy * DT;
        if (e.y + e.h >= map.h * TILE || moveY(map, e, 0) === "ground") e.deathT = Math.min(e.deathT, 0);
      }
      if (e.deathT <= 0) {
        if (def.explode && def.explodeAtEnd && !e.exploded) {
          e.exploded = true;
          explode(world, cx(e), cy(e), def.explode.r, def.explode.dmg * (world.enemyDmgMul ?? 1), { team: e.team, big: true, src: e });
        }
        removeEnemy(world, e);
      }
      continue;
    }
    if (e.hp <= 0) {
      killEnemy(world, e, e.lastHitBy);
      continue;
    }
    // Wake up when the view gets near (waves wake immediately, so does getting shot).
    if (!e.awake) {
      if (e.x + e.w > cam.x - 140 && e.x < cam.x + cam.w + 140 && e.y < cam.y + cam.h + 200 && e.y + e.h > cam.y - 200) e.awake = true;
      else continue;
    }
    // Burning and EMP tick.
    if (e.burnT > 0) {
      e.burnT -= DT;
      e.burnTick -= DT;
      if (e.burnTick <= 0) {
        e.burnTick = 0.45;
        hurt(world, e, 4 + (e.hpMax > 300 ? 6 : 0), { kind: "burn", x: cx(e), y: e.y, src: e.lastHitBy });
      }
    }
    if (e.empT > 0) e.empT -= DT;
    e.staggerT = Math.max(0, e.staggerT - DT);
    e.t += DT;
    e.cd -= DT;

    const stunned = e.empT > 0 || e.staggerT > 0;
    if (stunned) {
      e.vx = approach(e.vx, 0, 900 * DT);
      if (e.flying) e.vy = approach(e.vy, e.empT > 0 ? 120 : 0, 600 * DT);
      e.anim = e.empT > 0 ? "stun" : "hit";
    } else {
      def.think(world, e);
    }

    // Physics.
    const feetWas = e.y + e.h;
    e.wallHit = false;
    if (e.flying || e.noGravity) {
      if (moveX(map, e, e.vx * DT)) {
        e.vx = 0;
        e.wallHit = true;
      }
      if (moveY(map, e, e.vy * DT)) e.vy = 0;
    } else {
      e.vy = Math.min(e.vy + GRAVITY * (world.gravityMul ?? 1) * DT, MAX_FALL);
      const push = conveyorPush(e);
      if (moveX(map, e, (e.vx + push) * DT)) {
        e.vx = 0;
        e.wallHit = true;
      }
      const hit = moveY(map, e, e.vy * DT);
      if (hit === "ground") e.vy = 0;
      else if (hit === "ceiling") e.vy = 0;
      landOnPlatforms(world, e, feetWas);
      applyRide(world, e);
      if (e.onGround && !e.flying && (e.type !== "phantom") && hazardUnder(map, e)) {
        hurt(world, e, 20, { kind: "hazard", x: cx(e), y: e.y + e.h });
        e.vy = -200;
      }
    }
    if (e.y > map.h * TILE + 40) {
      // Fell into the pit: dies without loot.
      e.dying = true;
      e.deathT = 0;
      world.emit({ type: "enemyFell", eid: e.id });
      removeEnemy(world, e);
      continue;
    }
    for (const z of world.zones) {
      if (z.team === e.team) continue;
      if (e.x < z.x + z.w && e.x + e.w > z.x && e.y < z.y + z.h && e.y + e.h > z.y) {
        if (z.kind === "fire" && e.burnT <= 0) {
          e.burnT = 2;
          hurt(world, e, 6, { kind: "burn", x: cx(e), y: cy(e) });
        }
      }
    }
    // Wave reinforcements that get wedged out of sight are re-dropped by the trigger.
    if (e.wave) e.stuckT = Math.abs(e.x - (e.lastX ?? e.x)) < 0.5 && !e.flying ? (e.stuckT ?? 0) + DT : 0;
    e.lastX = e.x;
    if (!stunned && !e.dying) e.anim = def.animOf ? def.animOf(e) : e.moving ? "run" : e.state === "wind" || e.state === "aim" ? "aim" : e.state === "attack" ? "shoot" : "idle";
  }
}
