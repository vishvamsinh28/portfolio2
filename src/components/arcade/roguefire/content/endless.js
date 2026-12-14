/**
 * Endless Run: procedurally assembled sectors that get meaner. Each
 * sector is a level built from hand-designed segments picked for the
 * sector's theme, filled from an enemy budget that grows with the wave
 * number; elites appear from wave 4, a mini-boss every third sector, a
 * chapter boss every sixth. Between sectors you choose one of three
 * boons. Score, distance, kills and time carry across sectors.
 */

import { level, gap, trench, climb } from "./level-dsl.js";
import { THEME_IDS } from "./themes.js";
import { makeRng } from "../core/rng.js";
import { TILE } from "../core/constants.js";

const ROSTER = {
  jungle: ["rifle", "rifle", "shotgun", "grenadier", "sniper", "blade", "heavy"],
  industrial: ["rifle", "robot", "shield", "drone", "heavy", "turret", "flame", "rocketDrone"],
  underground: ["blade", "phantom", "robot", "shotgun", "flame", "drone", "heavy"],
  machine: ["teleporter", "drone", "rocketDrone", "robot", "phantom", "turret", "shield"],
  fortress: ["heavy", "shield", "flame", "grenadier", "sniper", "robot", "mech", "rifle"],
  orbital: ["teleporter", "phantom", "drone", "rocketDrone", "robot", "flame", "shield", "mech"],
};
const BIG = ["mech", "tank", "apc", "heli"];
const BOSSES = ["warden", "commander", "ironGeneral", "excavator", "machine", "general"];

export const BOONS = [
  { id: "dmg", name: "Hollow Points", desc: "+15% damage", apply: (p) => (p.mods.dmg *= 1.15) },
  { id: "hp", name: "Field Dressing", desc: "+30 max health, healed", apply: (p) => { p.hpMax += 30; p.mods.hpMax += 30; p.hp = p.hpMax; } },
  { id: "armor", name: "Scrap Plating", desc: "+25 armour", apply: (p) => { p.armorMax += 25; p.mods.armorMax += 25; p.armor = p.armorMax; } },
  { id: "reload", name: "Quick Hands", desc: "Reload 25% faster", apply: (p) => (p.mods.reload *= 0.75) },
  { id: "mag", name: "Extended Mags", desc: "+30% magazine", apply: (p) => (p.mods.mag *= 1.3) },
  { id: "crit", name: "Marksman", desc: "+10% critical chance", apply: (p) => (p.mods.crit += 0.1) },
  { id: "speed", name: "Stims", desc: "+10% speed", apply: (p) => (p.mods.speed *= 1.1) },
  { id: "dash", name: "Afterburner", desc: "Extra dash charge, dashes hurt", apply: (p) => { p.mods.dashCharges += 1; p.mods.dashDamage = true; } },
  { id: "gren", name: "Bandolier", desc: "+2 grenade capacity, refilled", apply: (p) => { p.mods.grenadeCap += 2; p.grenades = p.mods.grenadeCap; } },
  { id: "pierce", name: "Tungsten", desc: "Shots pierce one more enemy", apply: (p) => (p.mods.pierce = true) },
  { id: "magnet", name: "Magnet", desc: "Pickups fly to you", apply: (p) => (p.mods.magnet = true) },
  { id: "wind", name: "Second Wind", desc: "Survive one killing blow", apply: (p) => { p.secondWind = true; p.usedSecondWind = false; } },
  { id: "jets", name: "Jump Jets", desc: "Double jump", apply: (p) => (p.mods.doubleJump = true) },
  { id: "blast", name: "Blast Shield", desc: "Half damage from explosions", apply: (p) => (p.mods.explosiveResist = true) },
  { id: "scrap", name: "Scavenger", desc: "+50% scrap", apply: (p, w) => (w.scrapMul = (w.scrapMul ?? 1) * 1.5) },
];

/* --- segment library ---------------------------------------------------- */
/* Each segment lays tiles from x and returns the next x. ctx: { L, rng, wave, theme, y, enemy(type, x, o) } */

