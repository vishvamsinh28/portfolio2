/**
 * The chapter bosses from Iron Territory onward: the Iron General, the
 * Excavator, the Custodian, General Dresk and the Sunspear core. Each
 * is a set of telegraphed attacks over the boss framework in bosses.js.
 */

import { TILE } from "../core/constants.js";
import { cx, cy } from "../core/math.js";
import { burst, dxTo, face, halt, hover, lobAt, shootAt, walk } from "./enemy-ai.js";
import { explode, hurt } from "./damage.js";
import { spawnShot } from "./projectiles.js";
import { registerBoss } from "./bosses.js";

const alive = (e, name) => e.parts.find((p) => p.name === name && !p.dead);
const partsAlive = (e) => e.parts.filter((p) => !p.dead).length;

function ramPlayers(world, e, dmg, dir) {
  for (const p of world.players) {
    if (p.dead || p.downed) continue;
    if (p.x < e.x + e.w && p.x + p.w > e.x && p.y < e.y + e.h && p.y + p.h > e.y + 4) {
      hurt(world, p, dmg * (world.enemyDmgMul ?? 1), { kind: "crush", x: cx(p), y: cy(p), dir, kb: 340, up: 200, src: e });
    }
  }
}

/** Rocks from the ceiling across the arena. */
function rockfall(world, e, n, o = {}) {
  const lock = world.cam.lock;
  const x0 = lock ? lock.x0 : world.cam.x;
  const x1 = lock ? lock.x1 : world.cam.x + world.cam.w;
  for (let i = 0; i < n; i += 1) {
    const x = x0 + 16 + world.rng.next() * (x1 - x0 - 32);
    spawnShot(world, { x, y: world.cam.y - 12 - i * 6, vx: world.rng.float(-15, 15), vy: 40, gravity: o.gravity ?? 520, team: e.team, dmg: (o.dmg ?? 22) * (world.enemyDmgMul ?? 1), kind: "bullet", size: o.size ?? 7, color: o.color ?? "#8a7a6a", range: 900, src: e, knock: 120, life: 4 });
  }
  world.emit({ type: "shake", amt: 0.4 });
  world.emit({ type: "rockfall", x: (x0 + x1) / 2, y: world.cam.y });
}

/* --- Chapter 2: Iron General ------------------------------------------------ */

