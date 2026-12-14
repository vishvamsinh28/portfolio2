/**
 * Accent per project, cycled by index — deep enough to carry white text,
 * at home in both Material You and Fluent. Shared by the store and the
 * /work pages so the two can never drift apart.
 */
export const TILE_COLORS = [
  "#1a73e8",
  "#188038",
  "#c26401",
  "#8430ce",
  "#c5221f",
  "#007b83",
];

export const tileColor = (index) => TILE_COLORS[index % TILE_COLORS.length];
