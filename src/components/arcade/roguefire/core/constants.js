/**
 * RogueFire's numbers. Everything here is a tunable the whole game reads;
 * units are pixels and seconds, the simulation runs on a fixed tick so
 * story, endless, co-op and warzone all step the same world the same way.
 */

export const TILE = 16;
export const DT = 1 / 60; // one simulation tick
export const VIEW_W = 480; // internal render buffer (16:9), the camera's size
export const VIEW_H = 270;

/* --- player physics ----------------------------------------------------- */

export const RUN_SPEED = 165;
export const GROUND_ACC = 3400; // full speed in a twentieth of a second; stops as fast
export const AIR_ACC = 2000;
export const GRAVITY = 1900; // heavy, snappy arcs
export const MAX_FALL = 640;
export const JUMP_V = 520; // ~4.4 tiles apex, 0.55 s in the air
export const JUMP_CUT = 0.4; // early release keeps this much upward speed
export const COYOTE = 0.12;
export const JUMP_BUFFER = 0.14;
export const CROUCH_SPEED = 0.45;
export const DASH_SPEED = 440;
export const DASH_T = 0.15;
export const DASH_CD = 0.5;
export const SLIDE_SPEED = 300;
export const SLIDE_T = 0.38;
export const DROP_T = 0.18; // ignoring one-way platforms after a drop-through
export const MELEE_T = 0.2;
export const MELEE_CD = 0.36;
export const MELEE_DMG = 28;
export const MELEE_RANGE = 22;
export const GRENADE_CD = 0.5;
export const SWAP_T = 0.22;
export const HURT_INV = 1.0; // i-frames after taking a hit
export const RESPAWN_T = 1.4;
export const DOWNED_T = 30; // co-op bleed-out
export const REVIVE_T = 2.0;
export const REVIVE_RANGE = 26;
export const PLAYER_W = 12;
export const PLAYER_H = 26;
export const PLAYER_CROUCH_H = 16;
export const BASE_HP = 100;
export const LIVES = 3;

/* --- aim directions: index into DIRS (0 = right, counter-clockwise) ------ */

export const DIRS = [
  [1, 0],
  [0.7071, -0.7071],
  [0, -1],
  [-0.7071, -0.7071],
  [-1, 0],
  [-0.7071, 0.7071],
  [0, 1],
  [0.7071, 0.7071],
];
export const AIM = { R: 0, UR: 1, U: 2, UL: 3, L: 4, DL: 5, D: 6, DR: 7 };

/* --- teams ------------------------------------------------------------- */

export const TEAM = { PLAYERS: 0, ENEMY: 1, ALPHA: 2, BRAVO: 3 };
export const hostile = (a, b) => a !== b;

/* --- tiles -------------------------------------------------------------- */

export const T = {
  EMPTY: 0,
  SOLID: 1,
  ONEWAY: 2,
  HAZARD: 3,
  BREAK: 4,
  BG: 6, // drawn behind, walks through
  FG: 7, // drawn in front (foliage, pipes), walks through
  CONV_L: 9,
  CONV_R: 10,
  GLASS: 11, // solid until shot; shatters
};
export const isSolidTile = (t) =>
  t === T.SOLID || t === T.BREAK || t === T.CONV_L || t === T.CONV_R || t === T.GLASS;
export const CONVEYOR_SPEED = 70;

/* --- scoring ------------------------------------------------------------ */

export const COMBO_WINDOW = 2.2;
export const COMBO_MAX = 8;
export const SCRAP_PER_KILL = 3;

/* --- pooling ------------------------------------------------------------ */

export const MAX_PROJECTILES = 512;
export const MAX_GRENADES = 48;
export const MAX_PICKUPS = 96;
