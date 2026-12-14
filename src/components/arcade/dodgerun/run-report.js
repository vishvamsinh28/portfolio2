/**
 * Reading a finished (or running) match for the UI: the HUD snapshot,
 * the results sheet, and the localStorage bookkeeping for bests, races
 * and wins.
 */

import { KEYS, read } from "./keys.js";

const HUMAN = 0;

/** The 8Hz HUD mirror the loop hands to React. */
export function buildHud(world, mode) {
  const me = world.players[HUMAN];
  const powers = [];
  if (me.shield) powers.push({ kind: "shield", frac: 1 });
  if (me.magnetT > 0) powers.push({ kind: "magnet", frac: me.magnetT / 8 });
  if (me.doubleT > 0) powers.push({ kind: "double", frac: me.doubleT / 8 });
  if (me.ghostT > 0) powers.push({ kind: "ghost", frac: me.ghostT / 5 });
  const board =
    mode === "bots"
      ? [...world.players]
          .sort((a, b) => b.score - a.score)
          .map((p) => ({
            id: p.id,
            color: p.color.body,
            score: p.score,
            alive: p.alive,
            you: p.id === HUMAN,
          }))
      : [];
  return {
    score: me.score,
    mult: me.mult,
    lives: Math.max(me.lives, 0),
    time: world.duration != null ? Math.ceil(world.timeLeft) : null,
    dist: world.dist,
    danger: world.danger,
    spectating: !me.alive && world.phase === "run",
    powers,
    board,
  };
}

/** The results sheet, plus persistence: solo bests, race/win counters.
 *  Returns everything the results screen and the menu badges need. */
export function reportRun(world, mode) {
  const me = world.players[HUMAN];
  const ranked = [...world.players].sort((a, b) => b.score - a.score);
  const rank = ranked.indexOf(me) + 1;
  const won = mode === "bots" && rank === 1;

  let newBest = false;
  let best = read(KEYS.best);
  let wins = read(KEYS.wins);
  if (mode === "solo") {
    newBest = me.score > best && me.score > 0;
    if (newBest) {
      best = me.score;
      localStorage.setItem(KEYS.best, String(me.score));
    }
    if (world.dist > read(KEYS.bestDist)) {
      localStorage.setItem(KEYS.bestDist, String(Math.round(world.dist)));
    }
    if (me.bestCombo > read(KEYS.bestCombo)) {
      localStorage.setItem(KEYS.bestCombo, String(me.bestCombo));
    }
  } else {
    localStorage.setItem(KEYS.races, String(read(KEYS.races) + 1));
    if (won) {
      wins += 1;
      localStorage.setItem(KEYS.wins, String(wins));
    }
  }

  return {
    best,
    wins,
    results: {
      mode,
      rank,
      won,
      newBest,
      score: me.score,
      coins: me.coins,
      combo: me.bestCombo,
      dist: me.alive ? world.dist : me.distOut,
      lives: Math.max(me.lives, 0),
      board: ranked.map((p) => ({
        id: p.id,
        name: p.name,
        color: p.color.body,
        score: p.score,
        alive: p.alive,
        you: p.id === HUMAN,
      })),
    },
  };
}
