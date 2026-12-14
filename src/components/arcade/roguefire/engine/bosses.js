/**
 * Bosses: an enemy with phases, destructible parts and a pattern of
 * telegraphed attacks. The framework runs the loop — idle, wind-up,
 * act, recover — and swaps attack lists as health drops; each boss
 * definition only describes its attacks and what its parts do.
 */

import { DT, TILE } from "../core/constants.js";
import { clamp, cx, cy } from "../core/math.js";
import { ENEMY_DEFS } from "./enemy-defs.js";
import { burst, chase, dxTo, face, halt, hover, lobAt, nearestPlayer, resetBurst, shootAt, walk } from "./enemy-ai.js";
import { explode, hurt } from "./damage.js";
import { meleeSweep } from "./projectiles.js";

const enter = (e, s) => {
  e.bstate = s;
  e.at = 0;
};

function bossThink(world, e) {
  const def = e.def;
  const t = nearestPlayer(world, cx(e), cy(e), Infinity, e.team);
  e.invulnT = Math.max(0, (e.invulnT ?? 0) - DT);
  if (t) e.target = t;
  const phases = def.phases;
  const next = phases[e.phase + 1];
  if (next && e.hp / e.hpMax <= next.at && e.bstate !== "phase" && e.bstate !== "enter") {
    e.phase += 1;
    e.invulnT = 1.4;
    resetBurst(e);
    enter(e, "phase");
    world.emit({ type: "bossPhase", eid: e.id, phase: e.phase, x: cx(e), y: cy(e), name: def.name });
    def.onPhase?.(world, e, e.phase, t);
    return;
  }
  const phase = phases[e.phase];
  e.at += DT;
  switch (e.bstate) {
    case "enter":
      if (def.enter ? def.enter(world, e, t) : e.at > 1) enter(e, "idle");
      break;
    case "phase":
      def.idle?.(world, e, t);
      if (e.at > 1.4) enter(e, "idle");
      break;
    case "idle": {
      def.idle?.(world, e, t);
      if (!t) break;
      if (e.at >= (phase.interval ?? 0.8)) {
        const list = phase.attacks;
        let pick = list[e.pi % list.length];
        if (phase.random) pick = world.rng.pick(list);
        e.pi += 1;
        const atk = def.attacks[pick];
        if (atk.when && !atk.when(world, e, t)) {
          e.at = phase.interval - 0.1;
          break;
        }
        e.atk = pick;
        enter(e, "wind");
        world.emit({ type: "telegraph", x: cx(e), y: cy(e), eid: e.id, kind: pick, boss: true });
      }
      break;
    }
    case "wind": {
      const atk = def.attacks[e.atk];
      atk.windTick?.(world, e, t);
      if (!atk.windTick) def.idle?.(world, e, t);
      if (e.at >= atk.wind) {
        enter(e, "act");
        e.ai = 0;
        e.hitDone = false;
        atk.start?.(world, e, t);
      }
      break;
    }
    case "act": {
      const atk = def.attacks[e.atk];
      const done = atk.run(world, e, t, e.at);
      if (done || e.at > (atk.maxT ?? 6)) {
        atk.end?.(world, e, t);
        resetBurst(e);
        enter(e, "recover");
      }
      break;
    }
    case "recover": {
      const atk = def.attacks[e.atk];
      def.idle?.(world, e, t);
      if (e.at >= (atk.recover ?? 0.6)) enter(e, "idle");
      break;
    }
    default:
      enter(e, "idle");
  }
}

function bossDying(world, e) {
  e.vx *= 0.9;
  if (((e.deathT * 60) | 0) % 9 === 0) {
    world.emit({ type: "explosion", x: e.x + world.rng.float(0, e.w), y: e.y + world.rng.float(0, e.h), r: 26, big: false, kind: "boom" });
    world.emit({ type: "shake", amt: 0.35 });
  }
}

