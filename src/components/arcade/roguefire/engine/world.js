/**
 * The world: one simulation shared by story, endless, co-op and warzone.
 * Headless and deterministic on a fixed tick — feed it an input per
 * player, step it, drain its events. Modes differ only in the options
 * they pass and the hooks they install (spawners, scoring, respawns).
 */

import {
  COMBO_MAX,
  COMBO_WINDOW,
  DT,
  T,
  TEAM,
  TILE,
  VIEW_H,
  VIEW_W,
} from "../core/constants.js";
import { cx, cy } from "../core/math.js";
import { makeRng } from "../core/rng.js";
import { EMPTY_INPUT } from "./input.js";
import { damageTile, floorBelow, tileAt } from "./tiles.js";
import { createPlayer, respawnPlayer, stepPlayer } from "./player.js";
import { createProjectilePool, stepProjectiles } from "./projectiles.js";
import { createGrenadePool, stepGrenades } from "./grenades.js";
import { createPickupPool, spawnPickup, stepPickups } from "./pickups.js";
import { interactProps, spawnProp, stepProps } from "./props.js";
import { spawnEnemy, stepEnemies } from "./enemies.js";
import { hitBossPart } from "./bosses.js";
import { explode, hurt } from "./damage.js";
import { createCamera, stepCamera, viewBounds } from "./camera.js";
import { stepTriggers } from "./triggers.js";
import { buildLevel } from "./level-runtime.js";

