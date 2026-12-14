/**
 * Seeded randomness for Dodgerun. The track generator and the bots each
 * get their own stream, so a seed fully determines a course — the seam a
 * future online mode needs (send one number, everyone runs the same
 * track), and what makes headless sim runs reproducible.
 */

/** mulberry32 — tiny, fast, plenty random for an arcade game. */
export function makeRng(seed) {
  let a = seed >>> 0;
  const next = () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    range: (min, max) => min + next() * (max - min),
    int: (min, max) => Math.floor(min + next() * (max - min + 1)),
    chance: (p) => next() < p,
    pick: (arr) => arr[Math.floor(next() * arr.length)],
    /** Weighted pick over [{weight, ...}] entries. */
    weighted(entries) {
      let total = 0;
      for (const e of entries) total += e.weight;
      let roll = next() * total;
      for (const e of entries) {
        roll -= e.weight;
        if (roll <= 0) return e;
      }
      return entries[entries.length - 1];
    },
  };
}

export const randomSeed = () => (Math.random() * 0xffffffff) >>> 0;