/** Register a boss definition as an enemy type "boss:<id>". */
function register(id, def) {
  const full = {
    noStagger: true,
    mass: Infinity,
    deathT: 3,
    big: true,
    score: 5000,
    scrap: 120,
    sight: 9999,
    xray: true,
    noBurn: true,
    drops: { hp: 1, ammo: 1, armor: 1, scrap: [1, 60, 100] },
    ...def,
    think: bossThink,
    dyingTick: bossDying,
    onSpawn(world, e, o) {
      e.boss = true;
      e.name = def.name;
      e.title = def.title;
      e.parts = (def.parts ?? []).map((p) => ({ ...p, hpMax: p.hp, dead: false }));
      e.armoredWhileParts = !!def.armoredWhileParts;
      e.phase = 0;
      e.pi = 0;
      e.bstate = "enter";
      e.at = 0;
      e.invulnT = 0;
      e.alert = 1;
      e.awake = true;
      def.init?.(world, e, o);
    },
    onDeath(world, e, killer) {
      world.emit({ type: "bossDead", eid: e.id, name: def.name, x: cx(e), y: cy(e) });
      def.onDeath?.(world, e, killer);
      if (world.boss === e) world.bossDead = true;
    },
  };
  ENEMY_DEFS[`boss:${id}`] = full;
  return full;
}

export const BOSS_IDS = ["warden", "commander", "ironGeneral", "excavator", "machine", "general", "sunspear"];

export function spawnBoss(world, id, x, y, o = {}) {
  const e = world.spawnEnemy(`boss:${id}`, x, y, { ...o, awake: true, alert: true });
  world.boss = e;
  world.bossDead = false;
  world.emit({ type: "bossStart", eid: e.id, name: e.name, title: e.title, x: cx(e), y: cy(e), mini: !!o.mini });
  return e;
}

/** Part damage: bullets that hit a part damage it and the body at the part's multiplier. */
export function hitBossPart(world, e, part, b) {
  const d = b.dmg * (part.mult ?? 1);
  part.hp -= d;
  b.dmgSave = b.dmg;
  b.dmg = d;
  part.flash = 0.1;
  if (part.hp <= 0 && !part.dead) {
    part.dead = true;
    world.emit({ type: "partBreak", x: e.x + part.ox + part.w / 2, y: e.y + part.oy + part.h / 2, eid: e.id, part: part.name });
    world.emit({ type: "shake", amt: 0.6 });
    world.score += 400;
    e.def.onPartDeath?.(world, e, part);
  }
}

/* ---------------------------------------------------------------------- */
/* Chapter 1 — the Outpost Warden (level 1 finale) and the First Commander */
/* ---------------------------------------------------------------------- */

const gunAlive = (e, name) => e.parts.find((p) => p.name === name && !p.dead);