export function createWorld({
  level,
  mode = "story",
  players: specs = [{ id: 0 }],
  seed = 1,
  opts = {},
}) {
  let idc = 0;
  const events = [];
  const world = {
    mode,
    tick: 0,
    time: 0,
    rng: makeRng(seed),
    seed,
    map: null,
    level: null,
    theme: null,
    players: [],
    enemies: [],
    props: [],
    projectiles: createProjectilePool(),
    grenades: createGrenadePool(),
    pickups: createPickupPool(),
    zones: [],
    triggers: [],
    sched: [],
    flags: {},
    cam: createCamera(opts.viewW ?? VIEW_W, opts.viewH ?? VIEW_H),
    events,
    gravityMul: 1,
    darkness: 0,
    camYBias: 0,
    score: 0,
    combo: 0,
    comboT: 0,
    comboMax: COMBO_MAX,
    comboWindow: COMBO_WINDOW,
    scrap: 0,
    scrapMul: opts.scrapMul ?? 1,
    kills: 0,
    intel: 0,
    secretsFound: 0,
    phase: "play", // play | cleared | over
    boss: null,
    bossBars: [],
    bossDead: false,
    checkpoints: [],
    cpIndex: 0,
    cpAuthored: 0, // highest hand-placed checkpoint reached (they must be taken in order)
    autoCpX: 0, // where the last automatic checkpoint was dropped
    objectives: [],
    exitOpen: true,
    lives: opts.lives ?? 3,
    livesMax: opts.lives ?? 3,
    canRevive: mode === "coop",
    leash: mode === "coop",
    enemyDmgMul: opts.enemyDmgMul ?? 1,
    enemyHpMul: opts.enemyHpMul ?? 1,
    playerDmgMul: opts.playerDmgMul ?? 1,
    playerPowerMul: 1,
    dropMul: opts.dropMul ?? 1,
    playerBounds: null,
    hits: 0,
    shots: 0,
    dmgTaken: 0,
    clearT: 0,
    overT: 0,
    hitstopReq: 0,
    noDeaths: true,
    levelTime: 0,
    difficulty: opts.difficulty ?? 1,
    boons: [],
    stats: {
      kills: 0,
      shots: 0,
      hits: 0,
      dmgTaken: 0,
      deaths: 0,
      headshots: 0,
    },
    emit: (ev) => events.push(ev),
    nextId: () => ++idc,
    schedule: (t, fn, tag) => world.sched.push({ t, fn, wave: tag }),
    damageTile: (tx, ty, dmg) => damageTile(world.map, tx, ty, dmg),
    addZone: (z) => world.zones.push({ ...z, t: 0 }),
    hurtEntity: (t, amount, o) => hurt(world, t, amount, o),
    explode: (x, y, r, dmg, o) => explode(world, x, y, r, dmg, o),
    spawnEnemy: (type, x, y, o) => spawnEnemy(world, type, x, y, o),
    spawnProp: (type, x, y, o) => spawnProp(world, type, x, y, o),
    spawnPickup: (kind, x, y, o) => spawnPickup(world, kind, x, y, o),
    hitBossPart: (e, part, b) => hitBossPart(world, e, part, b),
    interact: (p) => interactProps(world, p),
    unlockWeapon: opts.onUnlockWeapon ?? null,
    onBoon: opts.onBoon ?? null,
    hooks: opts.hooks ?? {},
  };

  world.lockCamera = (lock) => {
    world.cam.lock = {
      x0: lock[0] * TILE,
      x1: lock[1] * TILE,
      y0: lock[2] != null ? lock[2] * TILE : undefined,
      y1: lock[3] != null ? lock[3] * TILE : undefined,
    };
    world.emit({ type: "lock", x0: world.cam.lock.x0, x1: world.cam.lock.x1 });
  };
  world.unlockCamera = () => {
    if (world.cam.lock) world.emit({ type: "unlock" });
    world.cam.lock = null;
  };

  /**
   * Save a respawn point. Hand-placed checkpoints (props and triggers)
   * carry an authored order and cannot be taken backwards; automatic ones
   * (dropped every screen of progress, see stepAutoCheckpoints) slot in
   * between without disturbing that order.
   */
  world.reachCheckpoint = (cp) => {
    const auto = !!cp.auto;
    let index = null;
    if (!auto) {
      index = cp.index ?? world.cpAuthored + 1;
      if (index <= world.cpAuthored) return;
      world.cpAuthored = index;
    }
    const x = cp.x ?? cx(cp);
    const y = cp.y ?? 0;
    world.checkpoints.push({ x, y, index: index ?? world.cpAuthored, auto });
    world.cpIndex = world.checkpoints.length - 1;
    world.autoCpX = x;
    world.emit({ type: "checkpoint", index: world.cpIndex, x, y, auto });
    if (!auto)
      for (const p of world.players)
        if (!p.dead)
          p.grenades = Math.max(
            p.grenades,
            Math.ceil(p.mods.grenadeCap * 0.66),
          );
    if (mode === "coop") reviveDeadAt(world);
  };
  world.reachExit = (p) => {
    if (world.phase !== "play" || !world.exitOpen) return;
    finishLevel(world, p);
  };
  world.objectiveProgress = (id, src) => {
    for (const o of world.objectives) {
      if (o.done || o.target !== id) continue;
      o.count += 1;
      if (o.count >= (o.need ?? 1)) {
        o.done = true;
        world.score += o.score ?? 500;
        world.scrap += o.scrap ?? 25;
        world.emit({
          type: "objective",
          id: o.id,
          text: o.text,
          done: true,
          optional: !!o.optional,
        });
      } else
        world.emit({
          type: "objectiveTick",
          id: o.id,
          count: o.count,
          need: o.need,
        });
    }
    void src;
  };
  world.foundSecret = (tr) => {
    world.secretsFound += 1;
    world.score += 300;
    world.emit({
      type: "secret",
      x: tr.x,
      y: tr.y,
      n: world.secretsFound,
      of: world.secretsTotal,
    });
  };

  if (level) buildLevel(world, level);
  else
    world.map = {
      w: 30,
      h: 17,
      data: new Uint8Array(30 * 17),
      breakHp: new Map(),
      glassHp: new Map(),
    };
  world.buildMaxId = idc; // everything with a smaller id was placed by the level, not spawned in play
  world.buildPickups = world.pickups.live;
  world.mapOriginal = world.map.data.slice();
  world.autoCpX = world.startX ?? 0;

  for (const spec of specs) {
    const p = createPlayer({
      ...spec,
      x: spec.x ?? world.startX - 6 - (spec.slot ?? 0) * 18,
      y: spec.y ?? world.startY - 26,
    });
    p.y = (spec.y ?? world.startY) - p.h;
    p.lives = world.lives;
    world.players.push(p);
  }

  const brains = new Map();
  world.setBrain = (pid, brain) => brains.set(pid, brain);

  const inputsScratch = {};

  world.step = (inputs = inputsScratch) => {
    if (world.phase === "over") {
      world.overT += DT;
      return;
    }
    world.tick += 1;
    world.time += DT;
    if (world.phase === "play") world.levelTime += DT;
    if (world.phase === "cleared") world.clearT += DT;

    stepTriggers(world);
    stepProps(world);
    world.playerBounds = viewBounds(world);
    for (const p of world.players) {
      let inp = inputs[p.id];
      const brain = brains.get(p.id);
      if (brain) inp = brain(world, p, inp);
      stepPlayer(world, p, inp ?? EMPTY_INPUT);
    }
    stepEnemies(world);
    stepGrenades(world);
    stepProjectiles(world);
    stepPickups(world);
    stepZones(world);
    stepCamera(world);
    world.hooks.step?.(world);
    stepAutoCheckpoints(world);
    stepMeta(world);
  };

  world.drain = () => {
    const out = events.slice();
    events.length = 0;
    return out;
  };

  return world;
}

