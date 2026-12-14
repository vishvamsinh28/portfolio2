/**
 * Props: the destructible, interactive and moving furniture of a level.
 * Barrels and crates explode or drop loot, doors block tiles until they
 * fall, switches flip flags, platforms and elevators carry riders,
 * springs launch, checkpoints save, and the exit ends the level.
 */

import { DT, T, TILE } from "../core/constants.js";
import { cx, cy, dist } from "../core/math.js";
import { setTile } from "./tiles.js";
import { explode } from "./damage.js";
import { spawnPickup } from "./pickups.js";

export const PROP_DEFS = {
  barrel: {
    w: 12,
    h: 16,
    hp: 18,
    destructible: true,
    explosive: { r: 46, dmg: 38 },
    score: 10,
  },
  fuel: {
    w: 18,
    h: 24,
    hp: 30,
    destructible: true,
    explosive: { r: 64, dmg: 50, burn: 2.5 },
    score: 20,
  },
  crate: { w: 16, h: 14, hp: 22, destructible: true, drop: "random", score: 5 },
  ammo: { w: 16, h: 12, hp: 12, destructible: true, drop: "ammo", score: 5 },
  medbox: { w: 16, h: 12, hp: 12, destructible: true, drop: "hp", score: 5 },
  sandbag: { w: 24, h: 10, hp: 70, destructible: true, score: 5 },
  fence: { w: 16, h: 18, hp: 16, destructible: true, score: 3 },
  wreck: {
    w: 46,
    h: 22,
    hp: 120,
    destructible: true,
    explosive: { r: 54, dmg: 30 },
    score: 40,
  },
  generator: {
    w: 22,
    h: 24,
    hp: 160,
    destructible: true,
    explosive: { r: 66, dmg: 40 },
    objective: "generator",
    score: 200,
    scrap: 15,
  },
  radar: {
    w: 26,
    h: 32,
    hp: 120,
    destructible: true,
    objective: "radar",
    score: 150,
    scrap: 12,
  },
  antenna: {
    w: 12,
    h: 46,
    hp: 90,
    destructible: true,
    objective: "antenna",
    score: 150,
    scrap: 12,
  },
  turretBase: {
    w: 22,
    h: 12,
    hp: 80,
    destructible: true,
    explosive: { r: 40, dmg: 24 },
    score: 60,
    scrap: 6,
  },
  equipment: {
    w: 26,
    h: 20,
    hp: 110,
    destructible: true,
    explosive: { r: 46, dmg: 26 },
    objective: "equipment",
    score: 200,
    scrap: 10,
  },
  door: { w: 16, h: 48, hp: 90, destructible: true, blocks: true, score: 30 },
  blastdoor: {
    w: 16,
    h: 64,
    hp: 260,
    destructible: true,
    blocks: true,
    score: 60,
  },
  gate: {
    w: 16,
    h: 48,
    hp: 1,
    destructible: false,
    blocks: true,
    flagOpen: true,
  },
  switch: { w: 12, h: 12, interact: true },
  terminal: { w: 16, h: 22, interact: true, hold: 1.5 },
  platform: { w: 48, h: 8, solid: true, mover: true },
  elevator: { w: 56, h: 8, solid: true, mover: true, elevator: true },
  bridge: { w: 16, h: 8, solid: true, collapsing: true },
  crusher: { w: 32, h: 26, solid: true, mover: true, crush: 45 },
  spring: { w: 16, h: 8, bounce: 640 },
  checkpoint: { w: 14, h: 28, checkpoint: true },
  exit: { w: 26, h: 40, exit: true },
  fan: { w: 32, h: 8, updraft: 150 },
  laserGate: { w: 6, h: 64, laser: true },
  lamp: { w: 6, h: 30, light: 60 },
  flag: { w: 20, h: 34, capture: true },
  supply: {
    w: 20,
    h: 16,
    hp: 30,
    destructible: true,
    drop: "supply",
    score: 20,
  },
  cover: { w: 32, h: 14, hp: 140, destructible: true, score: 10 },
  tree: { w: 8, h: 40, hp: 40, destructible: true, score: 2 },
  rock: { w: 24, h: 18, hp: 60, destructible: true, score: 2 },
  cart: { w: 32, h: 10, solid: true, cart: true },
  pad: { w: 20, h: 6, pad: true },
  siren: {
    w: 12,
    h: 26,
    hp: 40,
    destructible: true,
    siren: true,
    score: 80,
    scrap: 5,
  },
  pump: {
    w: 24,
    h: 28,
    hp: 200,
    destructible: true,
    objective: "pump",
    explosive: { r: 50, dmg: 30 },
    score: 300,
    scrap: 20,
  },
  battery: {
    w: 28,
    h: 30,
    hp: 220,
    destructible: true,
    objective: "battery",
    explosive: { r: 70, dmg: 40 },
    score: 300,
    scrap: 20,
  },
};