register("warden", {
  name: "OUTPOST WARDEN", title: "Automated gun emplacement", w: 72, h: 56, hp: 720, sprite: "warden", armoredWhileParts: true, noGravity: true, robot: true,
  parts: [
    { name: "gunL", ox: 4, oy: 22, w: 16, h: 14, hp: 150, mult: 1 },
    { name: "gunR", ox: 52, oy: 22, w: 16, h: 14, hp: 150, mult: 1 },
    { name: "core", ox: 28, oy: 12, w: 16, h: 16, hp: 320, mult: 2.2 },
  ],
  phases: [
    { at: 1, attacks: ["twin", "mortar", "sweep"], interval: 0.9 },
    { at: 0.55, attacks: ["twin", "rockets", "mortar", "sweep", "twin"], interval: 0.7 },
    { at: 0.22, attacks: ["barrage", "rockets", "sweep", "twin"], interval: 0.5 },
  ],
  init(world, e) {
    e.noGravity = true;
    e.facing = -1;
  },
  onPhase(world, e, n) {
    if (n === 1) {
      world.spawnEnemy("rifle", e.x - 40, e.y + e.h, { awake: true, alert: true, facing: -1 });
      world.spawnEnemy("shotgun", e.x - 70, e.y + e.h, { awake: true, alert: true, facing: -1 });
    }
    if (n === 2) world.spawnEnemy("heavy", e.x - 60, e.y + e.h, { awake: true, alert: true, facing: -1 });
  },
  attacks: {
    twin: {
      wind: 0.5, recover: 0.5,
      run(world, e, t, at) {
        if (!t) return true;
        if (burst(e, 6, 0.11, 9)) {
          for (const g of ["gunL", "gunR"]) {
            const part = gunAlive(e, g);
            if (!part) continue;
            shootAt(world, e, t, "bullet", { spread: 5, lead: 0.15, ox: 0, dx: part.ox + part.w / 2 - e.w / 2, oy: part.oy + 6, sfx: "eturret" });
          }
          if (!gunAlive(e, "gunL") && !gunAlive(e, "gunR")) shootAt(world, e, t, "heavy", { spread: 6, ox: 0, oy: 20, sfx: "eturret" });
        }
        return at > 0.8;
      },
    },
    mortar: {
      wind: 0.6, recover: 0.7,
      run(world, e, t, at) {
        if (!t) return true;
        if (e.ai < 3 && at >= e.ai * 0.32) {
          shootAt(world, e, null, "shell", { angle: -Math.PI / 2 + (cx(t) < cx(e) ? -0.42 : 0.42) + (e.ai - 1) * 0.1, ox: 0, oy: 6, speedMul: 1.35, sfx: "eshell" });
          e.ai += 1;
        }
        return at > 1;
      },
    },
    sweep: {
      wind: 0.7, recover: 0.6,
      run(world, e, t, at) {
        if (!t) return true;
        const n = 9;
        if (e.ai < n && at >= e.ai * 0.06) {
          const a = Math.PI + 0.35 + (e.ai / (n - 1)) * (Math.PI / 2 - 0.7) * (cx(t) < cx(e) ? 1 : -1) * 1;
          const base = cx(t) < cx(e) ? Math.PI : 0;
          const ang = base + (cx(t) < cx(e) ? -1 : 1) * (0.9 - (e.ai / (n - 1)) * 0.9);
          void a;
          shootAt(world, e, null, "pellet", { angle: ang, ox: 0, oy: 20, sfx: e.ai === 0 ? "eshotgun" : "none", range: 400 });
          e.ai += 1;
        }
        return at > 0.8;
      },
    },
    rockets: {
      wind: 0.6, recover: 0.8,
      run(world, e, t, at) {
        if (!t) return true;
        if (e.ai < 2 && at >= e.ai * 0.25) {
          shootAt(world, e, t, "rocket", { homing: 1.5, ox: 0, dx: e.ai ? 18 : -18, oy: 8, angle: -Math.PI / 2 + (e.ai ? 0.4 : -0.4), sfx: "erocket", range: 600 });
          e.ai += 1;
        }
        return at > 0.6;
      },
    },
    barrage: {
      wind: 0.8, recover: 0.9,
      run(world, e, t, at) {
        if (!t) return true;
        if (e.ai < 6 && at >= e.ai * 0.2) {
          shootAt(world, e, null, "shell", { angle: -Math.PI / 2 + world.rng.float(-0.75, -0.1) * (cx(t) < cx(e) ? 1 : -1), ox: 0, oy: 6, speedMul: 1.4, sfx: "eshell" });
          e.ai += 1;
        }
        return at > 1.4;
      },
    },
  },
});

