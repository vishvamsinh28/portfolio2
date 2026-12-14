/**
 * The Dodgerun simulation. Everyone auto-runs at the same scroll speed;
 * the whole game is where you stand. The engine owns the match clock,
 * spawning, culling and phases — the per-substep physics lives in
 * engine-step.js. It knows nothing about pixels, sound or React:
 * controllers (keys, touch, bots — one day a socket) feed it an axis per
 * runner; it answers with world state plus an event list the
 * presentation layer drains each frame.
 *
 * Pure module: the headless sim in Node runs this exact code.
 */

import {
  COUNTDOWN,
  DANGER_AT,
  DIST_PER_POINT,
  FIELD_W,
  MATCH_DANGER_CAP,
  MATCH_LEN,
  MATCH_SPEED_CAP,
  RUNNER_COLORS,
  SURGE_BUILD,
  speedAt,
  surgeCap,
} from "./constants.js";
import { createSpawner } from "./chunks.js";
import {
  bumpPlayers,
  collectables,
  collideHazards,
  movePlayer,
} from "./engine-step.js";
import { makeRng } from "./rng.js";

const STEP = 1 / 120;

/** Small fixed stagger per grid slot so a crowd reads as a crowd; the
 *  live forward/backward motion comes from each runner's surge. */
const ROW_OFFSETS = [0, -5, 5, -8, 8];