export function spawnProp(world, type, x, y, o = {}) {
  const def = PROP_DEFS[type];
  if (!def) throw new Error(`unknown prop ${type}`);
  const w = o.w ?? def.w;
  const h = o.h ?? def.h;
  const pr = {
    id: world.nextId(),
    kind: "prop",
    type,
    def,
    x: x - w / 2,
    y: y - h,
    w,
    h,
    vx: 0,
    vy: 0,
    hp: def.hp ?? 1,
    hpMax: def.hp ?? 1,
    team: -1,
    dead: false,
    flash: 0,
    destructible: !!def.destructible,
    solid: !!def.solid,
    mass: Infinity,
    dx: 0,
    dy: 0,
    t: 0,
    on: o.on ?? true,
    flag: o.flag ?? null,
    objective: def.objective ?? null,
    // movers
    ox: x - w / 2,
    oy: y - h,
    mx: o.mx ?? 0, // travel in px
    my: o.my ?? 0,
    period: o.period ?? 4,
    phase: o.phase ?? 0,
    pause: o.pause ?? 0,
    // collapsing bridges
    stood: 0,
    falling: false,
    // lasers
    onT: o.onT ?? 1.2,
    offT: o.offT ?? 1.0,
    dir: o.dir ?? 1,
    label: o.label ?? null,
    capture: def.capture ? { team: null, progress: 0, owner: null } : null,
    used: false,
    elevatorTo: o.to ?? null, // px travel when activated
    active: o.active ?? !def.elevator,
    drop: o.drop ?? def.drop ?? null,
    seed: (world.tick + world.props.length * 31) & 255,
  };
  if (def.blocks) blockTiles(world, pr, true);
  world.props.push(pr);
  return pr;
}

function blockTiles(world, pr, on) {
  const x0 = Math.floor((pr.x + 1) / TILE);
  const x1 = Math.floor((pr.x + pr.w - 1) / TILE);
  const y0 = Math.floor((pr.y + 1) / TILE);
  const y1 = Math.floor((pr.y + pr.h - 1) / TILE);
  for (let ty = y0; ty <= y1; ty += 1)
    for (let tx = x0; tx <= x1; tx += 1)
      setTile(world.map, tx, ty, on ? T.SOLID : T.EMPTY);
}

function dropLoot(world, pr) {
  const x = cx(pr);
  const y = pr.y + pr.h - 2;
  const kind = pr.drop;
  const rng = world.rng;
  const toss = (k, v) =>
    spawnPickup(world, k, x, y, {
      vx: rng.float(-70, 70),
      vy: rng.float(-220, -120),
      value: v,
      life: 14,
    });
  if (kind === "ammo") toss("ammo");
  else if (kind === "hp") toss("hp");
  else if (kind === "supply") {
    toss("ammo");
    toss("gren");
    toss("armor");
  } else if (kind === "random") {
    const r = rng.next();
    if (r < 0.3) toss("hp");
    else if (r < 0.55) toss("ammo");
    else if (r < 0.7) toss("gren");
    else toss("scrap", rng.int(6, 14));
  } else if (kind && kind.startsWith("weapon:")) toss(kind);
  else if (kind === "scrap") toss("scrap", rng.int(8, 20));
}

/** Mark a prop as already destroyed (restoring a run): no blast, loot or score. */
export function killPropQuiet(world, pr) {
  if (pr.dead) return;
  pr.dead = true;
  pr.hp = 0;
  if (pr.def.blocks) blockTiles(world, pr, false);
}

