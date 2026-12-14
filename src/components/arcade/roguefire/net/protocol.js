/**
 * What goes over the wire. Snapshots are plain objects with short keys;
 * inputs are packed arrays. The host is the authority: clients send
 * inputs and receive state, nothing else is trusted from them.
 */

import { packInput, unpackInput } from "../engine/input.js";

export const PROTO = 1;
export const SNAP_EVERY = 3; // ticks between snapshots (20 Hz)
export const INTERP_DELAY = 0.1; // seconds behind the newest snapshot that remote things are drawn

const PLAYER_KEYS = ["id", "x", "y", "vx", "vy", "hp", "hpMax", "armor", "armorMax", "facing", "aim", "anim", "animT", "cur", "reloadT", "reloadTotal", "grenades", "dead", "downed", "downT", "reviveT", "inv", "onGround", "crouch", "h", "kick", "charge", "kills", "score", "deathsMatch", "spawnProt", "dashCharges", "team", "respawnT", "lives", "burnT", "stunT", "name", "skin", "bot", "reviving", "slideT", "dashT", "fireCd", "swapT", "shotT", "meleeT", "hurtT", "flash", "coyote", "jumps", "airDashed"];

export function encodePlayer(p) {
  const o = {};
  for (const k of PLAYER_KEYS) o[k] = p[k];
  o.w = p.weapons.map((s) => [s.id, s.ammo, s.reserve === Infinity ? -1 : s.reserve, s.temp ? 1 : 0, s.under ? [s.under.id, s.under.ammo, s.under.reserve === Infinity ? -1 : s.under.reserve] : null]);
  o.gt = p.grenadeType;
  return o;
}

export function decodePlayer(p, o) {
  for (const k of PLAYER_KEYS) if (o[k] !== undefined) p[k] = o[k];
  if (o.w) {
    p.weapons = o.w.map((s) => ({ id: s[0], ammo: s[1], reserve: s[2] < 0 ? Infinity : s[2], temp: !!s[3], under: s[4] ? { id: s[4][0], ammo: s[4][1], reserve: s[4][2] < 0 ? Infinity : s[4][2], temp: false, under: null } : null }));
    if (p.cur >= p.weapons.length) p.cur = 0;
  }
  if (o.gt) p.grenadeType = o.gt;
}

const ENEMY_KEYS = ["id", "type", "x", "y", "vx", "vy", "hp", "hpMax", "facing", "anim", "state", "bstate", "flash", "dying", "deathT", "cloak", "aimAngle", "spawnT", "elite", "boss", "miniboss", "name", "phase", "empT", "burnT", "invulnT", "w", "h", "team", "laserT", "moving", "dead", "at", "atk", "wave"];

export function encodeEnemy(e) {
  const o = {};
  for (const k of ENEMY_KEYS) if (e[k] !== undefined && e[k] !== null && e[k] !== false && e[k] !== 0) o[k] = e[k];
  o.id = e.id;
  o.x = e.x;
  o.y = e.y;
  if (e.parts) o.parts = e.parts.map((p) => [p.hp, p.dead ? 1 : 0]);
  if (e.laserTo) o.laserTo = [e.laserTo.x, e.laserTo.y];
  return o;
}

export const encodeProjectile = (b) => [b.pi, Math.round(b.x * 10) / 10, Math.round(b.y * 10) / 10, Math.round(b.vx), Math.round(b.vy), b.kind, b.size, b.color, b.team, Math.round(b.age * 100) / 100, b.life, b.px, b.py, b.big ? 1 : 0];
export const encodeGrenade = (g) => [g.pi, g.x, g.y, g.spin, g.type, g.fuse, g.team];
export const encodePickup = (k) => [k.pi, k.kind, k.wid, k.x, k.y, k.value, k.life === Infinity ? -1 : k.life, k.t, k.placed ? 1 : 0];
export const encodeProp = (pr) => ({ id: pr.id, x: Math.round(pr.x * 10) / 10, y: Math.round(pr.y * 10) / 10, hp: pr.hp, dead: pr.dead ? 1 : 0, on: pr.on ? 1 : 0, used: pr.used ? 1 : 0, opened: pr.opened ? 1 : 0, active: pr.active ? 1 : 0, fall: pr.falling ? 1 : 0, stood: pr.stood, rolling: pr.rolling ? 1 : 0, t: pr.t, cap: pr.capture ? [pr.capture.team, pr.capture.progress, pr.capture.owner] : null, cd: pr.cd });

export function encodeGlobals(w) {
  return {
    score: w.score, scrap: w.scrap, combo: w.combo, comboT: w.comboT, kills: w.kills, lives: w.lives, phase: w.phase, cp: w.cpIndex, cps: w.checkpoints.length,
    exitOpen: w.exitOpen, bossId: w.boss?.id ?? null, bossDead: w.bossDead, flags: w.flags, teamScores: w.teamScores, matchTimer: w.matchTimer, matchPhase: w.matchPhase, countdownT: w.countdownT,
    countdown: w.countdown ?? null, darkness: w.darkness, gravityMul: w.gravityMul, lock: w.cam.lock, camX: w.cam.x, camY: w.cam.y, levelTime: w.levelTime, intel: w.intel, secretsFound: w.secretsFound,
    feed: w.feed, stats: w.stats, winner: w.winner ?? null, bars: w.bossBars.map((b) => b.id), tick: w.tick, time: w.time, noDeaths: w.noDeaths,
  };
}

/** The 20 Hz snapshot. Events since the last one ride along for sound and effects. */
export function encodeSnapshot(world, events, acks) {
  return {
    t: "snap",
    tick: world.tick,
    ack: acks,
    p: world.players.map(encodePlayer),
    e: world.enemies.map(encodeEnemy),
    b: world.projectiles.items.filter((b) => b.active).map(encodeProjectile),
    g: world.grenades.items.filter((g) => g.active).map(encodeGrenade),
    k: world.pickups.items.filter((k) => k.active).map(encodePickup),
    pr: world.props.map(encodeProp),
    z: world.zones.map((z) => ({ x: z.x, y: z.y, w: z.w, h: z.h, life: z.life, t: z.t, kind: z.kind, team: z.team })),
    m: encodeGlobals(world),
    ev: events.filter((ev) => ev.type !== "shake" || ev.amt > 0.3),
  };
}

export const encodeInputs = (pid, list) => ({ t: "in", pid, i: list.map(([seq, inp]) => [seq, ...packInput(inp)]) });
export const decodeInputs = (msg) => msg.i.map((a) => [a[0], unpackInput(a.slice(1))]);