export function createMatch({
  seed,
  mode = "solo", // solo | bots
  players: playerSpecs,
  duration = mode === "solo" ? null : MATCH_LEN,
  viewAhead = 640,
}) {
  const spawner = createSpawner(seed);

  // Grid positions are dealt from the seed, not the roster: the center
  // start hoovers the opening coins and snowballs its multiplier, so no
  // slot may own it every match.
  const gridRng = makeRng(seed ^ 0x5bd1e995);
  const grid = playerSpecs.map((_, i) => i);
  for (let i = grid.length - 1; i > 0; i -= 1) {
    const j = gridRng.int(0, i);
    [grid[i], grid[j]] = [grid[j], grid[i]];
  }

  const players = playerSpecs.map((spec, slot) => ({
    id: slot,
    slot,
    kind: spec.kind, // human | bot
    name: spec.name,
    diff: spec.diff ?? null,
    color: RUNNER_COLORS[spec.colorIdx ?? slot],
    x: FIELD_W / 2 + (grid[slot] - (playerSpecs.length - 1) / 2) * 26,
    vx: 0,
    off: ROW_OFFSETS[grid[slot]],
    lives: 3,
    alive: true,
    inv: 0,
    stun: 0,
    surge: 0,
    streak: 0,
    mult: 1,
    score: 0,
    scoreFrac: 0,
    coins: 0,
    bestCombo: 1,
    shield: false,
    magnetT: 0,
    doubleT: 0,
    ghostT: 0,
    distOut: 0, // distance banked when eliminated
  }));

  const world = {
    seed,
    mode,
    duration,
    viewAhead,
    phase: "countdown", // countdown | run | over
    count: COUNTDOWN,
    t: 0, // animation clock — always ticks, drives sliders/lasers
    matchT: 0, // gameplay clock — starts at GO
    dist: 0,
    speed: speedAt(0, false),
    danger: false,
    timeLeft: duration,
    deadT: 0, // solo: beat between the last hit and the results
    obstacles: [],
    coins: [],
    powers: [],
    players,
    events: [],
    winner: null,
  };
  // The runners idle on a ready-made road during the countdown.
  world.runT = 0;
  spawner.fill(world, viewAhead + 80);

  const emit = (type, data) => world.events.push({ type, ...data });

  let tick = 0; // substep counter, used to rotate coin-tie priority

  const substep = (dt, inputs) => {
    world.dist += world.speed * dt;
    for (const pl of players) {
      if (!pl.alive) continue;
      pl.inv = Math.max(0, pl.inv - dt);
      pl.stun = Math.max(0, pl.stun - dt);
      for (const key of ["magnetT", "doubleT", "ghostT"]) {
        if (pl[key] > 0) {
          pl[key] -= dt;
          if (pl[key] <= 0) {
            pl[key] = 0;
            emit("powerEnd", { pid: pl.id, kind: key.slice(0, -1) });
          }
        }
      }
      // Clean running earns ground; hot combos hold a higher line.
      pl.surge = Math.min(pl.surge + SURGE_BUILD * dt, surgeCap(pl.mult));
      movePlayer(pl, inputs[pl.id] ?? 0, dt);
    }
    bumpPlayers(world, emit);
    // Rotate who shops first so shared-coin ties don't always favor the
    // same runner.
    tick += 1;
    for (let i = 0; i < players.length; i += 1) {
      const pl = players[(i + tick) % players.length];
      if (!pl.alive) continue;
      collideHazards(world, emit, pl);
      if (!pl.alive) continue;
      collectables(world, emit, pl, dt);
      // The survival drip: staying in the race is worth something.
      pl.scoreFrac += (world.speed * dt) / DIST_PER_POINT;
      if (pl.scoreFrac >= 1) {
        const whole = Math.floor(pl.scoreFrac);
        pl.scoreFrac -= whole;
        pl.score += whole;
      }
    }
  };

  const finish = () => {
    world.phase = "over";
    const ranked = [...players].sort((a, b) => b.score - a.score);
    world.winner = ranked[0];
    emit("finish", { winner: ranked[0].id });
  };

  /* --- the public step --------------------------------------------- */

  let acc = 0;

  const step = (dt, inputs = {}) => {
    world.t += dt;

    if (world.phase === "countdown") {
      const before = Math.ceil(world.count);
      world.count -= dt;
      const after = Math.ceil(world.count);
      if (after < before && after >= 0) {
        emit(after === 0 ? "go" : "countTick", { n: after });
      }
      if (world.count <= 0) world.phase = "run";
      return;
    }
    if (world.phase !== "run") return;

    world.matchT += dt;
    world.runT = world.matchT;
    if (world.duration != null) {
      world.timeLeft = Math.max(0, world.duration - world.matchT);
      if (!world.danger && world.timeLeft <= DANGER_AT && world.timeLeft > 0) {
        world.danger = true;
        emit("danger", {});
      }
      if (world.timeLeft <= 0) {
        finish();
        return;
      }
    }
    world.speed =
      mode === "bots"
        ? Math.min(
            speedAt(world.matchT, world.danger),
            world.danger ? MATCH_DANGER_CAP : MATCH_SPEED_CAP,
          )
        : speedAt(world.matchT, world.danger);

    const anyoneAlive = players.some((p) => p.alive);
    if (!anyoneAlive || (mode === "solo" && !players[0].alive)) {
      // A beat of falling debris before the verdict.
      world.deadT += dt;
      if (world.deadT > 0.85) finish();
      return;
    }

    acc += Math.min(dt, 0.05);
    while (acc >= STEP) {
      acc -= STEP;
      substep(STEP, inputs);
    }

    spawner.fill(world, world.dist + world.viewAhead + 80);
    // The wandering camera can show ~16% of the screen behind the pack,
    // so keep entities alive a beat longer before culling.
    const cut = world.dist - 150;
    world.obstacles = world.obstacles.filter((o) => o.p > cut);
    world.coins = world.coins.filter((c) => c.p > cut && !c.taken);
    world.powers = world.powers.filter((p) => p.p > cut && !p.taken);
  };

  /** Presentation drains events after each step; the sim never re-reads them. */
  const drain = () => {
    const out = world.events;
    world.events = [];
    return out;
  };

  /** Spectators can skip ahead; the standings freeze as they are. */
  const finishNow = () => {
    if (world.phase !== "over") finish();
  };

  return { world, step, drain, finishNow };
}