function killProp(world, pr) {
  pr.dead = true;
  const def = pr.def;
  world.emit({
    type: "propBreak",
    x: cx(pr),
    y: cy(pr),
    ptype: pr.type,
    w: pr.w,
    h: pr.h,
    big: def.explosive?.r >= 60,
  });
  if (def.explosive) {
    explode(world, cx(pr), cy(pr), def.explosive.r, def.explosive.dmg, {
      team: -1,
      big: def.explosive.r >= 60,
      burn: def.explosive.burn,
      burnPatch: def.explosive.burn ? 2.5 : 0,
      src: pr.lastHitBy ?? null,
    });
  }
  if (def.blocks) blockTiles(world, pr, false);
  if (pr.drop) dropLoot(world, pr);
  if (def.score) world.score += def.score;
  if (def.scrap) world.scrap += def.scrap;
  if (pr.objective) world.objectiveProgress?.(pr.objective, pr);
  if (pr.lastHitBy?.kind === "player") {
    pr.lastHitBy.score = (pr.lastHitBy.score ?? 0) + (def.score ?? 0);
    if (def.objective || def.explosive)
      world.emit({
        type: "propKill",
        pid: pr.lastHitBy.id,
        team: pr.lastHitBy.team,
        ptype: pr.type,
        score: def.score ?? 0,
      });
  }
}

export function stepProps(world) {
  const props = world.props;
  for (let i = props.length - 1; i >= 0; i -= 1) {
    const pr = props[i];
    if (pr.dead) {
      // Wrecks stay as scenery for a while, then vanish; movers vanish now.
      pr.t += DT;
      if (pr.t > 1.2 || pr.solid) props.splice(i, 1);
      continue;
    }
    pr.flash = Math.max(0, pr.flash - DT);
    pr.t += DT;
    const def = pr.def;
    if (pr.hp <= 0 && pr.destructible) {
      pr.t = 0;
      killProp(world, pr);
      continue;
    }
    if (def.flagOpen && pr.flag && world.flags[pr.flag] && !pr.opened) {
      pr.opened = true;
      blockTiles(world, pr, false);
      world.emit({ type: "gateOpen", x: cx(pr), y: cy(pr) });
    }
    if (def.mover) stepMover(world, pr);
    else if (def.cart) stepCart(world, pr);
    else if (def.pad) stepPad(world, pr);
    else if (def.collapsing) stepBridge(world, pr);
    else if (def.laser) {
      const cycle = pr.onT + pr.offT;
      const ph = (pr.t + pr.phase) % cycle;
      pr.on = ph < pr.onT;
      if (pr.on) {
        for (const p of world.players) {
          if (p.dead || p.downed) continue;
          if (
            p.x < pr.x + pr.w &&
            p.x + p.w > pr.x &&
            p.y < pr.y + pr.h &&
            p.y + p.h > pr.y
          ) {
            world.hurtEntity(p, 20, {
              kind: "hazard",
              x: cx(p),
              y: cy(p),
              dir: cx(p) < cx(pr) ? -1 : 1,
              kb: 200,
            });
          }
        }
      }
    } else if (def.updraft) {
      for (const p of world.players) {
        if (p.dead) continue;
        if (
          p.x < pr.x + pr.w &&
          p.x + p.w > pr.x &&
          p.y + p.h <= pr.y + 4 &&
          p.y + p.h > pr.y - 150
        ) {
          p.vy = Math.max(p.vy - 1400 * DT, -def.updraft - 40);
          p.onGround = false;
          p.jumps = 0;
        }
      }
    } else if (def.bounce) {
      for (const p of world.players) {
        if (p.dead) continue;
        if (
          p.vy >= 0 &&
          p.x < pr.x + pr.w &&
          p.x + p.w > pr.x &&
          p.y + p.h >= pr.y - 2 &&
          p.y + p.h <= pr.y + pr.h + 6
        ) {
          p.vy = -def.bounce;
          p.onGround = false;
          p.jumps = 0;
          p.jumpCut = true;
          world.emit({ type: "spring", x: cx(pr), y: pr.y });
        }
      }
    } else if (def.checkpoint) {
      if (!pr.used) {
        for (const p of world.players) {
          if (
            !p.dead &&
            Math.abs(cx(p) - cx(pr)) < 14 &&
            Math.abs(p.y + p.h - (pr.y + pr.h)) < 24
          ) {
            pr.used = true;
            world.reachCheckpoint?.(pr);
          }
        }
      }
    } else if (def.exit) {
      for (const p of world.players) {
        if (
          !p.dead &&
          !p.downed &&
          Math.abs(cx(p) - cx(pr)) < 12 &&
          p.y + p.h <= pr.y + pr.h + 2 &&
          p.y + p.h >= pr.y - 6
        )
          world.reachExit?.(p, pr);
      }
    }
    if (def.crush) {
      if (pr.dy > 0.5) {
        for (const p of world.players) {
          if (p.dead) continue;
          if (
            p.x < pr.x + pr.w - 2 &&
            p.x + p.w > pr.x + 2 &&
            p.y < pr.y + pr.h &&
            p.y + p.h > pr.y + pr.h - 6 &&
            p.onGround
          ) {
            world.hurtEntity(p, def.crush, {
              kind: "crush",
              x: cx(p),
              y: p.y,
              dir: cx(p) < cx(pr) ? -1 : 1,
              kb: 220,
            });
          }
        }
      }
    }
  }
}