const SEGMENTS = [
  {
    id: "run", w: 30, any: true,
    build(ctx, x) {
      const { L, rng, y } = ctx;
      L.ground(x, x + 30, y);
      for (let i = 0; i < 2 + Math.min(3, ctx.wave); i += 1) ctx.enemy(rng.pick(ctx.roster), x + 6 + rng.int(0, 22), y);
      if (rng.chance(0.5)) L.prop(rng.pick(["barrel", "crate", "ammo", "fuel"]), x + rng.int(4, 26), y);
      if (rng.chance(0.4)) L.platform(x + rng.int(6, 20), y - rng.int(3, 4), 4);
      return x + 30;
    },
  },
  {
    id: "pit", w: 20, any: true,
    build(ctx, x) {
      const { L, rng, y } = ctx;
      L.ground(x, x + 7, y);
      const gw = 4 + Math.min(2, Math.floor(ctx.wave / 4));
      gap(L, x + 7, x + 7 + gw, y, { steps: gw > 4 ? [[x + 9, y - 2, 2]] : undefined });
      L.ground(x + 7 + gw, x + 20, y);
      ctx.enemy(rng.pick(ctx.roster), x + 14, y);
      return x + 20;
    },
  },
  {
    id: "stairs", w: 34, any: true,
    build(ctx, x) {
      const { L, rng, y } = ctx;
      L.ground(x, x + 6, y);
      const top = climb(L, x + 6, y, 3, { rise: 2, run: 5 });
      L.mesa(top.x, top.y, 8);
      ctx.enemy(rng.pick(ctx.roster), x + 12, y - 2);
      ctx.enemy(rng.pick(ctx.roster), top.x + 3, top.y, { patrol: false });
      L.pickup("scrap", top.x + 5, top.y, { value: 10 + ctx.wave * 2 });
      L.stairs(top.x + 8, top.y + 1, 3, 1);
      L.ground(top.x + 11, x + 34, y);
      return x + 34;
    },
  },
  {
    id: "trench", w: 32, themes: ["jungle", "fortress"],
    build(ctx, x) {
      const { L, rng, y } = ctx;
      L.ground(x, x + 32, y);
      trench(L, x + 4, x + 28, y, { every: 8, heavy: x + 16 });
      ctx.enemy("grenadier", x + 24, y, { patrol: false });
      if (rng.chance(0.5)) ctx.enemy("sniper", x + 20, y - 4, { patrol: false }) && L.platform(x + 18, y - 4, 5);
      return x + 32;
    },
  },
  {
    id: "tower", w: 28, themes: ["jungle", "fortress", "industrial"],
    build(ctx, x) {
      const { L, y } = ctx;
      L.ground(x, x + 28, y);
      L.block(x + 14, y - 6, 4, 6).platform(x + 10, y - 3, 3).platform(x + 8, y - 6, 3);
      ctx.enemy("sniper", x + 16, y - 6, { patrol: false });
      ctx.enemy(ctx.rng.pick(ctx.roster), x + 22, y);
      L.pickup("scrap", x + 9, y - 6, { value: 12 });
      return x + 28;
    },
  },
  {
    id: "conveyor", w: 30, themes: ["industrial", "fortress"],
    build(ctx, x) {
      const { L, rng, y } = ctx;
      L.ground(x, x + 30, y).conveyor(x + 6, x + 20, y, rng.sign());
      L.crusher(x + 10, y, 44, 2.4, 0).crusher(x + 16, y, 44, 2.4, 1.2);
      ctx.enemy(rng.pick(["robot", "heavy", "shield"]), x + 24, y, { patrol: false });
      return x + 30;
    },
  },
  {
    id: "lasers", w: 30, themes: ["machine", "orbital"],
    build(ctx, x) {
      const { L, rng, y } = ctx;
      L.ground(x, x + 30, y).laser(x + 8, y, 4, 1, 1).laser(x + 14, y, 4, 1, 1, 1).laser(x + 20, y, 4, 0.9, 1.2, 0.5);
      ctx.enemy(rng.pick(["teleporter", "drone", "turret"]), x + 26, y, { patrol: false });
      return x + 30;
    },
  },
  {
    id: "dark", w: 32, themes: ["underground"],
    build(ctx, x) {
      const { L, rng, y } = ctx;
      L.ground(x, x + 32, y).dark(x, 32, 0.6).prop("lamp", x + 6, y).prop("lamp", x + 24, y);
      ctx.enemy("phantom", x + 12, y);
      ctx.enemy(rng.pick(["blade", "robot"]), x + 20, y);
      L.hazard(x + 26, x + 28, y - 1, 1);
      return x + 32;
    },
  },
  {
    id: "lowg", w: 40, themes: ["orbital", "machine"],
    build(ctx, x) {
      const { L, y } = ctx;
      L.ground(x, x + 6, y).gravity(x + 6, 28, 0.45).hazard(x + 6, x + 34, y + 1, 3);
      L.platform(x + 10, y - 2, 3).platform(x + 18, y - 6, 3).platform(x + 26, y - 3, 3);
      ctx.enemy("drone", x + 14, y - 8);
      ctx.enemy("rocketDrone", x + 24, y - 10);
      L.ground(x + 34, x + 40, y);
      return x + 40;
    },
  },
  {
    id: "bridge", w: 24, themes: ["jungle", "underground"],
    build(ctx, x) {
      const { L, y } = ctx;
      L.ground(x, x + 6, y);
      L.hazard(x + 6, x + 18, y + 1, 3);
      for (let i = x + 6; i < x + 18; i += 1) L.prop("bridge", i, y + 0.5);
      L.ground(x + 18, x + 24, y);
      ctx.enemy(ctx.rng.pick(ctx.roster), x + 21, y, { patrol: false });
      return x + 24;
    },
  },
  {
    id: "fans", w: 30, themes: ["machine", "industrial"],
    build(ctx, x) {
      const { L, y } = ctx;
      L.ground(x, x + 30, y).prop("fan", x + 10, y).platform(x + 14, y - 5, 4).platform(x + 20, y - 8, 4);
      L.pickup("scrap", x + 22, y - 8, { value: 16 });
      ctx.enemy("drone", x + 12, y - 6);
      ctx.enemy(ctx.rng.pick(ctx.roster), x + 26, y);
      return x + 30;
    },
  },
];

