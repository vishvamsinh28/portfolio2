/**
 * The kodi: four cowrie shells, thrown together. Count the shells that
 * land mouth-up — that's the move — except none up is the big one, an
 * eight. Everything about a throw is decided here so the engine, the AI
 * and the shell animation all agree on what a throw means.
 */

export const SHELL_COUNT = 4;

export const throwValue = (open, rules) => (open === 0 ? rules.zeroOpenValue : open);

/** Build a throw from the four shell faces (true = open). */
export function makeThrow(shells, rules) {
  const open = shells.reduce((n, s) => n + (s ? 1 : 0), 0);
  const value = throwValue(open, rules);
  return { shells, open, value, special: rules.specialThrows.includes(value) };
}

/** Throw the shells with the given random stream. */
export function rollShells(rng, rules) {
  const shells = [];
  for (let i = 0; i < SHELL_COUNT; i += 1) shells.push(rng.next() < rules.openProbability);
  return makeThrow(shells, rules);
}

const distributions = new Map();

/** Probability of each throw value, as a Map value → p (memoised per rules). */
export function throwDistribution(rules) {
  const key = `${rules.openProbability}|${rules.zeroOpenValue}`;
  if (distributions.has(key)) return distributions.get(key);
  const p = rules.openProbability;
  const choose = [1, 4, 6, 4, 1];
  const out = new Map();
  for (let k = 0; k <= SHELL_COUNT; k += 1) {
    const prob = choose[k] * p ** k * (1 - p) ** (SHELL_COUNT - k);
    const v = throwValue(k, rules);
    out.set(v, (out.get(v) || 0) + prob);
  }
  distributions.set(key, out);
  return out;
}

/** Gujarati numerals for the result readout. */
export const GUJARATI_DIGITS = { 1: "૧", 2: "૨", 3: "૩", 4: "૪", 8: "૮" };