function stepMover(world, pr) {
  const px = pr.x;
  const py = pr.y;
  if (pr.def.elevator) {
    if (!pr.active) {
      pr.dx = 0;
      pr.dy = 0;
      return;
    }
    const to = pr.elevatorTo ?? -160;
    const speed = 60;
    const target = pr.oy + to;
    const dirY = Math.sign(target - pr.oy);
    if ((dirY > 0 && pr.y < target) || (dirY < 0 && pr.y > target))
      pr.y += dirY * speed * DT;
    else {
      pr.y = target;
      if (!pr.arrived) {
        pr.arrived = true;
        world.emit({ type: "elevatorStop", x: cx(pr), y: pr.y });
      }
    }
  } else if (pr.def.crush) {
    // Slam down fast, rest, rise slow, rest.
    const cyc = pr.period;
    const ph = ((pr.t + pr.phase) % cyc) / cyc;
    const down = pr.my;
    let f;
    if (ph < 0.12) f = ph / 0.12;
    else if (ph < 0.35) f = 1;
    else if (ph < 0.85) f = 1 - (ph - 0.35) / 0.5;
    else f = 0;
    pr.y = pr.oy + down * f;
  } else {
    const ph = ((pr.t + pr.phase) % pr.period) / pr.period;
    const f = 0.5 - 0.5 * Math.cos(ph * Math.PI * 2); // ease in/out
    pr.x = pr.ox + pr.mx * f;
    pr.y = pr.oy + pr.my * f;
  }
  pr.dx = pr.x - px;
  pr.dy = pr.y - py;
}

function stepBridge(world, pr) {
  if (pr.falling) {
    pr.vy += 900 * DT;
    pr.y += pr.vy * DT;
    pr.dy = pr.vy * DT;
    pr.solid = pr.vy < 120; // riders drop off once it's really going
    if (pr.y > world.map.h * TILE + 40) pr.dead = true;
    return;
  }
  let stood = false;
  for (const p of world.players) if (p.ride === pr) stood = true;
  if (stood) {
    pr.stood += DT;
    if (pr.stood > 0.45 && !pr.warned) {
      pr.warned = true;
      world.emit({ type: "creak", x: cx(pr), y: pr.y });
    }
    if (pr.stood > 0.7) {
      pr.falling = true;
      pr.vy = 20;
      world.emit({ type: "collapse", x: cx(pr), y: pr.y });
      // Neighbouring segments go with it.
      for (const o of world.props) {
        if (
          o !== pr &&
          o.def.collapsing &&
          !o.falling &&
          Math.abs(o.x - pr.x) <= 18 &&
          Math.abs(o.y - pr.y) < 4
        ) {
          o.stood = Math.max(o.stood, 0.55);
        }
      }
    }
  }
}

