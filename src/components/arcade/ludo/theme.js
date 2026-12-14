/** Colours, names and the palette the whole game is painted with. */

export const SEAT_COLORS = {
  red: { key: "red", label: "Sindoor", hex: "#b5382b", light: "#d9614f", dark: "#7e2116", tint: "#e8b9ae", glow: "rgba(217,97,79,.75)" },
  green: { key: "green", label: "Mehndi", hex: "#3d7a52", light: "#63a074", dark: "#245236", tint: "#bdd6c1", glow: "rgba(99,160,116,.8)" },
  yellow: { key: "yellow", label: "Haldi", hex: "#d4a02a", light: "#ecc05a", dark: "#9a7015", tint: "#f0dda1", glow: "rgba(236,192,90,.85)" },
  blue: { key: "blue", label: "Neel", hex: "#2f5d8a", light: "#5482b0", dark: "#1d3d5e", tint: "#b7cadf", glow: "rgba(84,130,176,.8)" },
};

export const COLOR_ORDER = ["red", "green", "yellow", "blue"];

export const PALETTE = {
  woodDark: "#3b2112",
  wood: "#6b3f22",
  woodLight: "#9a6238",
  cream: "#eddcbb",
  creamLight: "#f7ecd5",
  creamDark: "#d9c298",
  ink: "#47301c",
  brass: "#c9a24a",
  brassLight: "#ead088",
  brassDark: "#8a6a24",
  table: "#1f120a",
};

/** The family around the table. */
export const AI_NAMES = ["Ba", "Dada", "Kaka", "Masi"];

export const colorOf = (key) => SEAT_COLORS[key] || SEAT_COLORS.red;
