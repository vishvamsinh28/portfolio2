/**
 * Apple's dark-mode tint per project, cycled by index. Shared by the App
 * Store board and the /work pages so the two can never drift apart.
 */
export const TILE_COLORS = [
  "#0a84ff",
  "#30d158",
  "#ff9f0a",
  "#bf5af2",
  "#ff453a",
  "#5e5ce6",
];

export const tileColor = (index) => TILE_COLORS[index % TILE_COLORS.length];
