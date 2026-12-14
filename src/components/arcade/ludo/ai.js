/**
 * The computer players. All three levels only ever pick from the
 * engine's legal-move list, so an illegal move is impossible by
 * construction. Easy mostly rolls dice of its own; Medium scores each
 * move on captures, safety, progress and getting pieces out; Hard plays
 * the move out and judges the whole board that results — every piece's
 * progress against the odds a rival lands on it next throw.
 */

import { HOME_STEP, ROUTE_RING, cell, cellAt, routeStepOf } from "./board.js";
import { applyMove, currentPlayer, passTurn, pieceById, throwKodi } from "./engine.js";
import { throwDistribution } from "./kodi.js";

export const AI_LEVELS = {
  easy: { key: "easy", label: "Easy", blurb: "Plays on instinct. Takes a capture when it sees one." },
  medium: { key: "medium", label: "Medium", blurb: "Weighs captures, safety and getting pieces out." },
  hard: { key: "hard", label: "Hard", blurb: "Reads the whole board and the odds of every rival throw." },
};

export const AI_LEVEL_ORDER = ["easy", "medium", "hard"];

/**
 * Probability that some rival lands on `cellId` on their next throw,
 * from `forPlayer`'s point of view. Safe cells and lanes are untouchable.
 * Each rival gets one throw; their pieces at distinct distances add up,
 * and the rivals combine as independent chances.
 */
export function cellThreat(state, cellId, forPlayer) {
  const c = cell(cellId);
  if (!c || c.kind !== "ring" || c.safe) return 0;
  const dist = throwDistribution(state.rules);
  let survive = 1;
  for (const q of state.players) {
    if (q.id === forPlayer) continue;
    const t = routeStepOf(q.seat, cellId);
    if (t < 0) continue;
    const seen = new Set();
    let p = 0;
    for (const pc of state.pieces) {
      if (pc.player !== q.id || pc.step < 0 || pc.step >= ROUTE_RING) continue;
      const d = t - pc.step;
      if (d > 0 && dist.has(d) && !seen.has(d)) {
        seen.add(d);
        p += dist.get(d);
      }
    }
    survive *= 1 - p;
  }
  return 1 - survive;
}

/** How much a piece standing on `cellId` menaces rivals ahead of it. */
function attackPotential(state, cellId, me) {
  const seat = state.players[me].seat;
  const t = routeStepOf(seat, cellId);
  if (t < 0) return 0;
  const dist = throwDistribution(state.rules);
  let total = 0;
  for (const pc of state.pieces) {
    if (pc.player === me || pc.step < 0 || pc.step >= ROUTE_RING) continue;
    const rc = cellAt(state.players[pc.player].seat, pc.step);
    if (cell(rc).safe) continue;
    const rt = routeStepOf(seat, rc);
    if (rt < 0) continue;
    const d = rt - t;
    if (d > 0 && dist.has(d)) total += dist.get(d) * (0.6 + (pc.step / HOME_STEP) * 0.8);
  }
  return total;
}

/** Medium's per-move heuristic. */
export function scoreMove(state, m) {
  const me = state.current;
  const seat = state.players[me].seat;
  const progress = m.to / HOME_STEP;
  const target = cell(m.cell);
  let s = 0;

  for (const id of m.captures) {
    const v = pieceById(state, id);
    s += 40 + (v.step / HOME_STEP) * 30;
  }
  if (m.type === "finish") s += 34;
  if (m.type === "enter") {
    s += 16;
    const out = state.pieces.filter((p) => p.player === me && p.step >= 0 && p.step < HOME_STEP);
    if (out.length === 0) s += 12;
    else if (out.length === 1) s += 4;
  }
  if (target.kind === "ring") {
    const threat = cellThreat(state, m.cell, me);
    s -= threat * (30 + 45 * progress);
    if (target.safe) s += 9;
  } else if (target.kind === "lane") {
    s += 8;
  }
  if (m.type === "move") {
    const from = cell(cellAt(seat, m.from));
    if (from.kind === "ring" && !from.safe) {
      s += cellThreat(state, from.id, me) * (26 + 45 * progress);
    } else if (from.safe && target.kind === "ring" && !target.safe) {
      s -= 4;
    }
  }
  s += attackPotential(state, m.cell, me) * 10;
  s += progress * 6;
  return s;
}