function arena(ctx, x, wave, mini, boss) {
  const { L, rng, y } = ctx;
  L.ground(x, x + 40, y).checkpoint(x + 2, y);
  const lock = [x + 2, x + 34];
  if (boss) {
    L.boss(x + 6, boss, { lock, bx: x + 26, by: boss === "machine" ? y - 8 : y, delay: 1 });
  } else {
    const waves = [];
    const n = mini ? 1 : 2;
    for (let w = 0; w < n; w += 1) {
      const list = [];
      const count = 3 + Math.min(4, Math.floor(wave / 2)) + w;
      for (let i = 0; i < count; i += 1) {
        const type = rng.pick(ctx.roster);
        list.push({ type, x: x + 8 + rng.int(0, 24), y: type === "drone" || type === "rocketDrone" ? y - 8 : y, delay: i * 0.4, drop: rng.chance(0.3), elite: wave >= 4 && rng.chance(0.12 + wave * 0.01) });
      }
      if (mini && w === 0) list.push({ type: rng.pick(BIG.filter((b) => b !== "heli" || wave > 3)), x: x + 28, y, delay: 1, mini: true });
      waves.push(list);
    }
    L.wave(x + 6, { id: `arena${x}`, lock, waves, reward: [{ kind: "hp", x: x + 10, y: y - 1 }, { kind: "ammo", x: x + 13, y: y - 1 }] });
  }
  L.exit(x + 36, y);
  return x + 40;
}

/** Build one sector's level definition. */
export function buildSector({ n, seed, unlockedThemes }) {
  const rng = makeRng(seed ^ (n * 0x9e3779b9));
  const themes = unlockedThemes.length ? unlockedThemes : ["jungle"];
  const theme = themes[Math.floor(n / 2) % themes.length];
  const wave = n;
  const y = 16;
  const segs = 5 + Math.min(4, Math.floor(n / 2));
  let x = 0;
  const L = level({ id: 1000 + n, name: `Sector ${n}`, chapter: 0, theme, w: 60 + segs * 34 + 50, h: 20, startX: 3, subtitle: `Wave ${n}` });
  L.ground(0, 12, y);
  x = 12;
  const roster = ROSTER[theme] ?? ROSTER.jungle;
  const ctx = {
    L, rng, wave, theme, y, roster,
    enemy: (type, ex, ey, o = {}) => {
      L.enemy(type, ex, ey, { elite: wave >= 4 && rng.chance(0.08 + wave * 0.01), ...o });
      return true;
    },
  };
  const pool = SEGMENTS.filter((s) => s.any || s.themes?.includes(theme));
  let last = null;
  for (let i = 0; i < segs; i += 1) {
    let s = rng.pick(pool);
    if (s === last) s = rng.pick(pool);
    last = s;
    x = s.build(ctx, x);
  }
  L.ground(x, x + 4, y);
  x += 4;
  const boss = n % 6 === 0 ? BOSSES[(n / 6 - 1) % BOSSES.length] : null;
  x = arena(ctx, x, wave, n % 3 === 0 && !boss, boss);
  L.ground(x, L.build().w, y);
  const def = L.build();
  def.w = Math.max(def.w, x + 10);
  def.endless = { n, theme, boss, mini: n % 3 === 0 && !boss };
  return def;
}

/** Difficulty knobs for a wave number. */
export const scalingFor = (n) => ({
  enemyHpMul: 1 + n * 0.12,
  enemyDmgMul: 1 + n * 0.07,
  dropMul: Math.max(0.6, 1 - n * 0.03),
});

/** Three boons to pick from, none repeated within a run. */
export function rollBoons(rng, taken) {
  const pool = BOONS.filter((b) => !taken.includes(b.id));
  const out = [];
  while (out.length < 3 && pool.length) {
    const i = Math.floor(rng.next() * pool.length);
    out.push(pool.splice(i, 1)[0]);
  }
  return out;
}