register("commander", {
  name: "COL. IVO BRANDT", title: "Ironhoof command halftrack", w: 84, h: 42, hp: 1250, sprite: "halftrack", robot: true,
  parts: [
    { name: "turret", ox: 30, oy: -4, w: 24, h: 16, hp: 320, mult: 1 },
    { name: "engine", ox: 2, oy: 14, w: 18, h: 16, hp: 260, mult: 1.6 },
  ],
  phases: [
    { at: 1, attacks: ["turret", "charge", "troops", "turret"], interval: 0.8 },
    { at: 0.55, attacks: ["mortar", "charge", "flame", "turret", "troops"], interval: 0.6 },
    { at: 0.25, attacks: ["charge", "rain", "charge", "flame", "mortar"], interval: 0.45 },
  ],
  init(world, e) {
    e.kids = [];
    e.slow = 1;
  },
  idle(world, e, t) {
    // Keep a stand-off distance, edging back and forth.
    if (!t) return halt(e, 300);
    const d = dxTo(e, t);
    face(e, t);
    if (Math.abs(d) > 200) walk(e, Math.sign(d), 60 * e.slow, 300);
    else if (Math.abs(d) < 120) walk(e, -Math.sign(d), 50 * e.slow, 300);
    else halt(e, 300);
    e.rammed = false;
  },
  onPartDeath(world, e, part) {
    if (part.name === "engine") e.slow = 0.5;
  },
  onPhase(world, e, n) {
    if (n === 2) world.emit({ type: "dialogue", id: "l5-brandt-rage" });
  },
  attacks: {
    turret: {
      wind: 0.4, recover: 0.5,
      when: (w, e) => !!gunAlive(e, "turret"),
      run(world, e, t, at) {
        if (!t) return true;
        face(e, t);
        if (burst(e, 8, 0.09, 9)) shootAt(world, e, t, "heavy", { spread: 4, lead: 0.15, ox: 0, dx: 0, oy: 2, sfx: "eturret" });
        return at > 0.9;
      },
    },
    charge: {
      wind: 0.7, recover: 0.9,
      windTick(world, e, t) {
        halt(e, 400);
        if (t) face(e, t);
        if (((e.at * 60) | 0) % 6 === 0) world.emit({ type: "rev", x: cx(e), y: e.y + e.h });
      },
      start(world, e, t) {
        e.chargeDir = t ? Math.sign(dxTo(e, t)) || 1 : e.facing;
        e.facing = e.chargeDir;
      },
      run(world, e, t, at) {
        e.vx = e.chargeDir * 280 * (e.slow < 1 ? 0.75 : 1);
        for (const p of world.players) {
          if (p.dead || p.downed) continue;
          if (p.x < e.x + e.w && p.x + p.w > e.x && p.y < e.y + e.h && p.y + p.h > e.y + 4) {
            hurt(world, p, 34 * (world.enemyDmgMul ?? 1), { kind: "crush", x: cx(p), y: cy(p), dir: e.chargeDir, kb: 360, up: 220, src: e });
          }
        }
        if (e.wallHit) {
          world.emit({ type: "shake", amt: 0.8 });
          explode(world, cx(e) + e.chargeDir * e.w * 0.5, e.y + e.h - 6, 30, 10, { team: e.team, src: e, fx: "stomp", shake: false });
          return true;
        }
        return at > 1.3;
      },
      end(world, e) {
        e.vx = 0;
      },
    },
    troops: {
      wind: 0.5, recover: 0.4,
      when: (w, e) => (e.kids = e.kids.filter((k) => !k.dead && !k.dying)).length < 3,
      run(world, e, t, at) {
        if (e.ai < 2 && at >= e.ai * 0.3) {
          const k = world.spawnEnemy(e.phase >= 1 ? "shotgun" : "rifle", cx(e) - e.facing * (e.w / 2 + 10), e.y + e.h, { awake: true, alert: true, facing: e.facing, spawnT: 0.2 });
          e.kids.push(k);
          e.ai += 1;
          world.emit({ type: "deploy", x: cx(e), y: e.y + e.h });
        }
        return at > 0.7;
      },
    },
    mortar: {
      wind: 0.6, recover: 0.6,
      run(world, e, t, at) {
        if (!t) return true;
        if (e.ai < 4 && at >= e.ai * 0.25) {
          shootAt(world, e, t, "shell", { arc: true, ox: 0, oy: 0, speedMul: 1.1, sfx: "eshell" });
          e.ai += 1;
        }
        return at > 1.1;
      },
    },
    flame: {
      wind: 0.5, recover: 0.6,
      run(world, e, t, at) {
        if (!t) return true;
        face(e, t);
        halt(e, 400);
        if ((world.tick & 1) === 0) shootAt(world, e, t, "flame", { spread: 8, ox: e.w * 0.5, oy: 22, range: 150, speedMul: 1.3, sfx: world.tick % 6 === 0 ? "eflame" : "none" });
        return at > 1.2;
      },
    },
    rain: {
      wind: 0.6, recover: 0.8,
      run(world, e, t, at) {
        if (!t) return true;
        if (e.ai < 5 && at >= e.ai * 0.16) {
          lobAt(world, e, { x: cx(t) + world.rng.float(-60, 60) - 6, y: t.y, w: 12, h: 26, vx: 0, vy: 0 }, { fuse: 1.3, dmgMul: 0.7 });
          e.ai += 1;
        }
        return at > 1;
      },
    },
  },
});

export const bossHelpers = { register, gunAlive, chase, hover, meleeSweep, clamp, TILE };
export { register as registerBoss };

// The later chapters register themselves on import.
import "./boss-defs-2.js";