/** Hard's static evaluation of a whole position for `me`. */
export function evaluatePosition(state, me) {
  const rivals = state.players.length - 1;
  let total = 0;
  for (const q of state.players) {
    const weight = q.id === me ? 1 : -1 / rivals;
    let v = 0;
    for (const pc of state.pieces) {
      if (pc.player !== q.id) continue;
      if (pc.step === HOME_STEP) {
        v += 100;
        continue;
      }
      if (pc.step < 0) continue;
      const c = cell(cellAt(q.seat, pc.step));
      let pv = 12 + (pc.step / HOME_STEP) * 70;
      if (c.kind === "ring") {
        if (c.safe) pv += 4;
        else pv -= cellThreat(state, c.id, q.id) * (pv + 10);
      } else {
        pv += 6;
      }
      v += pv;
    }
    total += weight * v;
  }
  return total;
}

function easy(state, moves, rng) {
  if (rng.next() < 0.55) return rng.pick(moves);
  const capture = moves.filter((m) => m.captures.length > 0);
  if (capture.length) return rng.pick(capture);
  const finish = moves.filter((m) => m.type === "finish");
  if (finish.length) return rng.pick(finish);
  const enter = moves.filter((m) => m.type === "enter");
  if (enter.length) return rng.pick(enter);
  return rng.pick(moves);
}

function best(scored, rng, noise) {
  let top = null;
  for (const entry of scored) {
    const v = entry.score + rng.next() * noise;
    if (!top || v > top.v) top = { v, move: entry.move };
  }
  return top.move;
}

function medium(state, moves, rng) {
  return best(
    moves.map((move) => ({ move, score: scoreMove(state, move) })),
    rng,
    3,
  );
}

/** A stand-in throw of `value` for the lookahead (faces don't matter). */
function throwOf(value, rules) {
  const open = value === rules.zeroOpenValue ? 0 : value;
  return {
    shells: [true, true, true, true].map((_, i) => i < open),
    open,
    value,
    special: rules.specialThrows.includes(value),
  };
}

/**
 * Expected value of a position for `me` once whoever is on turn has
 * thrown and replied: every throw weighted by its odds, the mover
 * picking the reply that is best for them (which, after a bonus, is me
 * again — so an earned extra throw is valued for exactly what it does).
 */
function replyValue(state, me) {
  if (state.phase === "over") return state.winner === me ? 1000 : -1000;
  const dist = throwDistribution(state.rules);
  let expected = 0;
  for (const [value, p] of dist) {
    const { state: s1 } = throwKodi(state, throwOf(value, state.rules));
    let v;
    if (s1.moves.length === 0) {
      v = evaluatePosition(passTurn(s1).state, me);
    } else {
      const mover = s1.current;
      let bestOwn = -Infinity;
      v = -Infinity;
      for (const m of s1.moves) {
        const { state: s2 } = applyMove(s1, m);
        const own = s2.phase === "over" ? 1000 : evaluatePosition(s2, mover);
        if (own > bestOwn) {
          bestOwn = own;
          v = mover === me ? own : s2.phase === "over" ? -1000 : evaluatePosition(s2, me);
        }
      }
    }
    expected += p * v;
  }
  return expected;
}

function hard(state, moves, rng) {
  const me = currentPlayer(state).id;
  const scored = moves.map((move) => {
    const { state: after } = applyMove(state, move);
    return { move, score: replyValue(after, me) };
  });
  return best(scored, rng, 0.4);
}

/** Pick a move for the current (AI) player. Never returns an illegal move. */
export function chooseMove(state, level, rng) {
  const moves = state.moves;
  if (!moves || moves.length === 0) return null;
  if (moves.length === 1) return moves[0];
  if (level === "easy") return easy(state, moves, rng);
  if (level === "hard") return hard(state, moves, rng);
  return medium(state, moves, rng);
}
