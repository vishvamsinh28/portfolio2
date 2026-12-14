/**
 * The six worlds of the campaign — palettes, parallax and tile styles
 * the renderer paints from, plus what each chapter's hazards and
 * ambience are. Endless mode cycles these too.
 */

export const THEMES = {
  jungle: {
    id: "jungle", name: "Verdance Valley", chapter: 1,
    sky: ["#08131f", "#153a45", "#2c6a5a"], sun: { x: 0.78, y: 0.22, color: "#ffd9a0", r: 14 },
    far: "#0d2a33", mid: "#0f3b36", near: "#0c2b25", fog: "rgba(20,70,70,0.35)",
    tile: { base: "#4a6b3a", dark: "#2e4626", light: "#6f9a4e", top: "#8fcf62", trim: "#c9a44b", mortar: "#243620" },
    style: "earth", hazard: "water", hazardColor: ["#1e6b8f", "#3ea0c8"], ambient: "leaves", accent: "#ffd23e", music: "jungle",
    props: "sandbags", light: 1,
  },
  industrial: {
    id: "industrial", name: "Iron Territory", chapter: 2,
    sky: ["#150f12", "#3a2622", "#6b3a2a"], sun: { x: 0.2, y: 0.3, color: "#ff8a4b", r: 18 },
    far: "#2a1c1e", mid: "#3b2626", near: "#2a1a1a", fog: "rgba(90,50,40,0.35)",
    tile: { base: "#5a5a66", dark: "#3a3a44", light: "#7c7c8c", top: "#9a9aae", trim: "#e0a030", mortar: "#2c2c34" },
    style: "metal", hazard: "steam", hazardColor: ["#c8c8d8", "#ffffff"], ambient: "embers", accent: "#ffa030", music: "industrial",
    props: "pipes", light: 0.9,
  },
  underground: {
    id: "underground", name: "The Underground", chapter: 3,
    sky: ["#050508", "#0d0b14", "#14101c"], sun: null,
    far: "#0d0a14", mid: "#17121f", near: "#0f0c16", fog: "rgba(30,20,50,0.4)",
    tile: { base: "#5c4a63", dark: "#3a2c40", light: "#7d6a84", top: "#9c88a4", trim: "#7cf5ff", mortar: "#2a1f2e" },
    style: "rock", hazard: "acid", hazardColor: ["#3aa64a", "#9bff6a"], ambient: "dust", accent: "#7cf5ff", music: "underground",
    props: "crystals", light: 0.45,
  },
  machine: {
    id: "machine", name: "The Machine", chapter: 4,
    sky: ["#04060f", "#0a1224", "#12203a"], sun: null,
    far: "#0a1020", mid: "#101a30", near: "#0a1226", fog: "rgba(30,60,120,0.3)",
    tile: { base: "#2f3a5a", dark: "#1c2338", light: "#4a587c", top: "#7cf5ff", trim: "#ff5ad9", mortar: "#141a2c" },
    style: "tech", hazard: "laser", hazardColor: ["#ff2f7a", "#ff8ab8"], ambient: "sparks", accent: "#7cf5ff", music: "machine",
    props: "panels", light: 0.85,
  },
  fortress: {
    id: "fortress", name: "Enemy Territory", chapter: 5,
    sky: ["#1a0d0d", "#4a1a14", "#8a3a1a"], sun: { x: 0.5, y: 0.35, color: "#ff5a3a", r: 22 },
    far: "#2c1614", mid: "#3d1e1a", near: "#2a1412", fog: "rgba(120,40,30,0.35)",
    tile: { base: "#6a6258", dark: "#453f38", light: "#8c8378", top: "#a8a094", trim: "#ff4a3a", mortar: "#2e2a24" },
    style: "concrete", hazard: "flame", hazardColor: ["#ff5a1a", "#ffd23e"], ambient: "ash", accent: "#ff5a3a", music: "fortress",
    props: "bunker", light: 0.95,
  },
  orbital: {
    id: "orbital", name: "Sunspear Station", chapter: 6,
    sky: ["#02030a", "#050818", "#0a0f2a"], sun: { x: 0.3, y: 0.3, color: "#fff3a0", r: 30, planet: true },
    far: "#070a1c", mid: "#0c1230", near: "#080c22", fog: "rgba(40,60,160,0.25)",
    tile: { base: "#4a5266", dark: "#2c3140", light: "#6c778e", top: "#c8d8ff", trim: "#fff3a0", mortar: "#1c2030" },
    style: "hull", hazard: "void", hazardColor: ["#3a2a8a", "#8a6aff"], ambient: "stars", accent: "#fff3a0", music: "orbital",
    props: "hull", light: 1,
  },
};

export const THEME_IDS = Object.keys(THEMES);
export const themeOf = (id) => THEMES[id] ?? THEMES.jungle;
