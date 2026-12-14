/**
 * TapTap's tuning table: difficulty curves, physics constants, the
 * altitude palette, and the post-run copy. Pure data and math — every
 * other module reads from here so a tuning pass is one file.
 */

export const BEST_KEY = "taptap-best";
export const MUTE_KEY = "taptap-muted";
export const DIFF_KEY = "taptap-difficulty";

/* --- difficulty ----------------------------------------------------- */

/**
 * Three curves over the same game. `medium` is the original tuning, so
 * scores set before difficulties existed still mean something; easy opens
 * the shaft up and delays every complication, hard does the opposite.
 * Best scores are kept per difficulty (medium keeps the original key).
 */
export const DIFFS = {
  easy: {
    label: "Easy",
    blurb: "Roomy shaft, gentle drift",
    bestKey: "taptap-best-easy",
    spacing: 1.24, // vertical room between ledges
    riseFrom: 9, // score where the draft starts pushing
    rise: 0.55, // and how hard it pushes
    len: 0.8, // ledge length
    midFrom: 20, // floating ledges unlock
    pairFrom: 36, // gap-in-the-middle ledges unlock
    moveFrom: 22, // ledges start drifting
    pairGap: 1.2, // wider gap to aim at
  },
  medium: {
    label: "Medium",
    blurb: "The original climb",
    bestKey: BEST_KEY,
    spacing: 1,
    riseFrom: 3,
    rise: 1,
    len: 1,
    midFrom: 10,
    pairFrom: 20,
    moveFrom: 8,
    pairGap: 1,
  },
  hard: {
    label: "Hard",
    blurb: "Tight, fast, unforgiving",
    bestKey: "taptap-best-hard",
    spacing: 0.88,
    riseFrom: 1,
    rise: 1.3,
    len: 1.12,
    midFrom: 4,
    pairFrom: 9,
    moveFrom: 3,
    pairGap: 0.88,
  },
};
export const DIFF_ORDER = ["easy", "medium", "hard"];

/* --- physics tuning ------------------------------------------------ */

export const G_RISE = 2350; // going up
export const G_APEX = 1750; // hang-time near the top of a hop
export const G_FALL = 3050; // coming down fast keeps taps meaningful
export const HOP_VX = 300;
export const HOP_VY = -690;
export const CHAIN_VX = 352; // same-direction double-tap reward
export const MAX_FALL = 1020;
export const BALL_R = 10;
export const BAR_T = 15;
export const FORGIVE = 3; // shrink ledge hitboxes so deaths never feel unfair
export const STEP = 1 / 120;

/** Vertical room between ledges: tightens as you climb, scaled by mode. */
export const barSpacing = (score, d) =>
  (170 - Math.min(score, 50) * 0.96) * d.spacing;
export const targetRise = (score, d) =>
  score < d.riseFrom ? 0 : Math.min(15 + score * 1.35, 92) * d.rise;

/* --- altitude palette ---------------------------------------------- */

export const hexRgb = (hex) => [
  parseInt(hex.slice(1, 3), 16),
  parseInt(hex.slice(3, 5), 16),
  parseInt(hex.slice(5, 7), 16),
];
export const mixRgb = (a, b, t) => [
  Math.round(a[0] + (b[0] - a[0]) * t),
  Math.round(a[1] + (b[1] - a[1]) * t),
  Math.round(a[2] + (b[2] - a[2]) * t),
];
export const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

/** Night → violet → deep teal → ember, cycling as you climb. */
export const BANDS = [
  { top: "#10142e", bottom: "#05060f", accent: "#7cc4ff" },
  { top: "#1d1136", bottom: "#0a0616", accent: "#b18cff" },
  { top: "#07241f", bottom: "#03100e", accent: "#4fe3c1" },
  { top: "#2a1410", bottom: "#140806", accent: "#ff9d6f" },
].map((band) => ({
  top: hexRgb(band.top),
  bottom: hexRgb(band.bottom),
  accent: hexRgb(band.accent),
}));
export const BAND_HEIGHT = 2600;

export const themeAt = (altitude) => {
  const band = Math.max(altitude, 0) / BAND_HEIGHT;
  const index = Math.floor(band) % BANDS.length;
  const next = (index + 1) % BANDS.length;
  const frac = band - Math.floor(band);
  // Dwell in a band, then cross-fade over the last 30% of it.
  const t = frac < 0.7 ? 0 : (frac - 0.7) / 0.3;
  const a = BANDS[index];
  const b = BANDS[next];
  return {
    top: mixRgb(a.top, b.top, t),
    bottom: mixRgb(a.bottom, b.bottom, t),
    accent: mixRgb(a.accent, b.accent, t),
  };
};

/* --- the post-run copy ---------------------------------------------- */

export const TIPS = [
  "Quick double-taps beat long waits.",
  "Hug the gap-side wall before you commit.",
  "Two taps the same way chain into a speed boost.",
  "Tinted ledges slide — time your pass.",
  "The draft picks up as you score. Keep climbing.",
];

/** The post-run verdict, from roast to reverence. */
export const RANKS = [
  { min: 100, color: "#ffd60a", text: "100+?! Go touch grass, legend." },
  { min: 75, color: "#b18cff", text: "75+. Physics is filing a complaint." },
  { min: 50, color: "#4fe3c1", text: "50?! The wind tells stories about you." },
  { min: 25, color: "#9cd2ff", text: "25+! Certified draft rider." },
  {
    min: 10,
    color: "rgba(255,255,255,0.72)",
    text: "Double digits. The ledges are mildly impressed.",
  },
  {
    min: 0,
    color: "rgba(255,255,255,0.55)",
    text: "lmao noob — couldn't even score 10.",
  },
];
