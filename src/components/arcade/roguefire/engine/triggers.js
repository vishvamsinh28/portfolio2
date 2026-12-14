/**
 * Triggers: zones a player crosses that start waves, lock the camera,
 * spawn bosses, play radio chatter, save checkpoints, open exits or run
 * a set piece. Waves count their enemies and release the camera when
 * the last one drops.
 */

import { DT, TILE } from "../core/constants.js";
import { cx } from "../core/math.js";
import { spawnBoss } from "./bosses.js";

const playersIn = (world, tr) => {
  for (const p of world.players) {
    if (p.dead) continue;
    const x = cx(p);
    if (x >= tr.x && x <= tr.x + tr.w) {
      if (tr.y == null || (p.y + p.h >= tr.y && p.y <= tr.y + tr.h)) return true;
    }
  }
  return false;
};

export function stepTriggers(world) {
  for (const tr of world.triggers) {
    if (tr.done) continue;
    if (tr.active) {
      updateActive(world, tr);
      continue;
    }
    if (tr.after && !world.triggers.find((o) => o.id === tr.after)?.done) continue;
    const ok = tr.flag ? !!world.flags[tr.flag] : tr.when ? tr.when(world) : playersIn(world, tr);
    if (ok) fire(world, tr);
  }
  // Scheduled callbacks (wave spawns with delays, scripted beats).
  const sched = world.sched;
  for (let i = sched.length - 1; i >= 0; i -= 1) {
    sched[i].t -= DT;
    if (sched[i].t <= 0) {
      const fn = sched[i].fn;
      sched.splice(i, 1);
      fn(world);
    }
  }
}

function spawnList(world, tr, list) {
  const ids = [];
  for (const s of list) {
    const px = s.x * TILE + 8;
    const py = s.drop ? Math.max(0, world.cam.y - 24) : s.y * TILE;
    world.schedule(s.delay ?? 0, (w) => {
      if (tr.done) return;
      const e = w.spawnEnemy(s.type, px, s.drop ? py : py, { wave: tr.id, awake: true, alert: true, facing: s.facing ?? (px > w.cam.x + w.cam.w / 2 ? -1 : 1), elite: !!s.elite, drop: !!s.drop, spawnT: s.drop ? 0 : 0.35, patrol: false });
      if (s.drop) e.dropIn = true;
      tr.alive.push(e);
      tr.spawned += 1;
      if (s.mini) {
        e.miniboss = true;
        w.bossBars.push(e);
      }
    });
    ids.push(px);
  }
  tr.pending += list.length;
  return ids;
}

function startWave(world, tr) {
  const wave = tr.waves[tr.waveIdx];
  tr.pending = 0;
  tr.spawned = 0;
  spawnList(world, tr, wave);
  world.emit({ type: "wave", n: tr.waveIdx + 1, of: tr.waves.length, x: tr.x, id: tr.id });
}

