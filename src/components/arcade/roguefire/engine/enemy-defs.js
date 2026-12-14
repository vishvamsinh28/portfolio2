/**
 * The roster. Each entry is stats plus a `think` written in the verbs
 * from enemy-ai.js. States are deliberately few — idle, patrol, alert,
 * attack, wind (telegraph), act, recover — so every enemy reads the
 * same way on screen: it notices you, it winds up, it commits.
 */

import { DT, TILE } from "../core/constants.js";
import { clamp, cx, cy } from "../core/math.js";
import {
  acquire, aimAt, burst, chase, distTo, dxTo, face, floorAt, halt, hop, hover, lobAt, nearestPlayer,
  patrol, resetBurst, shootAt, walk,
} from "./enemy-ai.js";
import { meleeSweep } from "./projectiles.js";
import { explode, hurt } from "./damage.js";
import { lineClear } from "./tiles.js";

const enter = (e, s) => {
  e.state = s;
  e.t = 0;
};

/** Shared soldier skeleton: notice → pause → fight, with patrols between. */
function soldier(cfg) {
  return {
    w: 12, h: 26, hp: 30, speed: 70, score: 100, scrap: 3, sight: 250, staggerAt: 12, deathT: 0.5, sprite: "soldier", patrol: true,
    drops: { hp: 0.08, ammo: 0.1, gren: 0.04, scrap: [0.35, 2, 6] },
    ...cfg,
    think(world, e) {
      const t = acquire(world, e);
      switch (e.state) {
        case "idle":
          halt(e);
          e.aim = null; // gun rides with facing until there's a target
          if (t) enter(e, "alert");
          else if (e.patrol && e.t > (e.pauseT ?? 0.4)) enter(e, "patrol");
          break;
        case "patrol":
          if (t) enter(e, "alert");
          else {
            e.aim = null;
            patrol(world, e, cfg.patrolSpeed ?? 38);
            if (e.t > 2.5 && world.rng.chance(0.006)) {
              e.pauseT = world.rng.float(0.8, 1.8);
              enter(e, "idle");
            }
          }
          break;
        case "alert":
          halt(e);
          if (t) {
            face(e, t);
            e.aim = aimAt(e, t);
          }
          if (e.t > (cfg.alertT ?? 0.3)) {
            enter(e, "attack");
            e.cd = cfg.firstCd ?? 0.25;
          }
          break;
        default:
          if (!t) {
            if (e.state !== "wind" && e.state !== "act") {
              resetBurst(e);
              enter(e, "idle");
              e.pauseT = 1;
            } else {
              const t2 = e.target ?? nearestPlayer(world, cx(e), cy(e), 9999, e.team);
              if (t2) cfg.fight(world, e, t2);
              else {
                resetBurst(e);
                enter(e, "idle");
              }
            }
            break;
          }
          e.aim = aimAt(e, t);
          cfg.fight(world, e, t);
      }
    },
  };
}

const canShoot = (world, e, t) => lineClear(world.map, cx(e), cy(e) - 4, cx(t), cy(t));

