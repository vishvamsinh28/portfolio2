/**
 * The shaft's mutable state and its particle systems: world factory,
 * reset, stars, hop puffs, wall sparks, the death shatter, the new-best
 * confetti, and the per-frame effects update. Functions mutate the world
 * they're handed; sounds and React stay in the component.
 */

import { BALL_R } from "./config";
import { spawnBars } from "./bars";

export const createWorld = () => ({
  vw: 0,
  vh: 0,
  fw: 0, // field size + origin, in css px
  fh: 0,
  fx: 0,
  fy: 0,
  framed: false,
  t: 0,
  ball: { x: 0, y: 0, vx: 0, vy: 0 },
  camY: 0,
  startCamY: 0,
  rise: 0,
  bars: [],
  nextBarY: 0,
  score: 0,
  milestoneT: 0,
  squash: 0,
  lastHop: { dir: 0, t: -9 },
  trail: [],
  particles: [],
  shards: [],
  rings: [],
  popups: [],
  streaks: [],
  stars: [],
  shake: 0,
  freeze: 0,
  dead: false,
  deathT: 0,
  overShown: false,
});

export const makeStars = (world) => {
  world.stars = Array.from({ length: 110 }, () => ({
    x: Math.random() * world.vw,
    y: Math.random() * 3000,
    par: Math.random() < 0.5 ? 0.12 : 0.3,
    r: 0.6 + Math.random() * 1.3,
    tw: 1 + Math.random() * 2.4,
    ph: Math.random() * Math.PI * 2,
  }));
};

export const resetWorld = (world, diff, onScore) => {
  world.ball = { x: world.fw / 2, y: 0, vx: 0, vy: 0 };
  world.camY = -world.fh * 0.62;
  world.startCamY = world.camY;
  world.rise = 0;
  world.bars = [];
  world.nextBarY = -200;
  world.score = 0;
  onScore(0);
  world.milestoneT = 0;
  world.squash = 0;
  world.lastHop = { dir: 0, t: -9 };
  world.trail = [];
  world.particles = [];
  world.shards = [];
  world.rings = [];
  world.popups = [];
  world.streaks = [];
  world.shake = 0;
  world.freeze = 0;
  world.dead = false;
  world.deathT = 0;
  world.overShown = false;
  spawnBars(world, diff);
};

export const puff = (world, x, y, dir) => {
  for (let i = 0; i < 5; i += 1) {
    world.particles.push({
      x,
      y,
      vx: -dir * (20 + Math.random() * 70) + (Math.random() * 40 - 20),
      vy: 60 + Math.random() * 110,
      life: 0.32,
      maxLife: 0.32,
      r: 1.8 + Math.random() * 2.4,
      white: true,
    });
  }
};

export const sparks = (world, x, y, dir) => {
  for (let i = 0; i < 7; i += 1) {
    world.particles.push({
      x,
      y,
      vx: dir * (60 + Math.random() * 180),
      vy: -80 + Math.random() * 160,
      life: 0.24 + Math.random() * 0.14,
      maxLife: 0.38,
      r: 1 + Math.random() * 1.6,
      white: false,
    });
  }
};

/** The death visuals: hit-stop, shake, shards and a shockwave ring. */
export const shatter = (world, reduceMotion) => {
  world.dead = true;
  world.deathT = 0;
  world.freeze = reduceMotion ? 0 : 0.085;
  world.shake = reduceMotion ? 0 : 1;
  for (let i = 0; i < 9; i += 1) {
    const angle = (i / 9) * Math.PI * 2 + Math.random() * 0.5;
    const speed = 160 + Math.random() * 300;
    world.shards.push({
      x: world.ball.x,
      y: world.ball.y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 90,
      rot: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 14,
      len: 5 + Math.random() * 8,
      life: 0.55 + Math.random() * 0.3,
      maxLife: 0.85,
    });
  }
  for (let i = 0; i < 18; i += 1) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 90 + Math.random() * 280;
    world.particles.push({
      x: world.ball.x,
      y: world.ball.y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 0.4 + Math.random() * 0.4,
      maxLife: 0.8,
      r: 1.6 + Math.random() * 2.6,
      white: Math.random() < 0.5,
    });
  }
  world.rings.push({ x: world.ball.x, y: world.ball.y, t: 0, max: 96 });
};

/** New-best confetti over the game-over shaft. */
export const celebrateBurst = (world) => {
  const cx = world.ball.x;
  for (let i = 0; i < 26; i += 1) {
    world.particles.push({
      x: cx + (Math.random() - 0.5) * 60,
      y: world.camY + world.fh * 0.3 + Math.random() * 40,
      vx: (Math.random() - 0.5) * 260,
      vy: -60 - Math.random() * 220,
      life: 0.7 + Math.random() * 0.5,
      maxLife: 1.2,
      r: 1.6 + Math.random() * 2.4,
      gold: Math.random() < 0.7,
      white: false,
    });
  }
};

export const updateFx = (world, dt) => {
  world.squash = Math.max(0, world.squash - dt * 6);
  world.milestoneT = Math.max(0, world.milestoneT - dt * 1.6);
  world.shake = Math.max(0, world.shake - dt * 2.6);
  for (const bar of world.bars) bar.flash = Math.max(0, bar.flash - dt * 2.6);
  world.particles = world.particles.filter((p) => {
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += (p.gold ? 260 : 500) * dt;
    return p.life > 0;
  });
  world.shards = world.shards.filter((s) => {
    s.life -= dt;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.vy += 700 * dt;
    s.rot += s.vr * dt;
    return s.life > 0;
  });
  world.rings = world.rings.filter((ring) => {
    ring.t += dt * 2.2;
    return ring.t < 1;
  });
  world.popups = world.popups.filter((pop) => {
    pop.t += dt * 1.4;
    return pop.t < 1;
  });
  if (!world.dead) {
    world.trail.push({ x: world.ball.x, y: world.ball.y });
    if (world.trail.length > 16) world.trail.shift();
  }
  // Wind streaks fade with the draft.
  const want = world.rise > 4 ? Math.round(world.rise / 9) : 0;
  while (world.streaks.length < want) {
    world.streaks.push({
      x: Math.random() * world.fw,
      y: world.camY + Math.random() * world.fh,
      len: 26 + Math.random() * 44,
      a: 0.04 + Math.random() * 0.07,
    });
  }
  if (world.streaks.length > want) world.streaks.length = want;
  for (const streak of world.streaks) {
    streak.y += (240 + world.rise * 3) * dt;
    if (streak.y > world.camY + world.fh + 60) {
      streak.y = world.camY - 60 - Math.random() * 80;
      streak.x = Math.random() * world.fw;
    }
  }
};

/** Keep the resized ball inside the (possibly narrower) field. */
export const clampBall = (world) => {
  world.ball.x = Math.min(Math.max(world.ball.x, BALL_R), world.fw - BALL_R);
};
