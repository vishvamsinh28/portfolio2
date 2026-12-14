/**
 * Presentation state: particles (pooled), explosions, muzzle flashes,
 * arcs and beams, damage numbers, dash afterimages, sniper laser
 * telegraphs, ambient weather, screen shake (trauma-based) and hit-stop.
 * Fed by world events; knows nothing about game rules.
 */

import { AIM, DIRS } from "../core/constants.js";
import { createPool } from "../core/pool.js";
import { themeOf } from "../content/themes.js";
import { FONT, rgba } from "./sprites.js";
import { frames, img } from "./assets.js";

const MAX_PARTICLES = 1800;

export function createFx() {
  const particles = createPool(MAX_PARTICLES, () => ({
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    life: 0,
    max: 1,
    size: 2,
    color: "#fff",
    grav: 0,
    kind: "spark",
    drag: 1,
    rot: 0,
    alpha: 1,
  }));
  const rings = [];
  const flashes = [];
  const arcs = [];
  const floaters = [];
  const ghosts = [];
  const lasers = new Map();
  const lights = [];
  const anims = []; // sprite-sheet explosions from the downloaded packs
  const state = {
    trauma: 0,
    hitStop: 0,
    time: 0,
    flashScreen: 0,
    flashColor: "#fff",
    vignette: 0,
    shakeX: 0,
    shakeY: 0,
    slowmo: 0,
    kills: 0,
    comboPulse: 0,
  };
  let seed = 1;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const rf = (a, b) => a + rnd() * (b - a);

  const spawn = (n, fn) => {
    for (let i = 0; i < n; i += 1) {
      const p = particles.take();
      p.life = 0;
      p.max = 0.5;
      p.grav = 0;
      p.drag = 1;
      p.alpha = 1;
      p.kind = "spark";
      p.rot = 0;
      fn(p, i);
    }
  };

  const burst = (x, y, n, o) =>
    spawn(n, (p) => {
      const a = rf(0, Math.PI * 2);
      const s = rf(o.speed * 0.3, o.speed);
      p.x = x;
      p.y = y;
      p.vx = Math.cos(a) * s + (o.vx ?? 0);
      p.vy = Math.sin(a) * s + (o.vy ?? 0);
      p.max = rf(o.life * 0.5, o.life);
      p.size = rf(o.size * 0.5, o.size);
      p.color = Array.isArray(o.color)
        ? o.color[Math.floor(rnd() * o.color.length)]
        : o.color;
      p.grav = o.grav ?? 0;
      p.drag = o.drag ?? 1;
      p.kind = o.kind ?? "spark";
    });

  const smoke = (x, y, n, o = {}) =>
    spawn(n, (p) => {
      p.x = x + rf(-4, 4);
      p.y = y + rf(-4, 4);
      p.vx = rf(-20, 20) + (o.vx ?? 0);
      p.vy = rf(-40, -10);
      p.max = rf(0.5, 1.2) * (o.life ?? 1);
      p.size = rf(3, 6) * (o.size ?? 1);
      p.color = o.color ?? "#5a5a66";
      p.kind = "smoke";
      p.drag = 0.96;
    });

  const explosion = (x, y, r, big, kind) => {
    const n = big ? 34 : 18;
    if (kind === "plasma") {
      burst(x, y, 10, {
        speed: 80,
        life: 0.3,
        size: 3,
        color: ["#7cf5ff", "#ffffff"],
        drag: 0.9,
      });
      rings.push({
        x,
        y,
        r: 2,
        max: r,
        life: 0,
        dur: 0.22,
        color: "#7cf5ff",
        width: 2,
      });
      return;
    }
    if (kind === "emp") {
      rings.push({
        x,
        y,
        r: 2,
        max: r,
        life: 0,
        dur: 0.4,
        color: "#7cf5ff",
        width: 3,
      });
      rings.push({
        x,
        y,
        r: 2,
        max: r * 0.6,
        life: 0,
        dur: 0.3,
        color: "#ffffff",
        width: 2,
      });
      burst(x, y, 20, {
        speed: 120,
        life: 0.4,
        size: 2,
        color: ["#7cf5ff", "#ffffff", "#a8e8ff"],
        drag: 0.92,
      });
      return;
    }
    if (kind === "void") {
      rings.push({
        x,
        y,
        r: r,
        max: 2,
        life: 0,
        dur: 0.35,
        color: "#c58bff",
        width: 4,
        inward: true,
      });
      burst(x, y, 24, {
        speed: 160,
        life: 0.5,
        size: 3,
        color: ["#c58bff", "#ffffff", "#7a3aff"],
        drag: 0.9,
      });
      flashes.push({ x, y, r: r * 0.8, life: 0, dur: 0.18, color: "#c58bff" });
      return;
    }
    if (kind === "stomp") {
      rings.push({
        x,
        y: y,
        r: 4,
        max: r,
        life: 0,
        dur: 0.25,
        color: "#ffd23e",
        width: 3,
        flat: true,
      });
      burst(x, y, 14, {
        speed: 140,
        life: 0.5,
        size: 3,
        color: ["#8a7a5a", "#5a4a3a"],
        grav: 500,
        vy: -120,
      });
      return;
    }
    // The drawn fireball (JROB774's sheet) under the particle burst.
    const sheet = img("fx/explosion12");
    if (sheet)
      anims.push({
        x,
        y,
        life: 0,
        dur: big ? 0.5 : 0.4,
        kind: "sheet",
        size: Math.max(28, Math.round(r * 2.4)),
        frames: 12,
        sheet,
      });
    // Fireball core: fast bright then orange then smoke.
    burst(x, y, n, {
      speed: big ? 240 : 150,
      life: 0.5,
      size: big ? 6 : 4,
      color: ["#fff3a0", "#ffb347", "#ff6b35", "#ff9a3c"],
      drag: 0.9,
      kind: "fire",
    });
    burst(x, y, Math.round(n * 0.6), {
      speed: big ? 320 : 220,
      life: 0.7,
      size: 2,
      color: ["#ffd23e", "#ffffff"],
      grav: 500,
      drag: 0.98,
    });
    burst(x, y, Math.round(n * 0.4), {
      speed: 180,
      life: 0.9,
      size: 3,
      color: ["#3a3a44", "#5a5a66"],
      grav: 300,
      drag: 0.97,
      kind: "debris",
    });
    smoke(x, y, big ? 12 : 6, { size: big ? 1.8 : 1.2, life: 1.3 });
    rings.push({
      x,
      y,
      r: 4,
      max: r * 1.2,
      life: 0,
      dur: big ? 0.35 : 0.25,
      color: "#fff3a0",
      width: 3,
    });
    flashes.push({
      x,
      y,
      r: r * 1.1,
      life: 0,
      dur: big ? 0.16 : 0.1,
      color: "#ffffff",
    });
    lights.push({ x, y, r: r * 2.5, life: 0, dur: 0.4 });
    if (kind === "fire")
      burst(x, y, 12, {
        speed: 60,
        life: 1.5,
        size: 4,
        color: ["#ff6b35", "#ffb347"],
        kind: "fire",
        drag: 0.95,
        vy: -30,
      });
  };

  const muzzle = (x, y, aim, big, color) => {
    flashes.push({
      x,
      y,
      r: big ? 9 : 6,
      life: 0,
      dur: 0.06,
      color: "#fff3a0",
      aim,
      muzzle: true,
      col2: color,
    });
    lights.push({ x, y, r: big ? 60 : 40, life: 0, dur: 0.08 });
    const [dx, dy] = DIRS[aim ?? 0];
    burst(x, y, big ? 5 : 3, {
      speed: 140,
      life: 0.15,
      size: 2,
      color: ["#fff3a0", color ?? "#ffb347"],
      vx: dx * 80,
      vy: dy * 80,
      drag: 0.85,
    });
  };

  const floater = (x, y, text, color, o = {}) => {
    floaters.push({
      x: x + rf(-6, 6),
      y,
      text,
      color,
      life: 0,
      dur: o.dur ?? 0.8,
      big: !!o.big,
      vy: o.vy ?? -40,
    });
    if (floaters.length > 40) floaters.shift();
  };

  /* --- events → effects --------------------------------------------------- */

  const ingest = (events, world, localId) => {
    for (const ev of events) {
      switch (ev.type) {
        case "shot":
          muzzle(
            ev.x,
            ev.y,
            ev.aim,
            (ev.charge ?? 1) > 1 || ev.sfx === "shotgun" || ev.sfx === "cannon",
            ev.enemy ? "#ff6b6b" : undefined,
          );
          if (
            ev.pid === localId &&
            (ev.sfx === "shotgun" ||
              ev.sfx === "cannon" ||
              ev.sfx === "rocket" ||
              ev.sfx === "sniper")
          )
            state.trauma = Math.min(1, state.trauma + 0.18);
          break;
        case "hit":
          if (ev.tkind === "player") {
            burst(ev.x, ev.y, 6, {
              speed: 90,
              life: 0.3,
              size: 2,
              color: ["#ff6b6b", "#ffffff"],
            });
            break;
          }
          burst(ev.x, ev.y, ev.big ? 10 : 5, {
            speed: 120,
            life: 0.3,
            size: 2,
            color: ev.crit ? ["#ffd23e", "#ffffff"] : ["#ffffff", "#ffb347"],
            drag: 0.9,
          });
          if (ev.tkind !== "prop" && ev.dmg > 0)
            floater(
              ev.x,
              ev.y - 8,
              String(ev.dmg),
              ev.crit ? "#ffd23e" : "#ffffff",
              { big: ev.crit || ev.big },
            );
          if (ev.big) state.hitStop = Math.max(state.hitStop, 0.03);
          break;
        case "impact":
          if (ev.kind === "flame") break;
          burst(ev.x, ev.y, ev.big ? 6 : 3, {
            speed: 90,
            life: 0.25,
            size: 2,
            color: [ev.color ?? "#ffb347", "#ffffff"],
            vx: -ev.dir * 40,
            drag: 0.9,
          });
          break;
        case "ricochet":
          burst(ev.x, ev.y, 5, {
            speed: 110,
            life: 0.25,
            size: 2,
            color: [ev.color, "#ffffff"],
          });
          flashes.push({
            x: ev.x,
            y: ev.y,
            r: 5,
            life: 0,
            dur: 0.06,
            color: ev.color,
          });
          break;
        case "block":
          burst(ev.x, ev.y, 6, {
            speed: 120,
            life: 0.25,
            size: 2,
            color: ["#7cf5ff", "#ffffff"],
          });
          break;
        case "explosion":
          explosion(ev.x, ev.y, ev.r, ev.big, ev.kind);
          if (ev.kind !== "plasma")
            state.hitStop = Math.max(state.hitStop, ev.big ? 0.06 : 0.025);
          break;
        case "shake":
          state.trauma = Math.min(1, state.trauma + ev.amt * 0.7);
          break;
        case "kill":
          burst(ev.x, ev.y, 10, {
            speed: 150,
            life: 0.45,
            size: 2,
            color: ["#ffffff", "#ffd23e", "#ff6b35"],
            grav: 300,
            drag: 0.95,
          });
          if (ev.combo >= 2)
            floater(ev.x, ev.y - 18, `x${ev.combo}`, "#ffd23e", {
              big: ev.combo >= 4,
              dur: 0.9,
            });
          if (ev.elite)
            floater(ev.x, ev.y - 26, "ELITE DOWN", "#c58bff", {
              big: true,
              dur: 1.2,
            });
          state.hitStop = Math.max(state.hitStop, ev.big ? 0.08 : 0.035);
          state.comboPulse = 1;
          break;
        case "enemyDie":
          if (ev.robot) {
            const fr = frames("warped/enemy-explosion", 6);
            if (fr)
              anims.push({
                x: ev.x,
                y: ev.y,
                life: 0,
                dur: 0.45,
                kind: "frames",
                frames: fr,
                size: ev.big ? 64 : 40,
              });
            burst(ev.x, ev.y, 14, {
              speed: 160,
              life: 0.6,
              size: 3,
              color: ["#8a8a9a", "#4a4a5a", "#7cf5ff"],
              grav: 450,
              drag: 0.97,
              kind: "debris",
            });
            burst(ev.x, ev.y, 8, {
              speed: 80,
              life: 0.3,
              size: 2,
              color: ["#7cf5ff", "#ffffff"],
            });
          } else
            burst(ev.x, ev.y, 8, {
              speed: 120,
              life: 0.5,
              size: 3,
              color: ["#3a3a44", "#5a4a3a"],
              grav: 400,
              drag: 0.97,
              kind: "debris",
            });
          if (ev.big) state.trauma = Math.min(1, state.trauma + 0.5);
          break;
        case "propBreak": {
          burst(ev.x, ev.y, ev.big ? 20 : 12, {
            speed: 150,
            life: 0.6,
            size: 3,
            color: ["#8a6a3a", "#5a4a2a", "#c8c8d8"],
            grav: 500,
            drag: 0.97,
            kind: "debris",
          });
          smoke(ev.x, ev.y, 4);
          break;
        }
        case "tileBreak":
          burst(ev.x, ev.y, 12, {
            speed: 140,
            life: 0.6,
            size: 3,
            color: ev.glass
              ? ["#7cf5ff", "#ffffff"]
              : ["#6a5a4a", "#4a3a2a", "#8a7a6a"],
            grav: 500,
            drag: 0.97,
            kind: "debris",
          });
          state.trauma = Math.min(1, state.trauma + 0.15);
          break;
        case "playerHurt":
          if (ev.pid === localId) {
            state.trauma = Math.min(1, state.trauma + 0.35);
            state.flashScreen = 0.25;
            state.flashColor = "#ff3a3a";
            state.hitStop = Math.max(state.hitStop, 0.05);
          }
          floater(ev.x, ev.y - 10, `-${ev.dmg}`, "#ff6b6b", {
            big: ev.dmg >= 25,
          });
          break;
        case "playerDead":
          burst(ev.x, ev.y, 20, {
            speed: 180,
            life: 0.7,
            size: 3,
            color: ["#ffffff", "#ff6b6b", "#ffd23e"],
            grav: 300,
            drag: 0.96,
          });
          if (ev.pid === localId) {
            state.trauma = 1;
            state.flashScreen = 0.5;
            state.flashColor = "#ff3a3a";
            state.slowmo = 0.9;
          }
          break;
        case "respawn":
          rings.push({
            x: ev.x,
            y: ev.y - 12,
            r: 2,
            max: 40,
            life: 0,
            dur: 0.4,
            color: "#7cf5ff",
            width: 2,
          });
          burst(ev.x, ev.y - 12, 16, {
            speed: 100,
            life: 0.5,
            size: 2,
            color: ["#7cf5ff", "#ffffff"],
            drag: 0.9,
          });
          break;
        case "revive":
          rings.push({
            x: ev.x,
            y: ev.y,
            r: 2,
            max: 50,
            life: 0,
            dur: 0.5,
            color: "#43dd85",
            width: 2,
          });
          floater(ev.x, ev.y - 20, "REVIVED", "#43dd85", {
            big: true,
            dur: 1.2,
          });
          break;
        case "downed":
          floater(ev.x, ev.y - 20, "DOWN", "#ff6b6b", { big: true, dur: 1.4 });
          break;
        case "secondWind":
          rings.push({
            x: ev.x,
            y: ev.y,
            r: 2,
            max: 60,
            life: 0,
            dur: 0.5,
            color: "#ffd23e",
            width: 3,
          });
          floater(ev.x, ev.y - 22, "SECOND WIND", "#ffd23e", {
            big: true,
            dur: 1.4,
          });
          state.flashScreen = 0.3;
          state.flashColor = "#ffd23e";
          break;
        case "jump":
          burst(ev.x, ev.y, ev.double ? 8 : 4, {
            speed: 60,
            life: 0.3,
            size: 2,
            color: ev.double ? ["#7cf5ff", "#ffffff"] : ["#c8c8d8", "#8a8a9a"],
            vy: -20,
            drag: 0.9,
          });
          if (ev.double)
            rings.push({
              x: ev.x,
              y: ev.y,
              r: 2,
              max: 16,
              life: 0,
              dur: 0.2,
              color: "#7cf5ff",
              width: 2,
              flat: true,
            });
          break;
        case "land":
          if (ev.force > 0.35)
            burst(ev.x, ev.y, Math.round(4 + ev.force * 8), {
              speed: 70 + ev.force * 80,
              life: 0.35,
              size: 2,
              color: ["#c8c8d8", "#8a8a9a"],
              vy: -30,
              drag: 0.9,
            });
          if (ev.force > 0.8 && ev.pid === localId)
            state.trauma = Math.min(1, state.trauma + 0.15);
          break;
        case "dash":
          burst(ev.x, ev.y, 8, {
            speed: 90,
            life: 0.3,
            size: 2,
            color: ["#ffffff", "#7cf5ff"],
            vx: -ev.dir * 120,
            drag: 0.9,
          });
          ghosts.push({ pid: ev.pid, life: 0, dur: 0.22 });
          break;
        case "slide":
          burst(ev.x, ev.y, 6, {
            speed: 60,
            life: 0.3,
            size: 2,
            color: ["#c8c8d8", "#8a8a9a"],
            vy: -20,
          });
          break;
        case "melee":
          arcs.push({
            points: null,
            slash: { x: ev.x, y: ev.y, dir: ev.dir },
            life: 0,
            dur: 0.12,
            color: "#ffffff",
          });
          break;
        case "meleeHit":
          burst(ev.x, ev.y, 10, {
            speed: 160,
            life: 0.3,
            size: 2,
            color: ["#ffffff", "#ffd23e"],
          });
          state.hitStop = Math.max(state.hitStop, 0.05);
          state.trauma = Math.min(1, state.trauma + 0.25);
          break;
        case "slash":
          arcs.push({
            points: null,
            slash: { x: ev.x, y: ev.y, dir: ev.dir },
            life: 0,
            dur: 0.12,
            color: "#ff3a5a",
          });
          break;
        case "arc":
          arcs.push({
            points: ev.points,
            life: 0,
            dur: 0.14,
            color: ev.color ?? "#a8e8ff",
          });
          for (const pt of ev.points)
            burst(pt.x, pt.y, 3, {
              speed: 60,
              life: 0.2,
              size: 2,
              color: ["#a8e8ff", "#ffffff"],
            });
          break;
        case "burn":
          burst(ev.x, ev.y, 4, {
            speed: 40,
            life: 0.4,
            size: 3,
            color: ["#ff6b35", "#ffb347"],
            kind: "fire",
            vy: -40,
          });
          break;
        case "emp":
          rings.push({
            x: ev.x,
            y: ev.y,
            r: 2,
            max: 20,
            life: 0,
            dur: 0.3,
            color: "#7cf5ff",
            width: 2,
          });
          break;
        case "pickup":
          burst(ev.x, ev.y, 8, {
            speed: 80,
            life: 0.35,
            size: 2,
            color:
              ev.kind === "hp" || ev.kind === "hpBig"
                ? ["#43dd85", "#ffffff"]
                : ev.kind === "scrap"
                  ? ["#ffd23e", "#ffffff"]
                  : ["#7cf5ff", "#ffffff"],
            vy: -40,
            drag: 0.9,
          });
          if (ev.kind === "scrap")
            floater(ev.x, ev.y - 6, `+${ev.value}`, "#ffd23e");
          else if (ev.kind === "hp" || ev.kind === "hpBig")
            floater(ev.x, ev.y - 6, `+${ev.value} HP`, "#43dd85");
          else if (ev.kind === "weapon")
            floater(ev.x, ev.y - 10, String(ev.wid).toUpperCase(), "#ffe38a", {
              big: true,
              dur: 1.2,
            });
          else if (ev.kind === "intel")
            floater(ev.x, ev.y - 10, "INTEL", "#7cf5ff", {
              big: true,
              dur: 1.2,
            });
          else if (ev.kind === "gren")
            floater(ev.x, ev.y - 6, "+GRENADE", "#9dbf6b");
          else if (ev.kind === "ammo")
            floater(ev.x, ev.y - 6, "AMMO", "#ffe38a");
          else if (ev.kind === "armor")
            floater(ev.x, ev.y - 6, "+ARMOR", "#8ab8ff");
          break;
        case "checkpoint":
          rings.push({
            x: ev.x,
            y: ev.y - 14,
            r: 2,
            max: 48,
            life: 0,
            dur: 0.6,
            color: "#ffd23e",
            width: 2,
          });
          break;
        case "telegraph":
          if (ev.kind === "laser") lasers.set(ev.eid, { life: 0 });
          else
            flashes.push({
              x: ev.x,
              y: ev.y,
              r: 8,
              life: 0,
              dur: 0.25,
              color: ev.kind === "rocket" ? "#ff3a3a" : "#ff5ad9",
            });
          break;
        case "detect":
          floater(ev.x, ev.y - 6, "!", "#ff6b6b", {
            big: true,
            dur: 0.6,
            vy: -20,
          });
          break;
        case "bossPhase":
          state.flashScreen = 0.5;
          state.flashColor = "#ffffff";
          state.trauma = 1;
          state.hitStop = Math.max(state.hitStop, 0.12);
          rings.push({
            x: ev.x,
            y: ev.y,
            r: 2,
            max: 140,
            life: 0,
            dur: 0.6,
            color: "#ff3a3a",
            width: 4,
          });
          break;
        case "bossStart":
          state.trauma = 0.8;
          break;
        case "bossDead":
          state.trauma = 1;
          state.slowmo = 1.2;
          state.flashScreen = 0.6;
          state.flashColor = "#ffffff";
          break;
        case "partBreak":
          explosion(ev.x, ev.y, 30, true, "boom");
          floater(ev.x, ev.y - 10, "PART DESTROYED", "#ffd23e", {
            big: true,
            dur: 1.2,
          });
          break;
        case "grenadeThrow":
          break;
        case "collapse":
          state.trauma = Math.min(1, state.trauma + 0.5);
          burst(ev.x, ev.y, 10, {
            speed: 80,
            life: 0.5,
            size: 3,
            color: ["#8a6a3a", "#5a4a2a"],
            grav: 500,
            kind: "debris",
          });
          break;
        case "blink":
          burst(ev.x, ev.y, 12, {
            speed: 120,
            life: 0.3,
            size: 2,
            color: ["#7cf5ff", "#ffffff"],
            drag: 0.9,
          });
          if (!ev.out)
            rings.push({
              x: ev.x,
              y: ev.y,
              r: 2,
              max: 24,
              life: 0,
              dur: 0.25,
              color: "#7cf5ff",
              width: 2,
            });
          break;
        case "deploy":
          smoke(ev.x, ev.y, 5);
          break;
        case "rev":
          smoke(ev.x, ev.y, 2, { color: "#3a3a44" });
          break;
        case "wave":
          state.flashScreen = 0.2;
          state.flashColor = "#ff3a3a";
          break;
        case "levelClear":
          state.flashScreen = 0.4;
          state.flashColor = "#ffd23e";
          break;
        case "objective":
          break;
        case "secret":
          break;
        case "enemySpawn":
          if (ev.drop)
            burst(ev.x, ev.y, 6, {
              speed: 60,
              life: 0.4,
              size: 2,
              color: ["#ffffff", "#c8c8d8"],
              vy: 40,
            });
          break;
        case "spring":
          burst(ev.x, ev.y, 6, {
            speed: 80,
            life: 0.3,
            size: 2,
            color: ["#c8c8d8", "#ffffff"],
            vy: -60,
          });
          break;
        default:
          break;
      }
    }
  };

  /* --- per-frame ------------------------------------------------------------ */

  let ambientT = 0;
  const update = (dt, world, cam) => {
    for (let i = anims.length - 1; i >= 0; i -= 1) {
      anims[i].life += dt;
      if (anims[i].life >= anims[i].dur) anims.splice(i, 1);
    }
    state.time += dt;
    state.trauma = Math.max(0, state.trauma - dt * 1.8);
    state.flashScreen = Math.max(0, state.flashScreen - dt);
    state.slowmo = Math.max(0, state.slowmo - dt);
    state.comboPulse = Math.max(0, state.comboPulse - dt * 3);
    const shake = state.trauma * state.trauma * 7;
    state.shakeX = shake * (rnd() * 2 - 1);
    state.shakeY = shake * (rnd() * 2 - 1);
    const items = particles.items;
    for (let i = 0; i < items.length; i += 1) {
      const p = items[i];
      if (!p.active) continue;
      p.life += dt;
      if (p.life >= p.max) {
        particles.release(p);
        continue;
      }
      p.vy += p.grav * dt;
      p.vx *= p.drag;
      p.vy *= p.drag;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.kind === "smoke") {
        p.size += dt * 4;
        p.vy -= 20 * dt;
      }
      if (p.kind === "fire") p.size = Math.max(0.5, p.size - dt * 5);
    }
    for (const list of [rings, flashes, arcs, floaters, ghosts, lights]) {
      for (let i = list.length - 1; i >= 0; i -= 1) {
        list[i].life += dt;
        if (list[i].life >= list[i].dur) list.splice(i, 1);
      }
    }
    for (const [id, l] of lasers) {
      l.life += dt;
      const e = world?.enemies.find((x) => x.id === id);
      if (!e || e.dead || e.dying || e.state !== "wind") lasers.delete(id);
    }
    // Ambient weather from the theme.
    if (world && cam) {
      const theme = themeOf(world.theme);
      ambientT += dt;
      const rate =
        theme.ambient === "stars" ? 0 : theme.ambient === "sparks" ? 6 : 10;
      while (rate > 0 && ambientT > 1 / rate) {
        ambientT -= 1 / rate;
        spawn(1, (p) => {
          p.x = cam.x + rnd() * cam.w;
          p.y = cam.y - 4;
          p.kind = "ambient";
          p.max = rf(2, 4);
          if (theme.ambient === "leaves") {
            p.vx = rf(-30, 10);
            p.vy = rf(20, 45);
            p.size = 2;
            p.color = rnd() < 0.5 ? "#8fcf62" : "#c9a44b";
          } else if (theme.ambient === "embers") {
            p.y = cam.y + cam.h + 4;
            p.vx = rf(-15, 15);
            p.vy = rf(-50, -20);
            p.size = rf(1, 2);
            p.color = rnd() < 0.5 ? "#ff9a3c" : "#ffd23e";
          } else if (theme.ambient === "dust") {
            p.vx = rf(-8, 8);
            p.vy = rf(8, 20);
            p.size = 1;
            p.color = "#8a7a9a";
            p.alpha = 0.6;
          } else if (theme.ambient === "sparks") {
            p.vx = rf(-40, 40);
            p.vy = rf(30, 80);
            p.size = 1;
            p.color = "#7cf5ff";
            p.grav = 200;
            p.max = 1;
          } else if (theme.ambient === "ash") {
            p.vx = rf(-20, 20);
            p.vy = rf(12, 30);
            p.size = rf(1, 2);
            p.color = rnd() < 0.5 ? "#c8c8d8" : "#8a8a9a";
            p.alpha = 0.7;
          }
        });
      }
    }
  };

  /* --- drawing --------------------------------------------------------------- */

  const drawParticles = (g) => {
    const items = particles.items;
    for (let i = 0; i < items.length; i += 1) {
      const p = items[i];
      if (!p.active) continue;
      const t = p.life / p.max;
      let a = p.alpha;
      if (p.kind === "smoke") a = 0.35 * (1 - t);
      else if (p.kind === "ambient") a = p.alpha * (t < 0.1 ? t * 10 : 1);
      else if (t > 0.6) a = p.alpha * (1 - (t - 0.6) / 0.4);
      if (a <= 0.02) continue;
      g.globalAlpha = a;
      g.fillStyle = p.color;
      const s = Math.max(1, Math.round(p.size));
      g.fillRect(Math.round(p.x - s / 2), Math.round(p.y - s / 2), s, s);
    }
    g.globalAlpha = 1;
  };

  const drawFront = (g, world, cam) => {
    if (anims.length) {
      g.save();
      g.imageSmoothingEnabled = false;
      g.globalCompositeOperation = "lighter";
      for (const a of anims) {
        const t = Math.min(0.999, a.life / a.dur);
        if (a.kind === "sheet") {
          const f = Math.floor(t * a.frames);
          const fw = a.sheet.width / a.frames;
          const fh = a.sheet.height;
          g.drawImage(
            a.sheet,
            f * fw,
            0,
            fw,
            fh,
            Math.round(a.x - a.size / 2),
            Math.round(a.y - a.size / 2),
            a.size,
            a.size,
          );
        } else {
          const im = a.frames[Math.floor(t * a.frames.length)];
          const sc = a.size / Math.max(im.width, im.height);
          const w = Math.round(im.width * sc);
          const h = Math.round(im.height * sc);
          g.drawImage(
            im,
            Math.round(a.x - w / 2),
            Math.round(a.y - h / 2),
            w,
            h,
          );
        }
      }
      g.restore();
    }
    drawParticles(g);
    for (const r of rings) {
      const t = r.life / r.dur;
      const rad = r.inward
        ? r.r + (r.max - r.r) * t
        : r.r + (r.max - r.r) * Math.sqrt(t);
      g.globalAlpha = 1 - t;
      g.strokeStyle = r.color;
      g.lineWidth = r.width;
      g.beginPath();
      if (r.flat) g.ellipse(r.x, r.y, rad, rad * 0.35, 0, 0, Math.PI * 2);
      else g.arc(r.x, r.y, rad, 0, Math.PI * 2);
      g.stroke();
    }
    g.globalAlpha = 1;
    for (const f of flashes) {
      const t = f.life / f.dur;
      g.globalAlpha = 1 - t;
      g.fillStyle = f.color;
      if (f.muzzle) {
        const [dx, dy] = DIRS[f.aim ?? 0];
        g.save();
        g.translate(f.x, f.y);
        g.rotate(Math.atan2(dy, dx));
        g.fillRect(0, -f.r * 0.35, f.r * 1.6, f.r * 0.7);
        g.fillStyle = f.col2 ?? "#ffb347";
        g.fillRect(f.r * 0.4, -f.r * 0.2, f.r * 0.9, f.r * 0.4);
        g.restore();
      } else {
        g.beginPath();
        g.arc(f.x, f.y, f.r * (1 - t * 0.5), 0, Math.PI * 2);
        g.fill();
      }
    }
    g.globalAlpha = 1;
    for (const a of arcs) {
      const t = a.life / a.dur;
      g.globalAlpha = 1 - t;
      g.strokeStyle = a.color;
      g.lineWidth = 2;
      if (a.slash) {
        g.beginPath();
        g.arc(
          a.slash.x,
          a.slash.y,
          14 + t * 6,
          a.slash.dir > 0 ? -1.1 : Math.PI - 1.1,
          a.slash.dir > 0 ? 1.1 : Math.PI + 1.1,
        );
        g.stroke();
      } else if (a.points) {
        g.beginPath();
        for (let i = 0; i < a.points.length; i += 1) {
          const p = a.points[i];
          if (i === 0) g.moveTo(p.x, p.y);
          else {
            const q = a.points[i - 1];
            const segs = 4;
            for (let s = 1; s <= segs; s += 1) {
              const f = s / segs;
              const jx = s < segs ? (rnd() - 0.5) * 8 : 0;
              const jy = s < segs ? (rnd() - 0.5) * 8 : 0;
              g.lineTo(q.x + (p.x - q.x) * f + jx, q.y + (p.y - q.y) * f + jy);
            }
          }
        }
        g.stroke();
        g.lineWidth = 1;
        g.strokeStyle = "#ffffff";
        g.stroke();
      }
    }
    g.globalAlpha = 1;
    // Sniper laser telegraphs.
    if (world) {
      for (const [id, l] of lasers) {
        const e = world.enemies.find((x) => x.id === id);
        if (!e || !e.laserTo) continue;
        const t = Math.min(1, l.life / 1.0);
        g.globalAlpha = 0.35 + t * 0.5;
        g.strokeStyle = t > 0.85 ? "#ffffff" : "#ff3a3a";
        g.lineWidth = 1;
        g.beginPath();
        g.moveTo(e.x + e.w / 2, e.y + 9);
        g.lineTo(e.laserTo.x, e.laserTo.y);
        g.stroke();
      }
      g.globalAlpha = 1;
    }
    void cam;
  };

  const drawFloaters = (g) => {
    for (const f of floaters) {
      const t = f.life / f.dur;
      g.globalAlpha = t < 0.7 ? 1 : 1 - (t - 0.7) / 0.3;
      g.font = f.big ? `9px ${FONT.family}` : `7px ${FONT.family}`;
      g.textAlign = "center";
      g.fillStyle = "#0d0a14";
      const y = f.y + f.vy * t * (f.big ? 0.6 : 1);
      g.fillText(f.text, Math.round(f.x) + 1, Math.round(y) + 1);
      g.fillStyle = f.color;
      g.fillText(f.text, Math.round(f.x), Math.round(y));
    }
    g.globalAlpha = 1;
    g.textAlign = "left";
  };

  /** Darkness with holes for lights (underground levels, blackout events). */
  const drawLighting = (g, world, cam, bufW, bufH, lightCanvas) => {
    const dark = world.darkness ?? 0;
    if (dark <= 0.01) return;
    const lc = lightCanvas;
    const lg = lc.getContext("2d");
    lg.globalCompositeOperation = "source-over";
    lg.fillStyle = `rgba(2,2,8,${dark})`;
    lg.fillRect(0, 0, bufW, bufH);
    lg.globalCompositeOperation = "destination-out";
    const hole = (x, y, r, a = 1) => {
      const grad = lg.createRadialGradient(
        x - cam.x,
        y - cam.y,
        r * 0.2,
        x - cam.x,
        y - cam.y,
        r,
      );
      grad.addColorStop(0, `rgba(0,0,0,${a})`);
      grad.addColorStop(1, "rgba(0,0,0,0)");
      lg.fillStyle = grad;
      lg.fillRect(x - cam.x - r, y - cam.y - r, r * 2, r * 2);
    };
    for (const p of world.players)
      if (!p.dead) hole(p.x + p.w / 2, p.y + p.h / 2, 90);
    for (const l of lights) hole(l.x, l.y, l.r * (1 - l.life / l.dur));
    for (const pr of world.props)
      if (pr.def.light && !pr.dead)
        hole(pr.x + pr.w / 2, pr.y + 4, pr.def.light);
    for (const e of world.enemies)
      if (!e.dead && e.flash > 0) hole(e.x + e.w / 2, e.y + e.h / 2, 30, 0.6);
    world.projectiles.forEach((b) => hole(b.x, b.y, 14, 0.7));
    lg.globalCompositeOperation = "source-over";
    g.drawImage(lc, 0, 0);
  };

  return {
    state,
    particles,
    ghosts,
    ingest,
    update,
    drawFront,
    drawFloaters,
    drawLighting,
    burst,
    floater,
    smoke,
    explosion,
    reset() {
      particles.clear();
      rings.length = 0;
      flashes.length = 0;
      arcs.length = 0;
      floaters.length = 0;
      ghosts.length = 0;
      lights.length = 0;
      anims.length = 0;
      lasers.clear();
      state.trauma = 0;
      state.hitStop = 0;
      state.flashScreen = 0;
      state.slowmo = 0;
    },
    celebrate(cam) {
      for (let i = 0; i < 80; i += 1) {
        spawn(1, (p) => {
          p.x = cam.x + rnd() * cam.w;
          p.y = cam.y - 6;
          p.vx = rf(-30, 30);
          p.vy = rf(40, 120);
          p.max = rf(2, 4);
          p.size = rf(2, 4);
          p.color = ["#ffd23e", "#ff6b35", "#7cf5ff", "#43dd85", "#ff7ad9"][
            Math.floor(rnd() * 5)
          ];
          p.kind = "ambient";
          p.grav = 40;
        });
      }
    },
  };
}

export { AIM, rgba };
