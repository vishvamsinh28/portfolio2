/**
 * Dodgerun's pixel art, assembled. Every sprite is composed from
 * fillRects on a tiny offscreen canvas at 1:1 logical pixels, cached,
 * and blitted un-smoothed — the art ships inside the bundle, recolors
 * for free, and never blurs. The sheets live in their own modules; this
 * is the one object the renderer talks to.
 */

import { createCache, INK } from "./sprite-tools.js";
import { text, textWidth } from "./pixel-font.js";
import { createRunnerSprite } from "./runner-sprite.js";
import { createHazardSprites } from "./hazard-sprites.js";
import { createLootSprites, POWER_COLORS } from "./loot-sprites.js";

export function createSprites() {
  const cached = createCache();
  return {
    runner: createRunnerSprite(cached),
    ...createHazardSprites(cached),
    ...createLootSprites(cached),
    POWER_COLORS,
    text,
    textWidth,
    INK,
  };
}