export const ENEMY_DEFS = {
  /* --- basic infantry ------------------------------------------------- */
  rifle: soldier({
    hp: 30, speed: 70, score: 100, variant: "rifle",
    fight(world, e, t) {
      const d = distTo(e, t);
      face(e, t);
      if (d < 64) chase(world, e, t, -55); // back off, still facing them
      else if (d > 230) chase(world, e, t, 70, { jumpGaps: true });
      else halt(e);
      if (canShoot(world, e, t) && burst(e, 3, 0.1, 1.2 + world.rng.float(0, 0.5))) {
        shootAt(world, e, t, "bullet", { spread: 3, lead: 0.12, oy: 9 });
        e.shootT = 0.1;
      }
    },
  }),
  shotgun: soldier({
    hp: 40, speed: 95, score: 130, variant: "shotgun", sight: 220,
    fight(world, e, t) {
      const d = distTo(e, t);
      if (e.state === "act") {
        // Kick back after the blast, then close in again.
        halt(e);
        if (e.t > 0.5) enter(e, "attack");
        return;
      }
      if (d > 84) chase(world, e, t, 95, { jumpGaps: true });
      else halt(e);
      face(e, t);
      if (d < 100 && e.cd <= 0 && canShoot(world, e, t)) {
        for (let i = 0; i < 5; i += 1) shootAt(world, e, t, "pellet", { spread: 14, oy: 9, sfx: i === 0 ? "eshotgun" : "none", range: 150 });
        e.cd = 1.6;
        e.vx -= e.facing * 90;
        enter(e, "act");
      }
    },
  }),
  heavy: soldier({
    w: 16, h: 28, hp: 140, speed: 34, score: 260, scrap: 6, staggerAt: 40, mass: 3, armorMul: 0.85, variant: "heavy", sight: 280, patrolSpeed: 22,
    drops: { hp: 0.15, ammo: 0.25, gren: 0.1, armor: 0.12, scrap: [0.6, 6, 12] },
    fight(world, e, t) {
      const d = distTo(e, t);
      face(e, t);
      if (d > 180) chase(world, e, t, 34);
      else halt(e);
      if (canShoot(world, e, t) && burst(e, 10, 0.085, 1.7)) {
        shootAt(world, e, t, "heavy", { spread: 5, lead: 0.1, oy: 10 });
        e.shootT = 0.08;
      }
    },
  }),
  sniper: soldier({
    hp: 26, speed: 0, score: 220, scrap: 5, variant: "sniper", sight: 460, patrol: false, xray: false,
    fight(world, e, t) {
      const d = distTo(e, t);
      face(e, t);
      halt(e);
      if (e.state === "attack") {
        if (e.cd <= 0 && canShoot(world, e, t)) {
          enter(e, "wind");
          e.laserT = 0;
          world.emit({ type: "telegraph", x: cx(e), y: e.y + 8, eid: e.id, kind: "laser" });
        }
      } else if (e.state === "wind") {
        e.laserT = e.t;
        e.laserTo = { x: cx(t), y: cy(t) };
        if (e.t >= (d < 90 ? 0.55 : 1.05)) {
          shootAt(world, e, t, "snipe", { lead: 0.2, oy: 9, sfx: "esniper", range: 720 });
          e.cd = 2.4;
          e.laserT = 0;
          enter(e, "attack");
        }
      }
    },
  }),
  grenadier: soldier({
    hp: 46, speed: 55, score: 180, scrap: 5, variant: "grenadier", sight: 260,
    fight(world, e, t) {
      const d = distTo(e, t);
      face(e, t);
      if (e.state === "wind") {
        halt(e);
        if (e.t >= 0.45) {
          lobAt(world, e, t, { dmgMul: 0.8 });
          e.cd = 2.6;
          enter(e, "attack");
        }
        return;
      }
      if (d < 100) chase(world, e, t, -60);
      else if (d > 230) chase(world, e, t, 55);
      else halt(e);
      if (e.cd <= 0 && d > 70 && d < 260) enter(e, "wind");
    },
  }),
  shield: soldier({
    w: 14, h: 26, hp: 90, speed: 42, score: 200, scrap: 5, shield: true, staggerAt: 30, mass: 2, variant: "shield", sight: 240, patrolSpeed: 28,
    fight(world, e, t) {
      const d = distTo(e, t);
      if (e.state === "wind") {
        halt(e);
        if (e.t >= 0.4) {
          enter(e, "bash");
          e.vx = e.facing * 260;
        }
        return;
      }
      if (e.state === "bash") {
        if (e.t > 0.05 && e.t < 0.2 && !e.hitDone) {
          const box = { x: e.facing > 0 ? e.x + e.w : e.x - 18, y: e.y, w: 18, h: e.h };
          if (meleeSweep(world, box, 22 * (world.enemyDmgMul ?? 1), { team: e.team, dir: e.facing, kb: 280, up: 80, src: e })) e.hitDone = true;
        }
        if (e.t > 0.45) {
          e.hitDone = false;
          e.cd = 1.1;
          enter(e, "attack");
        }
        return;
      }
      face(e, t);
      if (d > 34) chase(world, e, t, 42);
      else halt(e);
      if (d < 40 && e.cd <= 0) enter(e, "wind");
    },
  }),
  blade: soldier({
    w: 12, h: 26, hp: 40, speed: 175, score: 160, scrap: 4, variant: "blade", sight: 300, patrolSpeed: 50, staggerAt: 16,
    fight(world, e, t) {
      const d = distTo(e, t);
      if (e.state === "wind") {
        halt(e);
        if (e.t >= 0.22) enter(e, "act");
        return;
      }
      if (e.state === "act") {
        if (!e.hitDone) {
          const box = { x: e.facing > 0 ? e.x + e.w - 2 : e.x - 22, y: e.y - 4, w: 24, h: e.h + 6 };
          if (meleeSweep(world, box, 24 * (world.enemyDmgMul ?? 1), { team: e.team, dir: e.facing, kb: 230, up: 120, src: e })) e.hitDone = true;
          world.emit({ type: "slash", x: cx(e) + e.facing * 12, y: cy(e), dir: e.facing });
          e.hitDone = true;
        }
        if (e.t > 0.32) {
          e.hitDone = false;
          e.cd = 0.9;
          enter(e, "attack");
        }
        return;
      }
      face(e, t);
      if (d > 30) chase(world, e, t, 175, { jumpGaps: true });
      else halt(e);
      if (d < 34 && e.cd <= 0 && Math.abs(cy(t) - cy(e)) < 26) enter(e, "wind");
    },
  }),

  /* --- machines --------------------------------------------------------- */
  drone: {
    w: 14, h: 10, hp: 20, score: 120, scrap: 3, sight: 300, flying: true, robot: true, staggerAt: 8, deathT: 0.6, sprite: "drone",
    explode: { r: 24, dmg: 8 }, drops: { hp: 0.05, ammo: 0.08, scrap: [0.3, 2, 5] },
    think(world, e) {
      const t = acquire(world, e);
      if (!t) {
        hover(e, e.home, e.y + e.h / 2 + Math.sin(e.t * 2) * 6, { maxV: 60 });
        e.state = "idle";
        return;
      }
      e.state = "attack";
      if (!e.side || e.t > 2.2) {
        e.side = e.side ? -e.side : world.rng.sign();
        e.t = 0;
      }
      hover(e, cx(t) + e.side * 72, cy(t) - 58 + Math.sin(e.animT * 4) * 6, { maxV: 170, k: 3.5 });
      if (burst(e, 2, 0.14, 1.5) && canShoot(world, e, t)) shootAt(world, e, t, "bolt", { spread: 4, oy: e.h, ox: 0, sfx: "ebolt" });
    },
  },
  rocketDrone: {
    w: 18, h: 12, hp: 38, score: 200, scrap: 5, sight: 340, flying: true, robot: true, staggerAt: 14, deathT: 0.6, sprite: "rocketDrone",
    explode: { r: 30, dmg: 12 }, drops: { ammo: 0.15, scrap: [0.4, 3, 7] },
    think(world, e) {
      const t = acquire(world, e);
      if (!t) {
        hover(e, e.home, e.y + e.h / 2, { maxV: 50 });
        return;
      }
      if (!e.side || e.animT % 4 < DT) e.side = e.side ? -e.side : 1;
      hover(e, cx(t) + e.side * 150, cy(t) - 84 + Math.sin(e.animT * 3) * 8, { maxV: 120, k: 2.5 });
      if (e.state !== "wind" && e.cd <= 0) {
        enter(e, "wind");
        world.emit({ type: "telegraph", x: cx(e), y: cy(e), eid: e.id, kind: "rocket" });
      }
      if (e.state === "wind" && e.t >= 0.5) {
        shootAt(world, e, t, "rocket", { homing: 1.9, oy: e.h, sfx: "erocket", range: 600 });
        e.cd = 2.8;
        enter(e, "attack");
      }
    },
  },
  robot: {
    w: 18, h: 30, hp: 120, score: 300, scrap: 7, sight: 300, robot: true, staggerAt: 30, mass: 3, armorMul: 0.8, deathT: 0.7, sprite: "robot", patrol: true,
    explode: { r: 40, dmg: 22 }, explodeAtEnd: true, drops: { hp: 0.1, ammo: 0.2, scrap: [0.7, 5, 10] },
    think(world, e) {
      const t = acquire(world, e);
      if (!t) {
        if (e.patrol) patrol(world, e, 28);
        else halt(e);
        e.state = "idle";
        return;
      }
      e.state = "attack";
      face(e, t);
      const d = distTo(e, t);
      if (d > 200) chase(world, e, t, 55);
      else halt(e);
      if (canShoot(world, e, t) && burst(e, 4, 0.12, 1.8)) shootAt(world, e, t, "laser", { spread: 2, lead: 0.15, oy: 10 });
    },
  },
  turret: {
    w: 20, h: 14, hp: 70, score: 180, scrap: 5, sight: 290, robot: true, noStagger: true, mass: Infinity, armorMul: 0.7, deathT: 0.5, sprite: "turret", noGravity: true,
    explode: { r: 36, dmg: 18 }, drops: { ammo: 0.3, scrap: [0.5, 4, 8] },
    onSpawn(world, e, o) {
      e.noGravity = true;
      e.aimAngle = e.facing > 0 ? 0 : Math.PI;
      if (o.ceiling) e.y += 0;
    },
    think(world, e) {
      const t = acquire(world, e);
      e.vx = 0;
      e.vy = 0;
      if (!t) {
        e.state = "idle";
        e.aimAngle += Math.sin(e.animT) * 0.01;
        return;
      }
      e.state = "attack";
      const want = Math.atan2(cy(t) - cy(e), cx(t) - cx(e));
      let d = want - e.aimAngle;
      while (d > Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      e.aimAngle += clamp(d, -3 * DT, 3 * DT);
      e.facing = Math.cos(e.aimAngle) < 0 ? -1 : 1;
      if (Math.abs(d) < 0.25 && distTo(e, t) < 300 && canShoot(world, e, t) && burst(e, 4, 0.11, 1.4))
        shootAt(world, e, t, "bullet", { angle: e.aimAngle, spread: 2, ox: 0, oy: e.h / 2, sfx: "eturret" });
    },
  },
  phantom: {
    w: 12, h: 26, hp: 44, score: 280, scrap: 7, sight: 320, staggerAt: 14, deathT: 0.5, sprite: "soldier", variant: "phantom", patrol: false, xray: true,
    drops: { scrap: [0.8, 6, 12], hp: 0.1 },
    onSpawn(world, e) {
      e.cloak = 1;
    },
    think(world, e) {
      const t = acquire(world, e);
      e.cloak = clamp((e.cloak ?? 1) + (e.wantCloak === false ? -3 : 1.4) * DT, 0, 1);
      if (e.flash > 0) e.cloak = Math.min(e.cloak, 0.2);
      if (!t) {
        halt(e);
        e.wantCloak = true;
        e.state = "idle";
        return;
      }
      const d = distTo(e, t);
      if (e.state === "wind") {
        halt(e);
        e.wantCloak = false;
        if (e.t >= 0.3) enter(e, "act");
        return;
      }
      if (e.state === "act") {
        if (e.t < 0.06) e.vx = e.facing * 300;
        if (e.t > 0.04 && e.t < 0.2 && !e.hitDone) {
          const box = { x: e.facing > 0 ? e.x + e.w - 2 : e.x - 20, y: e.y - 2, w: 22, h: e.h + 4 };
          if (meleeSweep(world, box, 26 * (world.enemyDmgMul ?? 1), { team: e.team, dir: e.facing, kb: 260, up: 100, src: e })) e.hitDone = true;
          world.emit({ type: "slash", x: cx(e) + e.facing * 12, y: cy(e), dir: e.facing });
        }
        if (e.t > 0.3) {
          e.hitDone = false;
          enter(e, "flee");
        }
        return;
      }
      if (e.state === "flee") {
        chase(world, e, t, -120);
        if (e.t > 0.7) {
          e.wantCloak = true;
          e.cd = 0.8;
          enter(e, "attack");
        }
        return;
      }
      e.state = "attack";
      face(e, t);
      if (d > 38) chase(world, e, t, 78, { jumpGaps: true });
      else halt(e);
      if (d < 44 && e.cd <= 0) enter(e, "wind");
    },
  },
  mech: {
    w: 34, h: 40, hp: 300, score: 600, scrap: 14, sight: 320, robot: true, staggerAt: 60, mass: 5, armorMul: 0.75, deathT: 1.0, sprite: "mech", big: true,
    explode: { r: 62, dmg: 34 }, explodeAtEnd: true, drops: { hp: 0.3, ammo: 0.4, armor: 0.3, scrap: [1, 10, 20] },
    think(world, e) {
      const t = acquire(world, e);
      if (!t) {
        halt(e);
        e.state = "idle";
        return;
      }
      const d = distTo(e, t);
      face(e, t);
      if (e.state === "wind") {
        halt(e);
        if (e.t >= 0.5) {
          shootAt(world, e, t, "shell", { arc: true, oy: 8, ox: e.w * 0.3, sfx: "eshell" });
          e.cd = 2.4;
          enter(e, "attack");
        }
        return;
      }
      if (e.state === "stomp") {
        halt(e);
        if (e.t >= 0.35 && !e.hitDone) {
          e.hitDone = true;
          explode(world, cx(e), e.y + e.h - 4, 52, 24 * (world.enemyDmgMul ?? 1), { team: e.team, src: e, fx: "stomp", kb: 260 });
        }
        if (e.t > 0.8) {
          e.hitDone = false;
          e.cd2 = 3.2;
          enter(e, "attack");
        }
        return;
      }
      e.state = "attack";
      e.cd2 = (e.cd2 ?? 0) - DT;
      if (d > 220) chase(world, e, t, 38);
      else halt(e);
      if (d < 64 && e.cd2 <= 0 && t.onGround) enter(e, "stomp");
      else if (e.cd <= 0 && d > 60) enter(e, "wind");
    },
  },
  flame: soldier({
    w: 14, h: 26, hp: 75, speed: 60, score: 240, scrap: 6, variant: "flame", sight: 220, noBurn: true, staggerAt: 20,
    explode: { r: 50, dmg: 26, burn: 2 }, drops: { ammo: 0.2, scrap: [0.5, 4, 9] },
    fight(world, e, t) {
      const d = distTo(e, t);
      if (e.state === "wind") {
        halt(e);
        face(e, t);
        if (e.t >= 0.3) enter(e, "act");
        return;
      }
      if (e.state === "act") {
        halt(e);
        if ((world.tick & 1) === 0) shootAt(world, e, t, "flame", { spread: 7, oy: 10, range: 120, sfx: world.tick % 6 === 0 ? "eflame" : "none" });
        if (e.t > 1.1) {
          e.cd = 1.5;
          enter(e, "attack");
        }
        return;
      }
      face(e, t);
      if (d > 90) chase(world, e, t, 60, { jumpGaps: true });
      else halt(e);
      if (d < 96 && e.cd <= 0) enter(e, "wind");
    },
  }),
  teleporter: soldier({
    hp: 50, speed: 0, score: 260, scrap: 7, variant: "teleporter", sight: 320, patrol: false, xray: true,
    fight(world, e, t) {
      halt(e);
      face(e, t);
      if (e.state === "wind") {
        if (e.t >= 0.4) {
          const side = world.rng.sign();
          const nx = clamp(cx(t) + side * world.rng.float(60, 110), 16, world.map.w * TILE - 16);
          const fy = floorAt(world, nx, cy(t) - 40);
          world.emit({ type: "blink", x: cx(e), y: cy(e), out: true });
          if (fy != null) {
            e.x = nx - e.w / 2;
            e.y = fy - e.h;
          }
          world.emit({ type: "blink", x: cx(e), y: cy(e), out: false });
          e.cd = 2.6;
          e.shots = 3;
          enter(e, "act");
        }
        return;
      }
      if (e.state === "act") {
        if (e.shots > 0 && burst(e, 3, 0.13, 9)) {
          shootAt(world, e, t, "bolt", { spread: 3, oy: 9, sfx: "ebolt" });
          e.shots -= 1;
        }
        if (e.t > 0.7) {
          resetBurst(e);
          enter(e, "attack");
        }
        return;
      }
      if (e.cd <= 0) {
        enter(e, "wind");
        world.emit({ type: "telegraph", x: cx(e), y: cy(e), eid: e.id, kind: "blink" });
      }
    },
  }),

  /* --- large units ------------------------------------------------------- */
  tank: {
    w: 64, h: 30, hp: 600, score: 1200, scrap: 30, sight: 380, robot: true, noStagger: true, mass: Infinity, armorMul: 0.55, deathT: 1.5, sprite: "tank", big: true, noBurn: true,
    explode: { r: 84, dmg: 48 }, explodeAtEnd: true, drops: { hp: 0.6, ammo: 0.8, armor: 0.5, scrap: [1, 20, 40] },
    parts: [{ name: "hatch", ox: 24, oy: -4, w: 16, h: 8, hp: 200, mult: 2.2 }],
    onSpawn(world, e) {
      e.parts = this.parts.map((p) => ({ ...p, hpMax: p.hp, dead: false }));
    },
    think(world, e) {
      const t = acquire(world, e);
      e.crushT = (e.crushT ?? 0) - DT;
      if (!t) {
        halt(e, 400);
        e.state = "idle";
        return;
      }
      const d = Math.abs(dxTo(e, t));
      face(e, t);
      if (e.state === "wind") {
        halt(e, 400);
        if (e.t >= 0.6) {
          shootAt(world, e, t, "shell", { arc: true, oy: 4, ox: e.w * 0.4, sfx: "eshell" });
          e.cd = 3;
          enter(e, "attack");
        }
        return;
      }
      e.state = "attack";
      if (d > 230) walk(e, e.facing, 30, 200);
      else halt(e, 400);
      if (burst(e, 6, 0.1, 1.6) && lineClear(world.map, cx(e), e.y, cx(t), cy(t))) shootAt(world, e, t, "heavy", { spread: 4, oy: 12, ox: e.w * 0.3, sfx: "eturret" });
      if (e.cd <= 0 && d > 80) enter(e, "wind");
      // Treads.
      if (Math.abs(e.vx) > 5 && e.crushT <= 0) {
        for (const p of world.players) {
          if (p.dead || p.downed) continue;
          if (p.x < e.x + e.w && p.x + p.w > e.x && p.y + p.h > e.y + 6 && p.y < e.y + e.h) {
            hurt(world, p, 30 * (world.enemyDmgMul ?? 1), { kind: "crush", x: cx(p), y: cy(p), dir: e.facing, kb: 320, up: 200, src: e });
            e.crushT = 0.6;
          }
        }
      }
    },
  },
  apc: {
    w: 50, h: 26, hp: 340, score: 800, scrap: 20, sight: 360, robot: true, noStagger: true, mass: Infinity, armorMul: 0.7, deathT: 1.2, sprite: "apc", big: true, noBurn: true,
    explode: { r: 64, dmg: 32 }, explodeAtEnd: true, drops: { hp: 0.4, ammo: 0.6, scrap: [1, 12, 24] },
    onSpawn(world, e) {
      e.kids = [];
      e.deployT = 1.5;
    },
    think(world, e) {
      const t = acquire(world, e);
      e.kids = e.kids.filter((k) => !k.dead && !k.dying);
      if (!t) {
        halt(e, 400);
        e.state = "idle";
        return;
      }
      const d = Math.abs(dxTo(e, t));
      face(e, t);
      e.state = "attack";
      if (d > 200) walk(e, e.facing, 45, 250);
      else halt(e, 400);
      if (burst(e, 5, 0.1, 1.9) && lineClear(world.map, cx(e), e.y, cx(t), cy(t))) shootAt(world, e, t, "bullet", { spread: 5, oy: 6, ox: e.w * 0.2, sfx: "eturret" });
      e.deployT -= DT;
      if (e.deployT <= 0 && e.kids.length < 4) {
        e.deployT = 6;
        for (let i = 0; i < 2; i += 1) {
          const k = world.spawnEnemy(world.rng.chance(0.6) ? "rifle" : "shotgun", cx(e) - e.facing * (e.w / 2 + 8 + i * 12), e.y + e.h, { awake: true, alert: true, wave: e.wave, facing: e.facing, spawnT: 0.25 });
          e.kids.push(k);
        }
        world.emit({ type: "deploy", x: cx(e), y: e.y + e.h });
      }
    },
  },
  heli: {
    w: 72, h: 28, hp: 460, score: 1500, scrap: 34, sight: 460, flying: true, noStagger: true, mass: Infinity, armorMul: 0.8, deathT: 2.6, sprite: "heli", big: true, noBurn: true, xray: true,
    explode: { r: 96, dmg: 52 }, explodeAtEnd: true, drops: { hp: 0.7, ammo: 0.8, armor: 0.6, scrap: [1, 24, 44] },
    onSpawn(world, e) {
      e.side = 1;
      e.rocketT = 3;
      e.dropT = 5;
      e.kids = [];
    },
    think(world, e) {
      const t = acquire(world, e);
      e.kids = e.kids.filter((k) => !k.dead && !k.dying);
      if (!t) {
        hover(e, e.home, world.cam.y + 60, { maxV: 80 });
        e.state = "idle";
        return;
      }
      e.state = "attack";
      if (e.animT % 3.5 < DT) e.side = -e.side;
      const ty = Math.max(world.cam.y + 40, cy(t) - 124);
      hover(e, cx(t) + e.side * 46, ty + Math.sin(e.animT * 2.2) * 6, { maxV: 130, k: 2.2, resp: 2.5 });
      e.facing = cx(t) < cx(e) ? -1 : 1;
      if (burst(e, 8, 0.07, 2.4)) shootAt(world, e, t, "bullet", { spread: 6, lead: 0.1, oy: e.h, ox: 0, sfx: "eturret" });
      e.rocketT -= DT;
      if (e.rocketT <= 0) {
        e.rocketT = 5;
        shootAt(world, e, t, "rocket", { homing: 1.2, oy: e.h - 4, dx: -14, sfx: "erocket", range: 600 });
        shootAt(world, e, t, "rocket", { homing: 1.2, oy: e.h - 4, dx: 14, sfx: "none", range: 600 });
      }
      e.dropT -= DT;
      if (e.dropT <= 0 && e.kids.length < 3) {
        e.dropT = 9;
        const k = world.spawnEnemy("rifle", cx(e), e.y + e.h + 4, { awake: true, alert: true, wave: e.wave, drop: true, facing: e.facing });
        e.kids.push(k);
      }
    },
  },
  colossus: {
    w: 56, h: 72, hp: 1000, score: 2500, scrap: 60, sight: 420, robot: true, noStagger: true, mass: Infinity, armorMul: 0.7, deathT: 2.4, sprite: "colossus", big: true, noBurn: true, miniboss: true, name: "COLOSSUS WALKER",
    explode: { r: 120, dmg: 60 }, explodeAtEnd: true, drops: { hp: 1, ammo: 1, armor: 1, scrap: [1, 40, 70] },
    parts: [
      { name: "podL", ox: -2, oy: 10, w: 14, h: 14, hp: 160, mult: 1.2 },
      { name: "podR", ox: 44, oy: 10, w: 14, h: 14, hp: 160, mult: 1.2 },
      { name: "core", ox: 20, oy: 30, w: 16, h: 16, hp: 400, mult: 2.4 },
    ],
    onSpawn(world, e) {
      e.parts = this.parts.map((p) => ({ ...p, hpMax: p.hp, dead: false }));
      e.pi = 0;
    },
    think(world, e) {
      const t = acquire(world, e);
      if (!t) {
        halt(e, 300);
        e.state = "idle";
        return;
      }
      face(e, t);
      const d = Math.abs(dxTo(e, t));
      const podsAlive = e.parts.some((p) => p.name.startsWith("pod") && !p.dead);
      if (e.state === "wind") {
        halt(e, 300);
        if (e.t >= 0.75) {
          enter(e, "act");
          e.sweepI = 0;
        }
        return;
      }
      if (e.state === "act") {
        halt(e, 300);
        if (e.atk === "laser") {
          if (e.sweepI < 6 && e.t >= e.sweepI * 0.12) {
            const base = Math.atan2(cy(t) - (e.y + 36), cx(t) - cx(e));
            shootAt(world, e, t, "laser", { angle: base + (e.sweepI - 2.5) * 0.14, ox: e.w * 0.2, oy: 36, sfx: e.sweepI === 0 ? "elaser" : "none" });
            e.sweepI += 1;
          }
          if (e.t > 1) enter(e, "recover");
        } else if (e.atk === "stomp") {
          if (!e.hitDone && e.t > 0.1) {
            e.hitDone = true;
            explode(world, cx(e), e.y + e.h - 4, 60, 26 * (world.enemyDmgMul ?? 1), { team: e.team, src: e, fx: "stomp", kb: 300 });
            shootAt(world, e, null, "shell", { angle: e.facing > 0 ? 0 : Math.PI, oy: e.h - 8, ox: e.w * 0.45, speedMul: 0.6, sfx: "none" });
          }
          if (e.t > 0.6) {
            e.hitDone = false;
            enter(e, "recover");
          }
        } else if (e.atk === "rockets") {
          if (e.sweepI < 3 && e.t >= e.sweepI * 0.2) {
            shootAt(world, e, t, "rocket", { homing: 1.6, oy: 10, dx: e.sweepI % 2 ? 20 : -20, ox: 0, angle: -Math.PI / 2 + (e.sweepI - 1) * 0.5, sfx: e.sweepI === 0 ? "erocket" : "none", range: 640 });
            e.sweepI += 1;
          }
          if (e.t > 0.9) enter(e, "recover");
        }
        return;
      }
      if (e.state === "recover") {
        halt(e, 300);
        if (e.t > 0.5) enter(e, "attack");
        return;
      }
      e.state = "attack";
      if (d > 120) walk(e, e.facing, 22, 200);
      else halt(e, 300);
      if (e.cd <= 0) {
        const opts = ["laser", "stomp"];
        if (podsAlive) opts.push("rockets");
        if (d < 90) opts.push("stomp");
        e.atk = opts[e.pi++ % opts.length];
        e.cd = 1.6;
        enter(e, "wind");
        world.emit({ type: "telegraph", x: cx(e), y: e.y + 30, eid: e.id, kind: e.atk });
      }
    },
  },
};

/** Sprite hints and a few labels the UI and renderer read. */
export const ENEMY_LABELS = {
  rifle: "Rifleman", shotgun: "Breacher", heavy: "Heavy Gunner", sniper: "Marksman", grenadier: "Grenadier", shield: "Shield Trooper", blade: "Blade Runner",
  drone: "Hornet Drone", rocketDrone: "Wasp Drone", robot: "Sentinel", turret: "Auto-Turret", phantom: "Phantom", mech: "Ravager Mech", flame: "Pyro", teleporter: "Blink Trooper",
  tank: "Ironclad Tank", apc: "Bulwark APC", heli: "Kestrel Gunship", colossus: "Colossus Walker",
};
