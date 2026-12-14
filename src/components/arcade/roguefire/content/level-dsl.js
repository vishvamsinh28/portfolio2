/**
 * The level authoring language. Everything is in tiles; y counts down
 * from the top and a spawn's y is the row its feet stand on. A level is
 * a chain of calls that record paint operations, spawns and triggers;
 * `build()` hands the runtime a plain object.
 */

import { T } from "../core/constants.js";

export function level(meta) {
  const h = meta.h ?? 20;
  const L = {
    id: meta.id,
    name: meta.name,
    chapter: meta.chapter,
    theme: meta.theme,
    subtitle: meta.subtitle ?? "",
    w: meta.w,
    h,
    startX: meta.startX ?? 3,
    startY: meta.startY ?? h - 4,
    exitX: null,
    ops: [],
    spawns: [],
    triggers: [],
    objectives: [],
    secrets: 0,
    intelTotal: 0,
    bossGate: false,
    music: meta.music ?? meta.theme,
    parTime: meta.parTime ?? 360,
    intro: meta.intro ?? null,
    outro: meta.outro ?? null,
    dark: meta.dark ?? 0,
    gravity: meta.gravity ?? 1,
    lowG: [], // [x0, x1, multiplier] regions, for the navigator
  };
  const api = {
    rect(x, y, w, hh, t) {
      L.ops.push(["rect", x, y, w, hh, t]);
      return api;
    },
    ground: (x0, x1, y) => api.rect(x0, y, x1 - x0, h - y, T.SOLID),
    platform: (x, y, w) => api.rect(x, y, w, 1, T.ONEWAY),
    block: (x, y, w, hh) => api.rect(x, y, w, hh, T.SOLID),
    wall: (x, y0, y1) => api.rect(x, y0, 1, y1 - y0, T.SOLID),
    ceiling: (x0, x1, y) => api.rect(x0, 0, x1 - x0, y, T.SOLID),
    clear: (x, y, w, hh) => api.rect(x, y, w, hh, T.EMPTY),
    hazard: (x0, x1, y, hh = 1) => api.rect(x0, y, x1 - x0, hh, T.HAZARD),
    breakable: (x, y, w, hh) => api.rect(x, y, w, hh, T.BREAK),
    glass: (x, y, w, hh) => api.rect(x, y, w, hh, T.GLASS),
    bg: (x, y, w, hh) => api.rect(x, y, w, hh, T.BG),
    fg: (x, y, w, hh) => api.rect(x, y, w, hh, T.FG),
    conveyor: (x0, x1, y, dir) => api.rect(x0, y, x1 - x0, 1, dir < 0 ? T.CONV_L : T.CONV_R),
    /** A floor-level steam or acid vent: a hazard trough in the walkway. */
    vent: (x, w = 2, y = h - 4) => api.rect(x, y - 1, w, 1, T.HAZARD),
    /** A timed laser gate standing on the floor at x, h tiles tall. */
    laser: (x, y, hh = 4, onT = 1.2, offT = 1.1, phase = 0) => api.prop("laserGate", x, y, { onT, offT, phase, h: hh * 16 }),
    /** A crusher hanging over a corridor. */
    crusher: (x, y, drop = 40, period = 2.6, phase = 0) => api.prop("crusher", x, y - 5, { my: drop, period, phase }),
    stairs(x, y, n, dir = 1) {
      L.ops.push(["stairs", x, y, n, h, dir]);
      return api;
    },
    /** A flat-topped mesa: solid from row y down to the floor, x..x+w. */
    mesa: (x, y, w) => api.rect(x, y, w, h - y, T.SOLID),
    enemy(type, x, y, o = {}) {
      L.spawns.push({ kind: "enemy", type, x, y, ...o });
      return api;
    },
    prop(type, x, y, o = {}) {
      L.spawns.push({ kind: "prop", type, x, y, o });
      return api;
    },
    pickup(kind, x, y, o = {}) {
      L.spawns.push({ kind: "pickup", type: kind, x, y, o });
      return api;
    },
    intel(x, y) {
      L.intelTotal += 1;
      return api.pickup("intel", x, y);
    },
    checkpoint: (x, y) => api.prop("checkpoint", x, y),
    exit(x, y) {
      L.exitX = x;
      return api.prop("exit", x, y);
    },
    wave(x, o) {
      L.triggers.push({ kind: "wave", x, w: o.w ?? 1, waves: o.waves, lock: o.lock, reward: o.reward, id: o.id });
      return api;
    },
    spawnAt(x, list, o = {}) {
      L.triggers.push({ kind: "spawn", x, w: o.w ?? 1, list, id: o.id });
      return api;
    },
    dialogue(x, script, o = {}) {
      L.triggers.push({ kind: "dialogue", x, w: o.w ?? 1, script, after: o.after, when: o.when });
      return api;
    },
    boss(x, boss, o) {
      L.bossGate = true;
      L.triggers.push({ kind: "boss", x, w: o.w ?? 1, boss, lock: o.lock, bx: o.bx, by: o.by, delay: o.delay, id: o.id ?? "boss" });
      return api;
    },
    miniboss(x, type, o) {
      L.triggers.push({ kind: "miniboss", x, w: o.w ?? 1, type, lock: o.lock, bx: o.bx, by: o.by, id: o.id ?? "mini" });
      if (o.gate) L.bossGate = true;
      return api;
    },
    lock(x, lock, until, o = {}) {
      L.triggers.push({ kind: "lock", x, w: o.w ?? 1, lock, until });
      return api;
    },
    secret(x, y, w, hh, o = {}) {
      L.secrets += 1;
      if (o.cover !== false) api.fg(x, y, w, hh);
      L.triggers.push({ kind: "secret", x, w, y, h: hh });
      return api;
    },
    objective(id, o) {
      L.objectives.push({ id, ...o });
      return api;
    },
    script(x, fn, o = {}) {
      L.triggers.push({ kind: "script", x, w: o.w ?? 1, fn, keep: o.keep, when: o.when, flag: o.flag, after: o.after });
      return api;
    },
    region(x, w, o) {
      L.triggers.push({ kind: "region", x, w, enter: o.enter, exit: o.exit, once: o.once, y: o.y, h: o.h });
      return api;
    },
    gravity: (x, w, g) =>
      (L.lowG.push([x, x + w, g]), api).region(x, w, {
        enter: (wd) => {
          wd.gravityMul = g;
          wd.emit({ type: "gravity", g });
        },
        exit: (wd) => {
          wd.gravityMul = 1;
          wd.emit({ type: "gravity", g: 1 });
        },
      }),
    dark: (x, w, lvl) =>
      api.region(x, w, {
        enter: (wd) => {
          wd.darkness = lvl;
        },
        exit: (wd) => {
          wd.darkness = L.dark;
        },
      }),
    music(x, intensity) {
      L.triggers.push({ kind: "music", x, w: 1, intensity });
      return api;
    },
    openExit(x, o = {}) {
      L.triggers.push({ kind: "exit", x, w: 1, when: o.when, flag: o.flag });
      return api;
    },
    flagAt(x, set, o = {}) {
      L.triggers.push({ kind: "flag", x, w: o.w ?? 1, set, when: o.when });
      return api;
    },
    build: () => L,
  };
  return api;
}