/** Feet meeting a moving platform's top this tick land on it. */
export function landOnPlatforms(world, e, feetWas) {
  const feet = e.y + e.h;
  let ride = null;
  for (const pr of world.props) {
    if (!pr.solid || pr.dead) continue;
    if (e.x + e.w <= pr.x + 1 || e.x >= pr.x + pr.w - 1) continue;
    const top = pr.y;
    if (
      e.vy >= 0 &&
      feetWas <= top + Math.max(2, pr.dy + 2) &&
      feet >= top - 1 &&
      !(e.dropT > 0)
    ) {
      e.y = top - e.h;
      e.vy = 0;
      e.onGround = true;
      e.groundTile = T.SOLID;
      ride = pr;
      break;
    }
  }
  e.ride = ride;
}

export function applyRide(world, e) {
  if (!e.ride || e.ride.dead) return;
  e.x += e.ride.dx;
  e.y += e.ride.dy;
  void world;
}

/**
 * Interact, called every few ticks per player: switches and terminals
 * fire when the player touches them; an elevator goes when stood on —
 * riding is the intent, so it can never leave without its passenger.
 */
export function interactProps(world, p) {
  let best = null;
  let bd = 26;
  for (const pr of world.props) {
    if (pr.dead) continue;
    if (pr.def.elevator) {
      if (!pr.active && p.ride === pr) {
        pr.active = true;
        world.emit({ type: "elevatorStart", x: cx(pr), y: pr.y });
        return true;
      }
      continue;
    }
    if (!pr.def.interact) continue;
    const d = dist(cx(p), cy(p), cx(pr), cy(pr));
    if (d < bd) {
      bd = d;
      best = pr;
    }
  }
  if (!best) return false;
  if (best.used) return false;
  best.used = true;
  if (best.flag) world.flags[best.flag] = true;
  world.emit({
    type: "switch",
    x: cx(best),
    y: cy(best),
    ptype: best.type,
    flag: best.flag,
    label: best.label,
  });
  if (best.objective) world.objectiveProgress?.(best.objective, best);
  if (best.type === "terminal") world.objectiveProgress?.("terminal", best);
  return true;
}

/** A mine cart: rolls once somebody stands on it, until the end of its rail. */
function stepCart(world, pr) {
  const px = pr.x;
  let ridden = false;
  for (const p of world.players) if (p.ride === pr) ridden = true;
  const end = pr.ox + (pr.mx || 400);
  const dir = Math.sign(pr.mx || 400);
  if (ridden && !pr.rolling) {
    pr.rolling = true;
    world.emit({ type: "cartStart", x: cx(pr), y: pr.y });
  }
  if (pr.rolling) {
    pr.speed = Math.min(150, (pr.speed ?? 0) + 260 * DT);
    pr.x += dir * pr.speed * DT;
    if ((dir > 0 && pr.x >= end) || (dir < 0 && pr.x <= end)) {
      pr.x = end;
      pr.rolling = false;
      pr.speed = 0;
      if (!pr.arrived) {
        pr.arrived = true;
        world.emit({ type: "cartStop", x: cx(pr), y: pr.y });
      }
    }
    if ((world.tick & 3) === 0)
      world.emit({
        type: "dust",
        x: pr.x + (dir > 0 ? 0 : pr.w),
        y: pr.y + pr.h,
      });
  }
  pr.dx = pr.x - px;
  pr.dy = 0;
}

/** Teleport pads: step on one, arrive at its twin (same label pair). */
function stepPad(world, pr) {
  pr.cd = Math.max(0, (pr.cd ?? 0) - DT);
  if (pr.cd > 0) return;
  for (const p of world.players) {
    if (p.dead || !p.onGround) continue;
    if (
      p.x < pr.x + pr.w &&
      p.x + p.w > pr.x &&
      Math.abs(p.y + p.h - pr.y) < 4
    ) {
      const twin = world.props.find(
        (o) => o !== pr && o.def.pad && o.label === pr.label,
      );
      if (!twin) return;
      world.emit({ type: "blink", x: cx(p), y: cy(p), out: true });
      p.x = twin.x + twin.w / 2 - p.w / 2;
      p.y = twin.y - p.h;
      world.emit({ type: "blink", x: cx(p), y: cy(p), out: false });
      pr.cd = 1;
      twin.cd = 1;
      world.cam.snap = true;
    }
  }
}