registerBoss("ironGeneral", {
  name: "IRON GENERAL", title: "Foundry walker", w: 72, h: 80, hp: 2200, sprite: "ironGeneral", armoredWhileParts: true, robot: true,
  parts: [
    { name: "hammer", ox: -4, oy: 20, w: 20, h: 22, hp: 340, mult: 1 },
    { name: "cannon", ox: 56, oy: 22, w: 20, h: 18, hp: 300, mult: 1 },
    { name: "core", ox: 26, oy: 34, w: 20, h: 18, hp: 600, mult: 2 },
  ],
  phases: [
    { at: 1, attacks: ["slam", "cannon", "stomp", "drones"], interval: 0.9 },
    { at: 0.6, attacks: ["piston", "slam", "cannon", "stomp", "drones", "cannon"], interval: 0.7 },
    { at: 0.3, attacks: ["beam", "piston", "stomp", "slam", "beam"], interval: 0.5 },
  ],
  idle(world, e, t) {
    if (!t) return halt(e, 300);
    const d = dxTo(e, t);
    face(e, t);
    if (Math.abs(d) > 150) walk(e, Math.sign(d), 28, 200);
    else halt(e, 300);
  },
  onPhase(world, e, n) {
    world.emit({ type: "dialogue", id: n === 1 ? "l10-phase2" : "l10-phase3" });
  },
  attacks: {
    slam: {
      wind: 0.7, recover: 0.7, when: (w, e) => !!alive(e, "hammer"),
      run(world, e, t, at) {
        if (!e.hitDone && at > 0.05) {
          e.hitDone = true;
          const fx = cx(e) + e.facing * 44;
          explode(world, fx, e.y + e.h - 6, 62, 30 * (world.enemyDmgMul ?? 1), { team: e.team, src: e, fx: "stomp", kb: 300 });
          for (const dir of [-1, 1]) shootAt(world, e, null, "shell", { angle: dir > 0 ? 0 : Math.PI, oy: e.h - 8, ox: e.w * 0.5, speedMul: 0.55, sfx: "none" });
        }
        return at > 0.5;
      },
    },
    cannon: {
      wind: 0.5, recover: 0.5, when: (w, e) => !!alive(e, "cannon"),
      run(world, e, t, at) {
        if (!t) return true;
        face(e, t);
        if (burst(e, 6, 0.11, 9)) shootAt(world, e, t, "laser", { spread: 4, lead: 0.15, dx: e.facing * 28, oy: 30, ox: 0 });
        return at > 0.9;
      },
    },
    stomp: {
      wind: 0.6, recover: 0.8,
      start(world, e) {
        e.vy = -420;
        e.noGravity = false;
      },
      run(world, e, t, at) {
        if (at > 0.3 && e.onGround && !e.hitDone) {
          e.hitDone = true;
          explode(world, cx(e), e.y + e.h - 4, 90, 26 * (world.enemyDmgMul ?? 1), { team: e.team, src: e, fx: "stomp", kb: 320 });
          rockfall(world, e, 5, { dmg: 16, size: 6 });
          return true;
        }
        return at > 1.6;
      },
    },
    drones: {
      wind: 0.4, recover: 0.4, when: (w) => w.enemies.filter((x) => x.type === "drone" && !x.dead).length < 3,
      run(world, e, t, at) {
        if (e.ai < 2 && at >= e.ai * 0.25) {
          world.spawnEnemy("drone", cx(e) + (e.ai ? 30 : -30), e.y + 10, { awake: true, alert: true, wave: "boss" });
          e.ai += 1;
        }
        return at > 0.6;
      },
    },
    piston: {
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
        e.vx = e.chargeDir * 240;
        ramPlayers(world, e, 34, e.chargeDir);
        if (e.wallHit) {
          world.emit({ type: "shake", amt: 0.9 });
          rockfall(world, e, 4, { dmg: 16, size: 6 });
          return true;
        }
        return at > 1.4;
      },
      end(world, e) {
        e.vx = 0;
      },
    },
    beam: {
      wind: 1.0, recover: 0.8,
      run(world, e, t, at) {
        if (!t) return true;
        const n = 9;
        if (e.ai < n && at >= e.ai * 0.08) {
          const base = e.facing > 0 ? 0 : Math.PI;
          const ang = base + (e.facing > 0 ? -1 : 1) * (0.55 - (e.ai / (n - 1)) * 0.75);
          shootAt(world, e, null, "laser", { angle: ang, ox: e.w * 0.2, oy: 42, speedMul: 1.3, sfx: e.ai === 0 ? "elaser" : "none", range: 520 });
          e.ai += 1;
        }
        return at > 0.9;
      },
    },
  },
});

/* --- Chapter 3: The Excavator --------------------------------------------------- */

