/**
 * Presentation state: particles, popups, rings, confetti, shake and the
 * per-runner motion springs — plus the mapping from engine events to all
 * of it. The engine never knows any of this exists.
 */

import { COIN_VALUE, FIELD_W } from "./constants.js";

export const createFx = () => ({
  particles: [], // world-space: {p, x, vx, vp, life, maxLife, color, size}
  popups: [], // {p, x, text, color, t, big}
  rings: [], // {p, x, r1, t, color}
  confetti: [], // screen-space celebration bits
  dips: new Map(), // pid → {y, vy} — impact flinch on top of surge motion
  surges: new Map(), // pid → displayed surge, eased toward the engine's
  dt: 1 / 60,
  shake: 0,
  flash: 0,
  goldFlash: 0,
  dangerPulse: 0,
  hitStop: 0,
});

const spray = (fx, p, x, n, color, speed = 90, gravity = false) => {
  for (let i = 0; i < n; i += 1) {
    const ang = Math.random() * Math.PI * 2;
    const v = speed * (0.4 + Math.random() * 0.9);
    fx.particles.push({
      p,
      x,
      vx: Math.cos(ang) * v,
      vp: Math.sin(ang) * v,
      life: 0.35 + Math.random() * 0.3,
      maxLife: 0.65,
      color,
      size: Math.random() < 0.3 ? 2 : 1,
      grav: gravity,
    });
  }
};

const dip = (fx, pid, impulse) => {
  const d = fx.dips.get(pid) ?? { y: 0, vy: 0 };
  d.vy += impulse;
  fx.dips.set(pid, d);
};

const COIN_COLORS = {
  coin: "#ffc93e",
  gold: "#ffd76a",
  diamond: "#54e8e0",
  star: "#fff2c0",
};

export const ingestEvents = (fx, sprites, events, world, humanId) => {
  for (const ev of events) {
    if (ev.type === "coin") {
      const rich = COIN_VALUE[ev.kind] >= 5;
      spray(fx, ev.p, ev.x, rich ? 10 : 4, COIN_COLORS[ev.kind], rich ? 120 : 70);
      if (ev.points >= 5 || rich) {
        fx.popups.push({
          p: ev.p,
          x: ev.x,
          text: `+${ev.points}`,
          color: COIN_COLORS[ev.kind],
          t: 0,
          big: ev.points >= 20,
        });
      }
      if (ev.kind === "star") fx.goldFlash = 1;
    } else if (ev.type === "combo" && ev.pid === humanId) {
      fx.popups.push({
        p: ev.p + 26,
        x: ev.x,
        text: `x${ev.mult}!`,
        color: "#ff9d3e",
        t: 0,
        big: true,
      });
      fx.rings.push({ p: ev.p, x: ev.x, r1: 34, t: 0, color: "#ff9d3e" });
    } else if (ev.type === "hit") {
      spray(fx, ev.p, ev.x, 16, "#ff8c7a", 150, true);
      spray(fx, ev.p, ev.x, 8, "#ffffff", 90, true);
      fx.rings.push({ p: ev.p, x: ev.x, r1: 44, t: 0, color: "#ff5d5d" });
      dip(fx, ev.pid, 120);
      if (ev.pid === humanId) {
        fx.shake = 1;
        fx.flash = 1;
        fx.hitStop = 0.055;
      } else {
        fx.shake = Math.max(fx.shake, 0.25);
      }
    } else if (ev.type === "shieldBreak") {
      spray(fx, ev.p, ev.x, 14, "#4fd7ff", 130);
      fx.rings.push({ p: ev.p, x: ev.x, r1: 40, t: 0, color: "#4fd7ff" });
      dip(fx, ev.pid, 70);
    } else if (ev.type === "eliminated") {
      spray(fx, ev.p, ev.x, 26, "#e8ecff", 190, true);
      fx.rings.push({ p: ev.p, x: ev.x, r1: 60, t: 0, color: "#ffffff" });
      if (ev.pid === humanId) {
        fx.shake = 1.3;
        fx.flash = 1;
        fx.hitStop = 0.09;
      }
    } else if (ev.type === "power") {
      spray(fx, ev.p, ev.x, 12, sprites.POWER_COLORS[ev.kind], 110);
      dip(fx, ev.pid, -32);
      if (ev.pid === humanId) {
        fx.rings.push({
          p: ev.p,
          x: ev.x,
          r1: 30,
          t: 0,
          color: sprites.POWER_COLORS[ev.kind],
        });
      }
    } else if (ev.type === "bump") {
      spray(fx, ev.p, ev.x, 5, "#ffffff", 80);
      const humanIn = world.players[humanId];
      if (humanIn && Math.abs(humanIn.x - ev.x) < 30) {
        fx.shake = Math.max(fx.shake, 0.3 * ev.force);
      }
    } else if (ev.type === "danger") {
      fx.dangerPulse = 1;
    } else if (ev.type === "go") {
      fx.rings.push({
        p: world.dist,
        x: FIELD_W / 2,
        r1: 90,
        t: 0,
        color: "#ffffff",
      });
    }
  }
};

export const updateFx = (fx, view, dt) => {
  fx.dt = dt;
  fx.shake = Math.max(0, fx.shake - dt * 3);
  fx.flash = Math.max(0, fx.flash - dt * 3.4);
  fx.goldFlash = Math.max(0, fx.goldFlash - dt * 2.2);
  fx.dangerPulse = Math.max(0, fx.dangerPulse - dt * 0.5);
  for (const d of fx.dips.values()) {
    d.y += d.vy * dt;
    d.vy += (-d.y * 90 - d.vy * 10) * dt;
  }
  fx.particles = fx.particles.filter((pt) => {
    pt.life -= dt;
    pt.x += pt.vx * dt;
    pt.p += pt.vp * dt;
    if (pt.grav) pt.vp -= 260 * dt;
    return pt.life > 0;
  });
  fx.popups = fx.popups.filter((pop) => {
    pop.t += dt * 1.15;
    return pop.t < 1;
  });
  fx.rings = fx.rings.filter((r) => {
    r.t += dt * 2.6;
    return r.t < 1;
  });
  fx.confetti = fx.confetti.filter((c) => {
    c.life -= dt;
    c.x += c.vx * dt;
    c.y += c.vy * dt;
    c.vy += 30 * dt;
    c.rot += c.vr * dt;
    return c.life > 0 && c.y < view.vh + 30;
  });
};

export const celebrateFx = (fx, view) => {
  for (let i = 0; i < 110; i += 1) {
    fx.confetti.push({
      x: Math.random() * view.vw,
      y: -20 - Math.random() * view.vh * 0.4,
      vx: (Math.random() - 0.5) * 60,
      vy: 60 + Math.random() * 120,
      rot: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 8,
      color: ["#ffc93e", "#4fa8ff", "#ff5d5d", "#43dd85", "#b78cff"][i % 5],
      life: 2.4 + Math.random() * 1.6,
    });
  }
};

/** A fresh match starts with a clean slate — no eased surge values,
 *  flinches or particles carried over from the previous run's track. */
export const resetFx = (fx) => {
  fx.particles.length = 0;
  fx.popups.length = 0;
  fx.rings.length = 0;
  fx.dips.clear();
  fx.surges.clear();
  fx.shake = 0;
  fx.flash = 0;
  fx.goldFlash = 0;
  fx.dangerPulse = 0;
  fx.hitStop = 0;
};