function stepZones(world) {
  for (let i = world.zones.length - 1; i >= 0; i -= 1) {
    const z = world.zones[i];
    z.t += DT;
    if (z.t > z.life) world.zones.splice(i, 1);
  }
}

function stepMeta(world) {
  // A running countdown (reactor escapes) kills everyone when it hits zero.
  if (world.countdown != null && world.phase === "play") {
    world.countdown -= DT;
    if (world.countdown <= 0) {
      world.countdown = 0;
      for (const p of world.players) if (!p.dead) p.hp = 0;
      world.lives = 0;
      world.emit({ type: "countdownEnd" });
    }
  }
  if (world.comboT > 0) {
    world.comboT -= DT;
    if (world.comboT <= 0 && world.combo > 0) {
      world.emit({ type: "comboEnd", combo: world.combo });
      world.combo = 0;
    }
  }
  // Respawns and game over.
  const mode = world.mode;
  const alive = world.players.filter((p) => !p.dead);
  for (const p of world.players) {
    if (!p.dead || p.respawnT > 0) continue;
    if (world.hooks.respawn) {
      world.hooks.respawn(world, p);
      continue;
    }
    if (mode === "coop") {
      const mate = world.players.find((o) => o !== p && !o.dead && !o.downed);
      if (mate && world.lives > 0 && p.respawnT < -6) {
        world.lives -= 1;
        respawnPlayer(world, p, cx(mate), mate.y + mate.h, { inv: 3 });
        world.noDeaths = false;
      } else if (!mate && alive.length === 0) {
        if (world.lives > 0) {
          world.lives = Math.max(0, world.lives - 1);
          restartAtCheckpoint(world);
        } else gameOver(world);
      }
    } else if (world.lives > 0) {
      world.lives -= 1;
      world.noDeaths = false;
      const cp = world.checkpoints[world.cpIndex];
      let x = cp.x;
      let y = cp.y;
      // Inside a locked arena, come back at the arena's edge instead.
      if (world.cam.lock) {
        x = world.cam.lock.x0 + 24;
        const fy = floorBelow(world.map, x, world.cam.y);
        if (fy != null) y = fy;
      }
      respawnPlayer(world, p, x, y, { inv: 2.5 });
      world.emit({ type: "lifeLost", lives: world.lives });
    } else gameOver(world);
  }
}

const AUTO_CP_DIST = 30 * TILE; // a screen of progress earns a respawn point

/**
 * Automatic checkpoints: once a player has pushed a screen past the last
 * respawn point and is standing on plain solid ground with nothing awake
 * nearby and no arena around them, that spot becomes the new checkpoint.
 * Death then costs a screen, not a level.
 */