registerBoss("excavator", {
  name: "THE EXCAVATOR", title: "Deep-bore drill rig", w: 96, h: 60, hp: 2600, sprite: "excavator", armoredWhileParts: true, robot: true,
  parts: [
    { name: "drillL", ox: -6, oy: 26, w: 26, h: 20, hp: 360, mult: 1 },
    { name: "drillR", ox: 76, oy: 26, w: 26, h: 20, hp: 360, mult: 1 },
    { name: "cab", ox: 34, oy: 4, w: 28, h: 22, hp: 700, mult: 2 },
  ],
  phases: [
    { at: 1, attacks: ["charge", "rockfall", "cutter", "charge"], interval: 0.9 },
    { at: 0.6, attacks: ["grind", "charge", "rockfall", "cutter", "grind"], interval: 0.7 },
    { at: 0.3, attacks: ["collapse", "charge", "grind", "cutter"], interval: 0.55 },
  ],
  idle(world, e, t) {
    if (!t) return halt(e, 300);
    const d = dxTo(e, t);
    face(e, t);
    if (Math.abs(d) > 170) walk(e, Math.sign(d), 34, 200);
    else if (Math.abs(d) < 90) walk(e, -Math.sign(d), 30, 200);
    else halt(e, 300);
  },
  onPhase(world, e, n) {
    if (n === 1) world.emit({ type: "dialogue", id: "l15-phase2" });
  },
  attacks: {
    charge: {
      wind: 0.8, recover: 1.0,
      windTick(world, e, t) {
        halt(e, 400);
        if (t) face(e, t);
        if (((e.at * 60) | 0) % 5 === 0) world.emit({ type: "rev", x: cx(e) + e.facing * 40, y: e.y + e.h });
      },
      start(world, e, t) {
        e.chargeDir = t ? Math.sign(dxTo(e, t)) || 1 : e.facing;
        e.facing = e.chargeDir;
      },
      run(world, e, t, at) {
        e.vx = e.chargeDir * 300;
        ramPlayers(world, e, 36, e.chargeDir);
        if ((world.tick & 3) === 0) world.emit({ type: "dust", x: cx(e) - e.chargeDir * 40, y: e.y + e.h });
        if (e.wallHit) {
          world.emit({ type: "shake", amt: 1 });
          rockfall(world, e, 6);
          return true;
        }
        return at > 1.5;
      },
      end(world, e) {
        e.vx = 0;
      },
    },
    rockfall: {
      wind: 0.6, recover: 0.6,
      run(world, e, t, at) {
        if (e.ai < 3 && at >= e.ai * 0.35) {
          rockfall(world, e, 4 + e.phase);
          e.ai += 1;
        }
        return at > 1.2;
      },
    },
    cutter: {
      wind: 0.9, recover: 0.7,
      run(world, e, t, at) {
        if (e.ai < 10 && at >= e.ai * 0.06) {
          shootAt(world, e, null, "laser", { angle: e.facing > 0 ? 0 : Math.PI, ox: e.w * 0.5, oy: 14 + (e.ai % 2) * 22, speedMul: 1.5, sfx: e.ai === 0 ? "elaser" : "none", range: 560 });
          e.ai += 1;
        }
        return at > 0.8;
      },
    },
    grind: {
      wind: 0.5, recover: 0.6, when: (w, e) => !!(alive(e, "drillL") || alive(e, "drillR")),
      run(world, e, t, at) {
        halt(e, 400);
        if (burst(e, 12, 0.07, 9)) {
          const dir = world.rng.sign();
          shootAt(world, e, null, "pellet", { angle: (dir > 0 ? 0 : Math.PI) + world.rng.float(-0.9, 0.2) * (dir > 0 ? 1 : -1), ox: e.w * 0.45 * dir, dx: 0, oy: 34, sfx: "none", range: 300 });
        }
        return at > 1;
      },
    },
    collapse: {
      wind: 0.8, recover: 1,
      run(world, e, t, at) {
        if (e.ai < 4 && at >= e.ai * 0.4) {
          rockfall(world, e, 7, { dmg: 26, size: 9 });
          e.ai += 1;
        }
        return at > 1.8;
      },
    },
  },
});

/* --- Chapter 4: The Custodian ---------------------------------------------------- */

