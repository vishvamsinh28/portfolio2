/**
 * The track patterns, authored as tiny pictures. Every pattern is drawn
 * the way it will appear on screen — top of the strings is far ahead,
 * bottom arrives first — on an 8-column grid:
 *
 *   .  empty        o  coin (+1)      ~  slider barrier (sweeps sideways)
 *   #  crate        g  gold (+5)      =  laser beam span (timed)
 *   ^  spikes       d  diamond (+10)  ?  power-up slot (spawner decides)
 *                   *  star (+25)
 *
 * Pure data — the spawner in chunks.js stitches these together.
 * tier: unlocks over the run. calm: no hazards, used to reset the pulse.
 */

export const LIBRARY = [
  /* --- tier 0 — the on-ramp --------------------------------------- */
  {
    name: "warmup",
    tier: 0,
    weight: 1.4,
    calm: true,
    rows: ["...oo...", "........", "..o..o..", "........", "...oo..."],
  },
  {
    name: "first-gate",
    tier: 0,
    weight: 1.2,
    rows: ["...oo...", "........", "###...##", "........", "...oo..."],
  },
  {
    name: "shoulders",
    tier: 0,
    weight: 1,
    rows: ["...go...", "...oo...", "##....##", "....o...", "^^.....^"],
  },
  {
    name: "two-step",
    tier: 0,
    weight: 1,
    // Two free rows between the opposing half-walls — this pattern stays
    // in the pool at high speed, so the crossing needs the extra beat.
    rows: ["......o.", "####....", "...oo...", "........", "....####", ".o......"],
  },

  /* --- tier 1 — commit to a line ----------------------------------- */
  {
    name: "zigzag",
    tier: 1,
    weight: 1.3,
    // The coins trace the racing line through the weave.
    rows: [
      ".....oo.",
      "#####...",
      "....o...",
      "...#####",
      "...o....",
      "#####...",
      ".oo.....",
    ],
  },
  {
    name: "coin-snake",
    tier: 1,
    weight: 1,
    calm: true,
    rows: [
      "..o.....",
      "...o....",
      "....o...",
      ".....g..",
      "....o...",
      "...o....",
      "..o.....",
    ],
  },
  {
    name: "offset-gates",
    tier: 1,
    weight: 1.2,
    rows: ["..oo....", "##...###", "...o....", "....o...", "####...#", "....oo.."],
  },
  {
    name: "slider-intro",
    tier: 1,
    weight: 1.1,
    rows: ["o......o", "........", "...~....", "........", "o......o"],
  },
  {
    name: "fork",
    tier: 1,
    weight: 1.1,
    rows: [".o....d.", ".o...^^.", ".o......", "...##...", "...##..."],
  },
  {
    name: "pinch",
    tier: 1,
    weight: 1,
    rows: ["...gg...", "^^....^^", "........", "..o..o..", "^......."],
  },

  /* --- tier 2 — now it's a race ------------------------------------ */
  {
    name: "laser-gate",
    tier: 2,
    weight: 1.1,
    laser: true,
    // The beam leaves a safe shoulder; the gold pays you to cross it dark.
    rows: ["..g.....", "........", "=====...", "........", ".....oo."],
  },
  {
    name: "corridor",
    tier: 2,
    weight: 1.2,
    rows: [
      "...o....",
      "###..###",
      "###.o###",
      "###..###",
      "........",
      "....o...",
    ],
  },
  {
    name: "slalom",
    tier: 2,
    weight: 1.2,
    rows: [
      "......g.",
      "####....",
      ".....o..",
      "...####.",
      ".o......",
      ".####...",
      "..g.....",
    ],
  },
  {
    name: "risk-vault",
    tier: 2,
    weight: 1,
    // Safe coin lane on the left, a spike pocket on the right; the pocket
    // opens at col 5, pays a star + diamond, and lets you out the far side.
    rows: [
      ".o......",
      ".o.^^...",
      ".o.^d*..",
      ".o.^^.^^",
      ".o......",
    ],
  },
  {
    name: "twin-sliders",
    tier: 2,
    weight: 1,
    rows: ["...oo...", "..~.....", "........", ".....~..", "...oo..."],
  },
  {
    name: "rubble",
    tier: 2,
    weight: 1,
    rows: [
      "..o...o.",
      ".#..#...",
      "....o..#",
      "#..#....",
      ".o...#..",
    ],
  },

  /* --- tier 3 — danger food ----------------------------------------- */
  {
    name: "laser-stack",
    tier: 3,
    weight: 1,
    laser: true,
    // A weave: beam on the right, then the left, dark windows if you'd
    // rather run straight through.
    rows: [
      "...gg...",
      "===.....",
      "........",
      "..o..o..",
      "........",
      ".....===",
    ],
  },
  {
    name: "chaos",
    tier: 3,
    weight: 1.1,
    rows: [
      "....d...",
      "^^......",
      "....~...",
      "........",
      "###...##",
      ".o......",
    ],
  },
  {
    name: "gauntlet",
    tier: 3,
    weight: 1,
    rows: [
      "....g...",
      "##....##",
      "##.oo.##",
      "###..###",
      "........",
      "...~....",
    ],
  },
  {
    name: "jackpot-run",
    tier: 3,
    weight: 0.55,
    rows: [
      "...*....",
      "^^...^^^",
      "...g....",
      "....g...",
      "^^^...^^",
      "...o....",
    ],
  },
];

/** Breathers to fall back on when the streak rule fires. */
export const CALM = LIBRARY.filter((c) => c.calm);