export const RANDOM_EVENTS = [
  { id: "blackout", title: "BLACKOUT", sub: "the lights are out", apply: (w) => (w.darkness = 0.7), undo: (w) => (w.darkness = w.level?.dark ?? 0) },
  { id: "airstrike", title: "AIR STRIKE", sub: "keep moving", apply: (w) => (w.airstrikeT = 20) },
  { id: "supply", title: "SUPPLY DROP", sub: "grab it", apply: (w) => { const p = w.players[0]; if (p) for (const k of ["hpBig", "ammo", "gren", "armor"]) w.spawnPickup(k, p.x + 60 + Math.random() * 40, w.cam.y, { vx: 0, vy: 40, life: 30 }); } },
  { id: "ambush", title: "AMBUSH", sub: "behind you", apply: (w) => { const p = w.players[0]; if (p) for (let i = 0; i < 3; i += 1) w.spawnEnemy(["blade", "shotgun", "phantom"][i], p.x - 120 - i * 30, w.cam.y - 20, { awake: true, alert: true, drop: true, facing: 1 }); } },
  { id: "bounty", title: "BOUNTY", sub: "an elite is worth triple", apply: (w) => { const p = w.players[0]; if (p) { const e = w.spawnEnemy("heavy", p.x + 200, w.cam.y - 20, { awake: true, alert: true, drop: true, elite: true }); e.bounty = 3; } } },
  { id: "lowg", title: "GRAVITY FAILURE", sub: "mind your jumps", apply: (w) => (w.gravityMul = 0.5), undo: (w) => (w.gravityMul = w.level?.gravity ?? 1) },
];

/**
 * The run controller the hook drives: builds sectors, tracks totals,
 * fires random events, hands out boons.
 */
export function createEndlessRun({ seed, unlockedThemes, onSector, onBoons, onOver }) {
  const rng = makeRng(seed);
  const run = { n: 0, score: 0, kills: 0, dist: 0, time: 0, scrap: 0, taken: [], world: null, eventT: 25, activeEvent: null, eventLeft: 0, sectorDist: 0 };
  const stats = { wave: 0 };

  const nextSector = () => {
    run.n += 1;
    stats.wave = run.n;
    const def = buildSector({ n: run.n, seed, unlockedThemes });
    return { def, opts: scalingFor(run.n) };
  };

  return {
    run,
    nextSector,
    /** Called each simulation tick with the current world and its events. */
    step(world, events) {
      run.world = world;
      const p = world.players[0];
      if (p) run.dist = Math.max(run.dist, run.sectorDist + (p.x - world.startX) / 16);
      run.time += 1 / 60;
      run.eventT -= 1 / 60;
      if (run.activeEvent) {
        run.eventLeft -= 1 / 60;
        if (run.eventLeft <= 0) {
          run.activeEvent.undo?.(world);
          run.activeEvent = null;
        }
      }
      if (run.eventT <= 0 && run.n >= 2 && !world.cam.lock && world.phase === "play") {
        run.eventT = 30 + rng.float(0, 25);
        const ev = rng.pick(RANDOM_EVENTS);
        run.activeEvent = ev;
        run.eventLeft = 18;
        ev.apply(world);
        world.emit({ type: "event", title: ev.title, sub: ev.sub });
      }
      if (world.airstrikeT > 0) {
        world.airstrikeT -= 1 / 60;
        if (world.tick % 50 === 0) {
          const x = world.cam.x + world.rng.next() * world.cam.w;
          world.emit({ type: "telegraph", x, y: world.cam.y + 20, eid: 0, kind: "strike" });
          world.schedule(0.7, (w) => w.explode(x, (w.groundY ?? w.map.h * 16 - 64), 44, 26, { team: 1 }));
        }
      }
      for (const ev of events) {
        if (ev.type === "kill") {
          run.kills += 1;
          const e = world.enemies.find((x) => x.id === ev.eid);
          if (e?.bounty) world.score += ev.score * (e.bounty - 1);
        }
        if (ev.type === "levelClear") {
          run.score = world.score;
          run.scrap = world.scrap;
          run.sectorDist = run.dist;
          onSector?.(run);
        }
        if (ev.type === "gameOver") onOver?.(run);
      }
      run.score = world.score;
    },
    boonsFor() {
      return rollBoons(rng, run.taken);
    },
    takeBoon(boon, player, world) {
      run.taken.push(boon.id);
      boon.apply(player, world);
    },
    summary(world) {
      return { score: world?.score ?? run.score, wave: run.n, dist: run.dist, kills: run.kills, time: run.time, scrap: world?.scrap ?? run.scrap };
    },
  };
}