registerBoss("machine", {
  name: "CUSTODIAN", title: "SUNSPEAR defence intelligence", w: 64, h: 64, hp: 2400, sprite: "custodian", armoredWhileParts: true, robot: true, flying: true, noGravity: true,
  parts: [
    { name: "nodeA", ox: -10, oy: -8, w: 14, h: 14, hp: 240, mult: 1 },
    { name: "nodeB", ox: 60, oy: -8, w: 14, h: 14, hp: 240, mult: 1 },
    { name: "nodeC", ox: -10, oy: 58, w: 14, h: 14, hp: 240, mult: 1 },
    { name: "nodeD", ox: 60, oy: 58, w: 14, h: 14, hp: 240, mult: 1 },
    { name: "eye", ox: 22, oy: 22, w: 20, h: 20, hp: 900, mult: 2.5 },
  ],
  phases: [
    { at: 1, attacks: ["grid", "troopers", "orbs", "swarm"], interval: 0.9 },
    { at: 0.6, attacks: ["blink", "grid", "orbs", "troopers", "blink", "swarm"], interval: 0.7 },
    { at: 0.3, attacks: ["overload", "blink", "grid", "overload", "orbs"], interval: 0.5 },
  ],
  init(world, e) {
    e.flying = true;
    e.noGravity = true;
    e.homeY = e.y;
  },
  idle(world, e, t) {
    const lock = world.cam.lock;
    const mid = lock ? (lock.x0 + lock.x1) / 2 : world.cam.x + world.cam.w / 2;
    const tx = t ? cx(t) + (cx(t) < mid ? 90 : -90) : mid;
    hover(e, tx, world.cam.y + 90 + Math.sin(e.animT * 1.5) * 12, { maxV: 90, k: 2 });
  },
  onPhase(world, e, n) {
    world.emit({ type: "dialogue", id: n === 1 ? "l20-phase2" : "l20-phase3" });
  },
  attacks: {
    grid: {
      wind: 0.8, recover: 0.7,
      run(world, e, t, at) {
        const lock = world.cam.lock;
        const x0 = lock ? lock.x0 : world.cam.x;
        const x1 = lock ? lock.x1 : world.cam.x + world.cam.w;
        const n = 6;
        if (e.ai < n && at >= e.ai * 0.12) {
          const x = x0 + ((e.ai + (e.phase % 2 ? 0.5 : 0)) / n) * (x1 - x0) + 20;
          spawnShot(world, { x, y: world.cam.y - 8, vx: 0, vy: 260, team: e.team, dmg: 16 * (world.enemyDmgMul ?? 1), kind: "beam", size: 5, color: "#ff2f7a", range: 700, src: e, life: 3, knock: 80 });
          e.ai += 1;
        }
        return at > 1;
      },
    },
    troopers: {
      wind: 0.5, recover: 0.5, when: (w) => w.enemies.filter((x) => x.type === "teleporter" && !x.dead).length < 2,
      run(world, e, t, at) {
        if (e.ai < 2 && at >= e.ai * 0.3) {
          const fy = world.map.h * TILE - 64;
          world.spawnEnemy("teleporter", cx(e) + (e.ai ? 80 : -80), fy, { awake: true, alert: true, wave: "boss", spawnT: 0.3 });
          e.ai += 1;
        }
        return at > 0.7;
      },
    },
    orbs: {
      wind: 0.6, recover: 0.6,
      run(world, e, t, at) {
        if (!t) return true;
        if (e.ai < 5 && at >= e.ai * 0.18) {
          shootAt(world, e, t, "orb", { homing: 0.9, spread: 12, ox: 0, oy: 32, sfx: e.ai === 0 ? "orb" : "none", range: 560 });
          e.ai += 1;
        }
        return at > 1;
      },
    },
    swarm: {
      wind: 0.5, recover: 0.4, when: (w) => w.enemies.filter((x) => x.type === "drone" && !x.dead).length < 4,
      run(world, e, t, at) {
        if (e.ai < 3 && at >= e.ai * 0.2) {
          world.spawnEnemy("drone", cx(e) + (e.ai - 1) * 30, e.y + e.h, { awake: true, alert: true, wave: "boss" });
          e.ai += 1;
        }
        return at > 0.7;
      },
    },
    blink: {
      wind: 0.5, recover: 0.3,
      run(world, e, t, at) {
        if (!e.hitDone) {
          e.hitDone = true;
          const lock = world.cam.lock;
          const x0 = lock ? lock.x0 : world.cam.x;
          const x1 = lock ? lock.x1 : world.cam.x + world.cam.w;
          world.emit({ type: "blink", x: cx(e), y: cy(e), out: true });
          e.x = x0 + 40 + world.rng.next() * (x1 - x0 - 80 - e.w);
          e.y = world.cam.y + 40 + world.rng.next() * 80;
          world.emit({ type: "blink", x: cx(e), y: cy(e), out: false });
          if (t) for (let i = 0; i < 3; i += 1) shootAt(world, e, t, "bolt", { spread: 6, ox: 0, oy: 32, sfx: i === 0 ? "ebolt" : "none" });
        }
        return at > 0.3;
      },
    },
    overload: {
      wind: 0.9, recover: 0.9,
      run(world, e, t, at) {
        const n = 14;
        if (e.ai < n && at >= e.ai * 0.04) {
          shootAt(world, e, null, "bolt", { angle: (e.ai / n) * Math.PI * 2 + at, ox: 0, oy: 32, sfx: e.ai === 0 ? "elaser" : "none", range: 520 });
          e.ai += 1;
        }
        return at > 0.8;
      },
    },
  },
});