/* --- reusable set pieces, still hand-placed per level ------------------- */

/** A gap in the floor: water/spikes below, a couple of stepping platforms. */
export function gap(L, x0, x1, y, o = {}) {
  if (o.hazard !== false) L.hazard(x0, x1, y + 1, 3);
  if (o.steps) for (const s of o.steps) L.platform(s[0], s[1], s[2] ?? 2);
  return L;
}

/** A guard tower: solid column with a ladder of platforms up its side. */
export function tower(L, x, groundY, height, o = {}) {
  const w = o.w ?? 4;
  L.block(x, groundY - height, w, height);
  const side = o.side ?? -1;
  let py = groundY - 3;
  let px = side < 0 ? x - 4 : x + w;
  while (py > groundY - height) {
    L.platform(px, py, 3);
    py -= 3;
    px += side * 2 * (py % 2 === 0 ? 1 : -1);
  }
  if (o.sniper) L.enemy("sniper", x + w / 2, groundY - height, { facing: side });
  return L;
}

/** Stepped ledges rising to the right (or left). */
export function climb(L, x, groundY, steps, o = {}) {
  const dir = o.dir ?? 1;
  const rise = o.rise ?? 2;
  const run = o.run ?? 5;
  let cy = groundY;
  let cx = x;
  for (let i = 0; i < steps; i += 1) {
    cy -= rise;
    L.block(cx, cy, run, groundY - cy);
    cx += dir * run;
  }
  return { x: cx, y: cy };
}

/** Sandbag trench: cover props and a dug-in gunner. */
export function trench(L, x0, x1, y, o = {}) {
  for (let x = x0; x < x1; x += o.every ?? 7) L.prop("sandbag", x, y);
  if (o.heavy) L.enemy("heavy", o.heavy, y, { patrol: false, facing: -1 });
  return L;
}

/** A row of collapsing bridge segments over a hazard. */
export function bridge(L, x0, x1, y) {
  L.hazard(x0, x1, y + 1, 3);
  for (let x = x0; x < x1; x += 1) L.prop("bridge", x, y + 0.5);
  return L;
}
