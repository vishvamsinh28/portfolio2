/**
 * A run's resumable state: what a fresh world for the same level needs
 * to know to put the players back at their last checkpoint with the
 * world as they left it — enemies already dead, doors already down,
 * objectives already done, tiles already broken. Everything else is
 * rebuilt from the level definition and the seed, so the snapshot stays
 * a few kilobytes.
 */

import { removeEnemy } from "./enemies.js";
import { respawnPlayer } from "./player.js";
import { killPropQuiet } from "./props.js";

export const SNAPSHOT_VERSION = 1;

export function captureWorld(world) {
  const cp = world.checkpoints[world.cpIndex] ?? world.checkpoints[0];
  const tiles = [];
  if (world.mapOriginal) {
    const d = world.map.data;
    const o = world.mapOriginal;
    for (let i = 0; i < d.length; i += 1)
      if (d[i] !== o[i]) tiles.push([i, d[i]]);
  }
  const taken = [];
  if (world.buildPickups != null) {
    for (let i = 0; i < world.buildPickups; i += 1)
      if (!world.pickups.items[i].active) taken.push(i);
  }
  return {
    v: SNAPSHOT_VERSION,
    seed: world.seed,
    cp: { x: cp.x, y: cp.y, authored: world.cpAuthored ?? 0, auto: !!cp.auto },
    lives: world.lives,
    score: world.score,
    scrap: world.scrap,
    kills: world.kills,
    intel: world.intel,
    secretsFound: world.secretsFound,
    levelTime: world.levelTime,
    noDeaths: world.noDeaths,
    bossDead: !!world.bossDead,
    exitOpen: !!world.exitOpen,
    scrapMul: world.scrapMul ?? 1,
    flags: { ...world.flags },
    objectives: world.objectives.map((o) => ({
      id: o.id,
      count: o.count,
      done: !!o.done,
      credited: !!o.credited,
    })),
    triggersDone: world.triggers.filter((t) => t.done).map((t) => t.id),
    enemiesAlive: world.enemies
      .filter(
        (e) => !e.dead && !e.dying && e.id <= (world.buildMaxId ?? Infinity),
      )
      .map((e) => e.id),
    propsDead: world.props.filter((pr) => pr.dead).map((pr) => pr.id),
    pickupsTaken: taken,
    tiles,
    players: world.players.map((p) => ({
      hpMax: p.hpMax,
      armorMax: p.armorMax,
      mods: { ...p.mods },
      weapons: p.weapons.map((s) => ({ ...s })),
      cur: p.cur,
      grenades: p.grenades,
      grenadeType: p.grenadeType,
      secondWind: !!p.secondWind,
      kills: p.kills ?? 0,
      deaths: p.deaths ?? 0,
      score: p.score ?? 0,
    })),
  };
}

/** Apply a snapshot to a freshly built world for the same level and seed. */
export function applyWorld(world, s) {
  if (!s || s.v !== SNAPSHOT_VERSION) return false;
  world.lives = s.lives > 0 ? s.lives : world.livesMax;
  world.score = s.score;
  world.scrap = s.scrap;
  world.kills = s.kills;
  world.intel = s.intel;
  world.secretsFound = s.secretsFound;
  world.levelTime = s.levelTime;
  world.noDeaths = s.noDeaths;
  world.bossDead = s.bossDead;
  world.exitOpen = s.exitOpen;
  world.scrapMul = s.scrapMul ?? world.scrapMul;
  Object.assign(world.flags, s.flags ?? {});
  for (const o of world.objectives) {
    const so = s.objectives.find((x) => x.id === o.id);
    if (so)
      Object.assign(o, {
        count: so.count,
        done: so.done,
        credited: so.credited,
      });
  }
  const done = new Set(s.triggersDone);
  for (const tr of world.triggers) {
    if (done.has(tr.id)) {
      tr.done = true;
      tr.fired = true;
    }
  }
  const alive = new Set(s.enemiesAlive);
  for (const e of [...world.enemies])
    if (e.id <= (world.buildMaxId ?? Infinity) && !alive.has(e.id))
      removeEnemy(world, e);
  const dead = new Set(s.propsDead);
  for (const pr of world.props) if (dead.has(pr.id)) killPropQuiet(world, pr);
  for (const i of s.pickupsTaken) {
    const pk = world.pickups.items[i];
    if (pk?.active) world.pickups.release(pk);
  }
  for (const [i, v] of s.tiles) {
    world.map.data[i] = v;
    world.map.breakHp?.delete(i);
    world.map.glassHp?.delete(i);
  }
  world.cpAuthored = s.cp.authored;
  world.checkpoints.push({
    x: s.cp.x,
    y: s.cp.y,
    index: s.cp.authored,
    auto: s.cp.auto,
    resumed: true,
  });
  world.cpIndex = world.checkpoints.length - 1;
  world.autoCpX = s.cp.x;
  world.players.forEach((p, i) => {
    const sp = s.players[i] ?? s.players[0];
    if (sp) {
      p.hpMax = sp.hpMax;
      p.armorMax = sp.armorMax;
      Object.assign(p.mods, sp.mods);
      p.weapons = sp.weapons.map((w) => ({ ...w }));
      p.cur = Math.min(sp.cur, p.weapons.length - 1);
      p.grenades = sp.grenades;
      p.grenadeType = sp.grenadeType;
      p.secondWind = sp.secondWind;
      p.kills = sp.kills;
      p.deaths = sp.deaths;
      p.score = sp.score;
      p.dashCharges = p.mods.dashCharges;
    }
    respawnPlayer(world, p, s.cp.x - i * 16, s.cp.y, { inv: 2.5 });
  });
  world.cam.snap = true;
  world.emit({ type: "resumed", x: s.cp.x, y: s.cp.y });
  return true;
}