/* --- Chapter 5: General Dresk ---------------------------------------------------- */

registerBoss("general", {
  name: "GEN. HALVARD DRESK", title: "Command mech 'Bastion'", w: 60, h: 64, hp: 2800, sprite: "bastion", robot: true,
  parts: [
    { name: "jetpack", ox: -6, oy: 10, w: 16, h: 24, hp: 340, mult: 1.4 },
    { name: "cannon", ox: 50, oy: 6, w: 18, h: 18, hp: 360, mult: 1.2 },
  ],
  phases: [
    { at: 1, attacks: ["volley", "minigun", "leap", "volley"], interval: 0.8 },
    { at: 0.6, attacks: ["gunship", "leap", "minigun", "rain", "volley", "leap"], interval: 0.65 },
    { at: 0.3, attacks: ["charge", "minigun", "rockets", "leap", "charge", "rain"], interval: 0.45 },
  ],
  init(world, e) {
    e.calledShip = false;
  },
  idle(world, e, t) {
    if (!t) return halt(e, 300);
    const d = dxTo(e, t);
    face(e, t);
    if (Math.abs(d) > 180) walk(e, Math.sign(d), 40, 220);
    else if (Math.abs(d) < 80) walk(e, -Math.sign(d), 36, 220);
    else halt(e, 300);
  },
  onPhase(world, e, n) {
    world.emit({ type: "dialogue", id: n === 1 ? "l25-phase2" : "l25-phase3" });
  },
  attacks: {
    volley: {
      wind: 0.5, recover: 0.6, when: (w, e) => !!alive(e, "cannon"),
      run(world, e, t, at) {
        if (!t) return true;
        if (e.ai < 3 && at >= e.ai * 0.22) {
          shootAt(world, e, t, "shell", { arc: true, ox: 0, dx: e.facing * 26, oy: 10, sfx: "eshell" });
          e.ai += 1;
        }
        return at > 0.8;
      },
    },
    minigun: {
      wind: 0.45, recover: 0.5,
      run(world, e, t, at) {
        if (!t) return true;
        face(e, t);
        if (burst(e, 12, 0.07, 9)) shootAt(world, e, t, "heavy", { spread: 5, lead: 0.12, ox: e.w * 0.3, oy: 28, sfx: "eturret" });
        return at > 1;
      },
    },
    leap: {
      wind: 0.5, recover: 0.6, when: (w, e) => !!alive(e, "jetpack"),
      start(world, e, t) {
        e.vy = -480;
        e.leapX = t ? cx(t) : cx(e);
      },
      run(world, e, t, at) {
        // Steer over the player while airborne, then slam.
        if (!e.onGround) {
          e.vx = Math.max(-260, Math.min(260, (e.leapX - cx(e)) * 4));
          if (t && at > 0.2) e.leapX = cx(t);
          if ((world.tick & 3) === 0) world.emit({ type: "jet", x: cx(e) - e.facing * 10, y: e.y + 30 });
        } else if (at > 0.3 && !e.hitDone) {
          e.hitDone = true;
          e.vx = 0;
          explode(world, cx(e), e.y + e.h - 4, 66, 30 * (world.enemyDmgMul ?? 1), { team: e.team, src: e, fx: "stomp", kb: 320 });
          return true;
        }
        return at > 2;
      },
    },
    gunship: {
      wind: 0.6, recover: 0.4, when: (w, e) => !e.calledShip,
      run(world, e, t, at) {
        if (!e.calledShip) {
          e.calledShip = true;
          const h = world.spawnEnemy("heli", cx(e), world.cam.y + 40, { awake: true, alert: true, wave: "boss" });
          h.hp = Math.round(h.hp * 0.6);
          h.hpMax = h.hp;
          world.bossBars.push(h);
          world.emit({ type: "dialogue", id: "l25-gunship" });
        }
        return at > 0.4;
      },
    },
    rain: {
      wind: 0.6, recover: 0.8,
      run(world, e, t, at) {
        if (!t) return true;
        if (e.ai < 5 && at >= e.ai * 0.16) {
          lobAt(world, e, { x: cx(t) + world.rng.float(-70, 70) - 6, y: t.y, w: 12, h: 26, vx: 0, vy: 0 }, { fuse: 1.3, dmgMul: 0.75 });
          e.ai += 1;
        }
        return at > 1;
      },
    },
    charge: {
      wind: 0.6, recover: 0.8,
      windTick(world, e, t) {
        halt(e, 400);
        if (t) face(e, t);
      },
      start(world, e, t) {
        e.chargeDir = t ? Math.sign(dxTo(e, t)) || 1 : e.facing;
        e.facing = e.chargeDir;
      },
      run(world, e, t, at) {
        e.vx = e.chargeDir * 300;
        ramPlayers(world, e, 32, e.chargeDir);
        if (e.wallHit) {
          world.emit({ type: "shake", amt: 0.8 });
          return true;
        }
        return at > 1.1;
      },
      end(world, e) {
        e.vx = 0;
      },
    },
    rockets: {
      wind: 0.5, recover: 0.6,
      run(world, e, t, at) {
        if (!t) return true;
        if (e.ai < 3 && at >= e.ai * 0.2) {
          shootAt(world, e, t, "rocket", { homing: 1.6, ox: 0, dx: (e.ai - 1) * 14, oy: 6, angle: -Math.PI / 2 + (e.ai - 1) * 0.4, sfx: e.ai === 0 ? "erocket" : "none", range: 640 });
          e.ai += 1;
        }
        return at > 0.8;
      },
    },
  },
});

