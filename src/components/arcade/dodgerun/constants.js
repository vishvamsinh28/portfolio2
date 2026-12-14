/**
 * Dodgerun's shared tuning table. Every number that decides how the game
 * *feels* lives here so the engine, the bots, and the renderer never
 * disagree — and so a tuning pass is one file, not a treasure hunt.
 * Pure data: this module must stay importable in Node for headless sims.
 */

/* --- the field ------------------------------------------------------ */

export const FIELD_W = 320; // logical px; also the pixel-art buffer width
export const COLS = 8; // chunk authoring grid
export const COL_W = FIELD_W / COLS;

/* --- runner physics ------------------------------------------------- */

export const PLAYER_R = 6; // collision circle
export const ACCEL = 1750; // toward held direction
export const FRICTION = 1500; // toward rest when input released
export const MAX_VX = 268;
export const TURN_BOOST = 1.65; // extra accel while reversing — snappy turns
export const BUMP_RESTITUTION = 0.55; // player-vs-player bounce
export const BUMP_STUN = 0.18; // seconds of mushy controls after a bump
export const HIT_INVULN = 1.5; // seconds of mercy after losing a life
export const HIT_KNOCK = 210; // sideways shove off an obstacle

/* --- surge: your position on the road is earned ---------------------- */

// Clean running builds forward ground (up the screen, first to any
// contested coin); a hit hurls you back down the screen and you claw
// your way up again. The runner is always visibly going somewhere.
export const SURGE_BUILD = 10; // u/s of forward creep while unharmed
export const SURGE_HIT = -36; // where a hit dumps you
export const SURGE_MIN = -44;
export const surgeCap = (mult) => 22 + mult * 3.5; // combos run hotter, further ahead
/** Shoulder contact needs actual proximity along the track — a runner
 *  half a screen ahead can't trade paint with the pack. */
export const BUMP_NEAR = 17;

/* --- scroll speed --------------------------------------------------- */

export const BASE_SPEED = 175;
export const MAX_SPEED = 400;
export const DANGER_SPEED_CAP = 440; // danger pushes past MAX, never past this
export const DANGER_SPEED_MULT = 1.14;
/** Seconds to close ~63% of the gap to max — the Subway Surfers shape:
 *  quick early gains, then an asymptotic glide that never crosses the cap. */
export const SPEED_TAU = 60;
/** Races plateau lower than solo: five runners jostling at solo's terminal
 *  velocity is a guaranteed field wipe long before the timer. */
export const MATCH_SPEED_CAP = 350;
export const MATCH_DANGER_CAP = 395;

/** Vertical space between authored rows grows with speed so reaction
 *  time shrinks smoothly instead of collapsing. */
export const rowGap = (speed) =>
  Math.min(Math.max(58 + speed * 0.155, 80), 128);

export const speedAt = (t, danger) => {
  const base =
    MAX_SPEED - (MAX_SPEED - BASE_SPEED) * Math.exp(-t / SPEED_TAU);
  return danger
    ? Math.min(base * DANGER_SPEED_MULT, DANGER_SPEED_CAP)
    : base;
};

/* --- match ---------------------------------------------------------- */

export const MATCH_LEN = 120; // vs-bots race length, seconds
export const DANGER_AT = 30; // seconds left when Danger Mode kicks in
// 3 · 2 · 1 · GO — the "3" is shown (and voiced) by the component at
// start, so the engine only announces 2, 1 and GO at whole-second marks.
export const COUNTDOWN = 3.05;

/* --- scoring -------------------------------------------------------- */

export const COIN_VALUE = { coin: 1, gold: 5, diamond: 10, star: 25 };
export const DIST_PER_POINT = 55; // survival drip: 1 pt per 55 u travelled
export const DANGER_COIN_MULT = 2;

/** Streak thresholds → multiplier. Getting hit resets the streak. */
export const COMBO_STEPS = [
  { at: 30, mult: 5 },
  { at: 20, mult: 4 },
  { at: 10, mult: 3 },
  { at: 5, mult: 2 },
];
export const comboMult = (streak) =>
  COMBO_STEPS.find((s) => streak >= s.at)?.mult ?? 1;

/* --- power-ups ------------------------------------------------------ */

export const POWER_TIME = { magnet: 8, double: 8, ghost: 5 }; // shield: until hit
export const MAGNET_RANGE = 78;
export const MAGNET_PULL = 560; // u/s² toward the runner

/* --- obstacles ------------------------------------------------------ */

export const BLOCK_H = 22;
export const SPIKE_H = 14;
export const SLIDER_H = 18;
export const LASER_H = 5;
/** Laser life cycle, seconds: dark → warning shimmer → lethal beam. */
export const LASER_CYCLE = { idle: 0.7, warn: 0.9, on: 0.55 };

/** Shrink hazard hitboxes a touch so near-misses stay near-misses. */
export const FORGIVE = 2.5;

/* --- players -------------------------------------------------------- */

export const MAX_RUNNERS = 5;
export const RUNNER_COLORS = [
  { key: "blue", body: "#4fa8ff", trim: "#bfe0ff" },
  { key: "red", body: "#ff5d5d", trim: "#ffc2c2" },
  { key: "green", body: "#43dd85", trim: "#b8f5d4" },
  { key: "gold", body: "#ffc93e", trim: "#ffe9b0" },
  { key: "violet", body: "#b78cff", trim: "#e2d2ff" },
];

export const BOT_NAMES = ["Dash", "Nova", "Pixel", "Zip", "Rook", "Juno"];

/** Reaction lag, aim error, bad-call rate and traffic sense per difficulty. */
export const BOT_DIFFS = {
  easy: {
    label: "Easy",
    blurb: "They trip over their own feet",
    react: 0.42,
    err: 30,
    mistake: 0.3,
    greed: 0.35,
    riskTaste: 0.15,
    crowd: 0.2,
  },
  normal: {
    label: "Normal",
    blurb: "A fair race",
    react: 0.26,
    err: 16,
    mistake: 0.12,
    greed: 0.7,
    riskTaste: 0.4,
    crowd: 0.8,
  },
  hard: {
    label: "Hard",
    blurb: "They want it more than you",
    react: 0.16,
    err: 8,
    mistake: 0.05,
    greed: 1,
    riskTaste: 0.65,
    crowd: 1.5,
  },
};
export const BOT_DIFF_ORDER = ["easy", "normal", "hard"];
