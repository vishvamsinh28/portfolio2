/**
 * Color math and the theme bands the world travels through: night indigo
 * → violet dusk → teal depths → ember city, with a crimson override for
 * Danger Mode. Everything downstream asks themeAt() and never hardcodes
 * a sky.
 */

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

export const BANDS = [
  { top: "#181c3f", bottom: "#090b1c", accent: "#5fb5ff", rail: "#37e5d7" },
  { top: "#261347", bottom: "#0d0719", accent: "#b78cff", rail: "#e08cff" },
  { top: "#0b2d28", bottom: "#041210", accent: "#4fe3c1", rail: "#7dffb0" },
  { top: "#331611", bottom: "#150806", accent: "#ff9d6f", rail: "#ffc93e" },
].map((b) => ({
  top: hexRgb(b.top),
  bottom: hexRgb(b.bottom),
  accent: hexRgb(b.accent),
  rail: hexRgb(b.rail),
}));

const DANGER_BAND = {
  top: hexRgb("#3c0f16"),
  bottom: hexRgb("#130508"),
  accent: hexRgb("#ff5d5d"),
  rail: hexRgb("#ff8c5c"),
};
const BAND_LEN = 2800;

export function themeAt(dist, dangerMix) {
  const band = dist / BAND_LEN;
  const i = Math.floor(band) % BANDS.length;
  const n = (i + 1) % BANDS.length;
  const frac = band - Math.floor(band);
  const t = frac < 0.72 ? 0 : (frac - 0.72) / 0.28;
  const a = BANDS[i];
  const b = BANDS[n];
  const mix = {
    top: mixRgb(a.top, b.top, t),
    bottom: mixRgb(a.bottom, b.bottom, t),
    accent: mixRgb(a.accent, b.accent, t),
    rail: mixRgb(a.rail, b.rail, t),
  };
  if (dangerMix <= 0) return mix;
  return {
    top: mixRgb(mix.top, DANGER_BAND.top, dangerMix),
    bottom: mixRgb(mix.bottom, DANGER_BAND.bottom, dangerMix),
    accent: mixRgb(mix.accent, DANGER_BAND.accent, dangerMix),
    rail: mixRgb(mix.rail, DANGER_BAND.rail, dangerMix),
  };
}

/** Deterministic hash noise for the environment props. */
export const hash = (n) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