/* --- Chapter 6: Sunspear -------------------------------------------------------- */

registerBoss("sunspear", {
  name: "MARA SOL — SUNSPEAR", title: "The keystone", w: 80, h: 96, hp: 3600, sprite: "sunspear", armoredWhileParts: true, noGravity: true, flying: true, deathT: 4.5, score: 20000, scrap: 400,
  parts: [
    { name: "genA", ox: -12, oy: 10, w: 16, h: 16, hp: 340, mult: 1 },
    { name: "genB", ox: 76, oy: 10, w: 16, h: 16, hp: 340, mult: 1 },
    { name: "genC", ox: 32, oy: -14, w: 16, h: 16, hp: 340, mult: 1 },
    { name: "keystone", ox: 28, oy: 36, w: 24, h: 24, hp: 1400, mult: 2.2 },
  ],
  phases: [
    { at: 1, attacks: ["flare", "well", "phantoms", "beam"], interval: 0.9 },
    { at: 0.66, attacks: ["beam", "flare", "meteor", "well", "phantoms", "beam"], interval: 0.7 },
    { at: 0.33, attacks: ["lens", "blink", "meteor", "beam", "flare", "lens"], interval: 0.5 },
  ],
  init(world, e) {
    e.flying = true;
    e.noGravity = true;
  },
  idle(world, e, t) {
    const lock = world.cam.lock;
    const mid = lock ? (lock.x0 + lock.x1) / 2 : world.cam.x + world.cam.w / 2;
    hover(e, mid + Math.sin(e.animT * 0.7) * 60, world.cam.y + 70 + Math.sin(e.animT * 1.1) * 10, { maxV: 70, k: 1.6 });
    void t;
  },
  onPhase(world, e, n) {
    world.emit({ type: "dialogue", id: n === 1 ? "l30-phase" : "l30-phase3" });
    if (n === 2) world.emit({ type: "event", title: "STATION BREAKING UP", sub: "watch the sky" });
  },
  onDeath(world) {
    world.emit({ type: "dialogue", id: "l30-clear" });
  },
  attacks: {
    flare: {
      wind: 0.7, recover: 0.6,
      run(world, e, t, at) {
        const n = 16;
        if (e.ai < n && at >= e.ai * 0.035) {
          shootAt(world, e, null, "bolt", { angle: (e.ai / n) * Math.PI * 2 + e.phase * 0.2, ox: 0, oy: 48, sfx: e.ai === 0 ? "elaser" : "none", range: 560, speedMul: 0.8 });
          e.ai += 1;
        }
        return at > 0.8;
      },
    },
    well: {
      wind: 0.6, recover: 0.6,
      run(world, e, t, at) {
        if (!t) return true;
        if (!e.hitDone) {
          e.hitDone = true;
          shootAt(world, e, t, "orb", { homing: 0.6, ox: 0, oy: 48, sfx: "orb", range: 600, speedMul: 0.9 });
        }
        return at > 0.4;
      },
    },
    phantoms: {
      wind: 0.5, recover: 0.5, when: (w) => w.enemies.filter((x) => (x.type === "phantom" || x.type === "teleporter") && !x.dead).length < 3,
      run(world, e, t, at) {
        if (e.ai < 2 && at >= e.ai * 0.3) {
          const fy = world.map.h * TILE - 64;
          world.spawnEnemy(e.ai ? "phantom" : "teleporter", cx(e) + (e.ai ? 90 : -90), fy, { awake: true, alert: true, wave: "boss", spawnT: 0.3 });
          e.ai += 1;
        }
        return at > 0.7;
      },
    },
    beam: {
      wind: 1.2, recover: 0.8,
      windTick(world, e) {
        if (((e.at * 60) | 0) % 8 === 0) world.emit({ type: "telegraph", x: cx(e), y: e.y + 60, eid: e.id, kind: "beam" });
      },
      run(world, e, t, at) {
        const n = 14;
        if (e.ai < n && at >= e.ai * 0.05) {
          const ang = Math.PI / 2 + (e.facing > 0 ? 1 : -1) * (-1.1 + (e.ai / (n - 1)) * 2.2);
          shootAt(world, e, null, "laser", { angle: ang, ox: 0, oy: 60, speedMul: 1.6, sfx: e.ai === 0 ? "elaser" : "none", range: 700, dmgMul: 1.2 });
          e.ai += 1;
        }
        return at > 0.9;
      },
    },
    meteor: {
      wind: 0.6, recover: 0.7,
      run(world, e, t, at) {
        if (e.ai < 3 && at >= e.ai * 0.35) {
          rockfall(world, e, 5 + e.phase, { dmg: 24, size: 8, color: "#fff3a0" });
          e.ai += 1;
        }
        return at > 1.2;
      },
    },
    lens: {
      wind: 1.0, recover: 0.9,
      windTick(world, e, t) {
        if (t) {
          e.lensX = cx(t);
          if (((e.at * 60) | 0) % 6 === 0) world.emit({ type: "telegraph", x: e.lensX, y: world.map.h * TILE - 40, eid: e.id, kind: "lens" });
        }
      },
      run(world, e, t, at) {
        if (!e.hitDone) {
          e.hitDone = true;
          const fy = world.map.h * TILE - 40;
          explode(world, e.lensX ?? cx(e), fy, 80, 44 * (world.enemyDmgMul ?? 1), { team: e.team, src: e, big: true, fx: "boom" });
        }
        return at > 0.5;
      },
    },
    blink: {
      wind: 0.4, recover: 0.3,
      run(world, e, t, at) {
        if (!e.hitDone) {
          e.hitDone = true;
          const lock = world.cam.lock;
          const x0 = lock ? lock.x0 : world.cam.x;
          const x1 = lock ? lock.x1 : world.cam.x + world.cam.w;
          world.emit({ type: "blink", x: cx(e), y: cy(e), out: true });
          e.x = x0 + 40 + world.rng.next() * (x1 - x0 - 80 - e.w);
          world.emit({ type: "blink", x: cx(e), y: cy(e), out: false });
        }
        return at > 0.3;
      },
    },
  },
});

export const EXTRA_BOSSES = ["ironGeneral", "excavator", "machine", "general", "sunspear"];
export { partsAlive };
