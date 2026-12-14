/** The campaign's thirty levels, built lazily and cached by id. */

import { CHAPTER_1 } from "./chapter-1.js";
import { CHAPTER_2 } from "./chapter-2.js";
import { CHAPTER_3 } from "./chapter-3.js";
import { CHAPTER_4 } from "./chapter-4.js";
import { CHAPTER_5 } from "./chapter-5.js";
import { CHAPTER_6 } from "./chapter-6.js";

const BUILDERS = [...CHAPTER_1, ...CHAPTER_2, ...CHAPTER_3, ...CHAPTER_4, ...CHAPTER_5, ...CHAPTER_6];
const cache = new Map();

export function getLevel(id) {
  if (cache.has(id)) return cache.get(id);
  const b = BUILDERS[id - 1];
  if (!b) return null;
  const def = b();
  cache.set(id, def);
  return def;
}

export const LEVEL_COUNT = BUILDERS.length;
export const levelIds = () => BUILDERS.map((_, i) => i + 1);