function stepAutoCheckpoints(world) {
  if (world.mode === "warzone" || world.phase !== "play" || world.cam.lock)
    return;
  if (world.boss && !world.boss.dead) return;
  const map = world.map;
  for (const p of world.players) {
    if (
      p.dead ||
      p.downed ||
      !p.onGround ||
      p.ride ||
      p.slideT > 0 ||
      p.dashT > 0 ||
      p.stunT > 0
    )
      continue;
    const fx = cx(p);
    if (fx - world.autoCpX < AUTO_CP_DIST) continue;
    if (world.exitX != null && fx > world.exitX - 64) continue;
    const feetY = p.y + p.h;
    const ty = Math.floor((feetY + 1) / TILE);
    const t1 = tileAt(map, Math.floor((p.x + 2) / TILE), ty);
    const t2 = tileAt(map, Math.floor((p.x + p.w - 2) / TILE), ty);
    if (t1 !== T.SOLID || t2 !== T.SOLID) continue;
    if (world.hazardBelow?.(p)) continue;
    let clear = true;
    for (const e of world.enemies) {
      if (e.dead || e.dying || !e.awake) continue;
      // Chasers follow you everywhere; only refuse a spot with something right on top of it.
      if (Math.abs(cx(e) - fx) < 64 && Math.abs(cy(e) - cy(p)) < 48) {
        clear = false;
        break;
      }
    }
    if (!clear) continue;
    for (const tr of world.triggers) {
      if (tr.done) continue;
      if (
        (tr.kind === "wave" ||
          tr.kind === "boss" ||
          tr.kind === "miniboss" ||
          tr.kind === "lock") &&
        fx >= tr.x - 48 &&
        fx <= tr.x + tr.w + 48
      ) {
        clear = false;
        break;
      }
      if (
        tr.lock &&
        fx >= tr.lock[0] * TILE - 16 &&
        fx <= tr.lock[1] * TILE + 16
      ) {
        clear = false;
        break;
      }
    }
    if (!clear) continue;
    world.reachCheckpoint({ x: fx, y: feetY, auto: true });
    return;
  }
}

function restartAtCheckpoint(world) {
  const cp = world.checkpoints[world.cpIndex];
  world.players.forEach((p, i) =>
    respawnPlayer(world, p, cp.x - i * 16, cp.y, { inv: 2.5 }),
  );
  world.emit({ type: "lifeLost", lives: world.lives });
}

function reviveDeadAt(world) {
  const cp = world.checkpoints[world.cpIndex];
  for (const p of world.players)
    if (p.dead) respawnPlayer(world, p, cp.x, cp.y, { inv: 3 });
}

function gameOver(world) {
  if (world.phase === "over") return;
  world.phase = "over";
  world.emit({
    type: "gameOver",
    score: world.score,
    kills: world.kills,
    scrap: world.scrap,
  });
}

function finishLevel(world, p) {
  world.phase = "cleared";
  for (const o of world.objectives) {
    if (o.target === "nodeath") o.done = world.noDeaths;
    if (o.target === "time") o.done = world.levelTime <= o.need;
    if (o.target === "intel") o.done = world.intel >= (o.need ?? 1);
    if (o.target === "secrets") o.done = world.secretsFound >= (o.need ?? 1);
    if (o.target === "reach") o.done = true;
    if (o.done && !o.credited) {
      o.credited = true;
      world.score += o.score ?? 500;
      world.scrap += o.scrap ?? 25;
    }
  }
  const timeBonus = Math.max(0, Math.round((420 - world.levelTime) * 5));
  world.score += timeBonus;
  world.emit({
    type: "levelClear",
    pid: p?.id,
    score: world.score,
    kills: world.kills,
    scrap: world.scrap,
    time: world.levelTime,
    timeBonus,
    noDeaths: world.noDeaths,
    objectives: world.objectives.map((o) => ({
      id: o.id,
      text: o.text,
      done: o.done,
      optional: !!o.optional,
    })),
    intel: world.intel,
    secrets: world.secretsFound,
  });
}

export { EMPTY_INPUT, T, TEAM, TILE, cy };