function fire(world, tr) {
  tr.fired = true;
  switch (tr.kind) {
    case "wave":
      tr.active = true;
      tr.waveIdx = 0;
      tr.alive = [];
      if (tr.lock) world.lockCamera(tr.lock);
      startWave(world, tr);
      break;
    case "spawn":
      tr.alive = [];
      spawnList(world, tr, tr.list);
      tr.done = true;
      break;
    case "dialogue":
      world.emit({ type: "dialogue", id: tr.script });
      tr.done = true;
      break;
    case "checkpoint":
      world.reachCheckpoint({ x: tr.cx, y: tr.cy, index: tr.index });
      tr.done = true;
      break;
    case "lock":
      tr.active = true;
      world.lockCamera(tr.lock);
      break;
    case "boss":
    case "miniboss": {
      tr.active = true;
      if (tr.lock) world.lockCamera(tr.lock);
      world.emit({ type: "arena", x: tr.x });
      world.schedule(tr.delay ?? 0.8, (w) => {
        if (tr.kind === "boss") tr.boss = spawnBoss(w, tr.boss, tr.bx * TILE + 8, tr.by * TILE, { mini: false });
        else {
          tr.boss = w.spawnEnemy(tr.type, tr.bx * TILE + 8, tr.by * TILE, { awake: true, alert: true, facing: -1, wave: tr.id });
          tr.boss.miniboss = true;
          w.bossBars.push(tr.boss);
          w.emit({ type: "bossStart", eid: tr.boss.id, name: tr.boss.def.name ?? tr.type.toUpperCase(), mini: true, x: tr.boss.x, y: tr.boss.y });
        }
      });
      break;
    }
    case "exit":
      world.exitOpen = true;
      world.emit({ type: "exitOpen" });
      tr.done = true;
      break;
    case "objective":
      world.objectiveProgress(tr.obj, tr);
      tr.done = true;
      break;
    case "secret":
      world.foundSecret(tr);
      tr.done = true;
      break;
    case "script":
      tr.fn(world, tr);
      if (!tr.keep) tr.done = true;
      break;
    case "music":
      world.emit({ type: "music", intensity: tr.intensity });
      tr.done = true;
      break;
    case "region":
      tr.active = true;
      tr.enter?.(world, tr);
      break;
    case "flag":
      world.flags[tr.set] = true;
      tr.done = true;
      break;
    default:
      tr.done = true;
  }
}

function updateActive(world, tr) {
  if (tr.kind === "wave") {
    tr.alive = tr.alive.filter((e) => !e.dead && !e.dying);
    if (tr.between) return;
    const cam = world.cam;
    for (const e of tr.alive) {
      const offscreen = e.x + e.w < cam.x - 8 || e.x > cam.x + cam.w + 8;
      if ((e.stuckT ?? 0) > 5 && offscreen) {
        const side = world.rng.sign();
        const lock = cam.lock;
        const px = lock ? (side > 0 ? lock.x1 - 40 : lock.x0 + 40) : cam.x + cam.w / 2;
        e.x = px - e.w / 2;
        e.y = Math.max(0, cam.y - 24) - e.h;
        e.vx = 0;
        e.vy = 0;
        e.stuckT = 0;
        e.wallHit = false;
        world.emit({ type: "enemySpawn", x: e.x + e.w / 2, y: e.y, etype: e.type, eid: e.id, drop: true });
      }
    }
    if (tr.alive.length === 0 && tr.spawned >= tr.pending && tr.pending > 0) {
      tr.waveIdx += 1;
      if (tr.waveIdx < tr.waves.length) {
        world.emit({ type: "waveClear", n: tr.waveIdx, more: true });
        tr.between = true;
        world.schedule(1.2, (w) => {
          tr.between = false;
          startWave(w, tr);
        });
      } else finishWave(world, tr);
    }
  } else if (tr.kind === "lock") {
    if (tr.until && world.flags[tr.until]) {
      world.unlockCamera();
      tr.done = true;
    }
  } else if (tr.kind === "boss" || tr.kind === "miniboss") {
    if (tr.boss && (tr.boss.dead || (tr.boss.dying && tr.boss.deathT <= 0.2))) {
      world.schedule(tr.kind === "boss" ? 2.2 : 1.0, (w) => {
        w.unlockCamera();
        w.exitOpen = true;
        w.emit({ type: "arenaClear", boss: tr.kind === "boss" });
        if (tr.kind === "boss") w.emit({ type: "bossCleared", name: tr.boss.name });
      });
      tr.done = true;
    }
  } else if (tr.kind === "region") {
    if (!playersIn(world, tr)) {
      tr.exit?.(world, tr);
      tr.active = false;
      if (tr.once) tr.done = true;
      else tr.fired = false;
    }
  }
}

function finishWave(world, tr) {
  tr.done = true;
  world.unlockCamera();
  world.emit({ type: "waveClear", n: tr.waveIdx, more: false, x: tr.x + tr.w / 2 });
  world.score += 250 * tr.waves.length;
  if (tr.reward) {
    for (const r of tr.reward) world.spawnPickup(r.kind, r.x * TILE + 8, r.y * TILE, { vx: 0, vy: -120 });
  }
}
