/**
 * The Ludo engine. Pure functions over a plain state object: hand it
 * a throw, ask it for the legal moves, apply one, and it hands back the
 * next state plus an event list the presentation layer turns into
 * animation and sound. It knows nothing about pixels, timers or React —
 * the UI never decides legality, and the headless sim in Node runs this
 * exact code.
 *
 * Lifecycle of a turn:
 *   phase "throw"  → throwKodi(state, throw)   → phase "move"
 *   phase "move"   → applyMove(state, move)    → "throw" (same player on a
 *                    or passTurn(state)           bonus, else the next)
 *   phase "over"   when a player brings every piece home — or, online,
 *                  when everyone else has been put out of the game.
 *
 * Online tables also use skipTurn (a player let the clock run out; the
 * Nth strike removes them) and removePlayer (a seat leaves for good:
 * its pieces come off the board and the turn order skips it).
 */

import { HOME_STEP, cell, cellAt, seatsFor } from "./board.js";
import { resolveRules } from "./rules.js";

export const COLOR_KEYS = ["red", "green", "yellow", "blue"];

const emptyStats = () => ({
  throws: 0,
  fours: 0,
  eights: 0,
  captures: 0,
  captured: 0,
  finished: 0,
  forfeits: 0,
  noMoves: 0,
  bonuses: 0,
  skips: 0,
});

/**
 * players: [{ name, color, kind: "human" | "ai", diff }] in turn order.
 * Seats are dealt clockwise; two players sit opposite each other.
 */
export function createGame({ players, rules: overrides, seed = 0 }) {
  const rules = resolveRules(overrides);
  const seats = seatsFor(players.length);
  const roster = players.map((p, i) => ({
    id: i,
    seat: seats[i],
    name: p.name || `Player ${i + 1}`,
    color: p.color || COLOR_KEYS[seats[i]],
    kind: p.kind === "ai" ? "ai" : "human",
    diff: p.diff || "medium",
    /** Online games: which browser owns this seat. */
    clientId: p.clientId ?? null,
    /** Out of the game: the seat is skipped and its pieces are off the board. */
    out: false,
    outReason: null, // "strikes" | "left" | "removed"

    /** Turns skipped by the clock; maxStrikes of them and the player is out. */
    strikes: 0,
  }));
  const pieces = [];
  for (const p of roster) {
    for (let k = 0; k < rules.piecesPerPlayer; k += 1) {
      pieces.push({
        id: `${p.id}-${k}`,
        player: p.id,
        index: k,
        step: k < rules.startingPiecesOut ? 0 : -1,
      });
    }
  }
  return {
    seed,
    rules,
    players: roster,
    pieces,
    current: 0,
    phase: "throw", // throw | move | over
    throw: null,
    forfeited: false,
    consecutiveSpecial: 0,
    moves: [],
    turn: 1,
    winner: null,
    winBy: null, // "home" | "forfeit" once the game is over
    stats: roster.map(emptyStats),
  };
}

/* --- queries --------------------------------------------------------- */

export const currentPlayer = (state) => state.players[state.current];

export const pieceById = (state, id) => state.pieces.find((p) => p.id === id);

export const piecesOf = (state, playerId) => state.pieces.filter((p) => p.player === playerId);

export const seatOf = (state, playerId) => state.players[playerId].seat;

/** The cell a piece stands on, or null in the base. */
export const pieceCell = (state, piece) => cellAt(seatOf(state, piece.player), piece.step);

/** Every piece standing on a cell. */
export const occupants = (state, cellId) =>
  state.pieces.filter((p) => p.step >= 0 && pieceCell(state, p) === cellId);

/** Players still in the game. */
export const activePlayers = (state) => state.players.filter((p) => !p.out);

/** The next seat in turn order that is still in the game. */
export const getNextPlayer = (state) => {
  const n = state.players.length;
  for (let k = 1; k <= n; k += 1) {
    const idx = (state.current + k) % n;
    if (!state.players[idx].out) return idx;
  }
  return state.current;
};

export function checkWinner(state) {
  const active = activePlayers(state);
  if (active.length === 1 && state.players.length > 1) return active[0].id;
  for (const p of active) {
    if (piecesOf(state, p.id).every((pc) => pc.step === HOME_STEP)) return p.id;
  }
  return null;
}

/** Progress summary per player: pieces home, on the board, in the base. */
export function progressOf(state, playerId) {
  const mine = piecesOf(state, playerId);
  return {
    home: mine.filter((p) => p.step === HOME_STEP).length,
    out: mine.filter((p) => p.step >= 0 && p.step < HOME_STEP).length,
    base: mine.filter((p) => p.step < 0).length,
    total: mine.length,
  };
}

/* --- legality ---------------------------------------------------------- */

function makeMove(state, piece, to, type) {
  const seat = seatOf(state, piece.player);
  const cellId = cellAt(seat, to);
  const target = cell(cellId);
  const rivals =
    target.kind === "ring" && !target.safe
      ? occupants(state, cellId).filter((o) => o.player !== piece.player)
      : [];
  if (state.rules.blocks && rivals.length >= 2) return null; // a block
  return {
    piece: piece.id,
    player: piece.player,
    from: piece.step,
    to,
    type, // enter | move | finish
    cell: cellId,
    captures: rivals.map((r) => r.id),
    safe: target.kind === "ring" && target.safe,
    lane: target.kind === "lane",
  };
}

/** Every legal move for the current player given the standing throw. */
export function getLegalMoves(state) {
  if (state.phase !== "move" || !state.throw || state.forfeited) return [];
  const { value } = state.throw;
  const me = currentPlayer(state);
  const { rules } = state;
  const moves = [];
  for (const piece of state.pieces) {
    if (piece.player !== me.id || piece.step === HOME_STEP) continue;
    if (piece.step < 0) {
      if (rules.entryThrows.includes(value)) {
        const m = makeMove(state, piece, 0, "enter");
        if (m) moves.push(m);
      }
      continue;
    }
    let to = piece.step + value;
    if (to > HOME_STEP) {
      if (rules.exactFinish) continue;
      to = HOME_STEP;
    }
    const m = makeMove(state, piece, to, to === HOME_STEP ? "finish" : "move");
    if (m) moves.push(m);
  }
  return moves;
}

/** The cells a move walks through, destination last (entering: just the start). */
export function previewPath(state, move) {
  const seat = seatOf(state, move.player);
  if (move.type === "enter") return [cellAt(seat, 0)];
  const cells = [];
  for (let s = move.from + 1; s <= move.to; s += 1) cells.push(cellAt(seat, s));
  return cells;
}

/* --- transitions ----------------------------------------------------- */

/** Record a throw. The state moves to "move" — with the legal moves, or
 *  none (no move / a forfeited third special) for the UI to announce
 *  before it calls passTurn. */
export function throwKodi(state, result) {
  if (state.phase !== "throw") throw new Error(`throwKodi in phase ${state.phase}`);
  const me = currentPlayer(state);
  const { rules } = state;
  const stats = state.stats.map((s) => ({ ...s }));
  const mine = stats[me.id];
  mine.throws += 1;
  if (result.value === 4) mine.fours += 1;
  if (result.value === 8) mine.eights += 1;
  const consecutive = result.special ? state.consecutiveSpecial + 1 : 0;
  const events = [
    { type: "throw", player: me.id, shells: result.shells, value: result.value, special: result.special, consecutive },
  ];
  const forfeited =
    result.special && rules.maxConsecutiveSpecial > 0 && consecutive >= rules.maxConsecutiveSpecial;
  let next = {
    ...state,
    stats,
    throw: result,
    consecutiveSpecial: forfeited ? 0 : consecutive,
    forfeited,
    phase: "move",
    moves: [],
  };
  if (forfeited) {
    mine.forfeits += 1;
    events.push({ type: "forfeit", player: me.id, count: consecutive });
    return { state: next, events };
  }
  next.moves = getLegalMoves(next);
  if (next.moves.length === 0) {
    mine.noMoves += 1;
    events.push({ type: "noMoves", player: me.id, value: result.value });
  }
  return { state: next, events };
}

function advance(state, bonus, events) {
  const stats = state.stats;
  if (bonus.length > 0) {
    stats[state.current].bonuses += 1;
    events.push({ type: "bonus", player: state.current, reasons: bonus });
    return {
      state: { ...state, phase: "throw", throw: null, forfeited: false, moves: [] },
      events,
    };
  }
  const current = getNextPlayer(state);
  events.push({ type: "turn", player: current, turn: state.turn + 1 });
  return {
    state: {
      ...state,
      current,
      phase: "throw",
      throw: null,
      forfeited: false,
      moves: [],
      consecutiveSpecial: 0,
      turn: state.turn + 1,
    },
    events,
  };
}

/** Move a piece. Resolves captures, safe landings, finishing, the
 *  bonus-turn rules and the win check, and hands the turn on. */
export function applyMove(state, move) {
  if (state.phase !== "move") throw new Error(`applyMove in phase ${state.phase}`);
  const legal = state.moves.find((m) => m.piece === move.piece && m.to === move.to);
  if (!legal) throw new Error(`Illegal move ${move.piece} → ${move.to}`);
  const me = currentPlayer(state);
  const { rules } = state;
  const stats = state.stats.map((s) => ({ ...s }));
  const events = [];
  const path = previewPath(state, legal);

  const pieces = state.pieces.map((pc) => {
    if (pc.id === legal.piece) return { ...pc, step: legal.to };
    if (legal.captures.includes(pc.id)) return { ...pc, step: -1 };
    return pc;
  });

  if (legal.type === "enter") {
    events.push({ type: "enter", player: me.id, piece: legal.piece, cell: legal.cell });
  } else {
    events.push({
      type: "move",
      player: me.id,
      piece: legal.piece,
      from: legal.from,
      to: legal.to,
      path,
      value: state.throw.value,
    });
  }

  const bonus = [];
  if (state.throw.special && rules.bonusOnSpecial) bonus.push("special");

  if (legal.captures.length > 0) {
    const victims = legal.captures.map((id) => {
      const v = pieceById(state, id);
      stats[v.player].captured += 1;
      return { piece: id, player: v.player, step: v.step };
    });
    stats[me.id].captures += victims.length;
    events.push({ type: "capture", player: me.id, piece: legal.piece, cell: legal.cell, victims });
    if (rules.bonusOnCapture) bonus.push("capture");
  } else if (legal.safe && legal.type === "move") {
    events.push({ type: "safe", player: me.id, piece: legal.piece, cell: legal.cell });
  }

  if (legal.type === "finish") {
    stats[me.id].finished += 1;
    events.push({ type: "finish", player: me.id, piece: legal.piece });
    if (rules.bonusOnFinish) bonus.push("finish");
  }

  const next = { ...state, pieces, stats, moves: [] };
  const winner = checkWinner(next);
  if (winner != null) {
    events.push({ type: "win", player: winner, by: "home" });
    return {
      state: { ...next, phase: "over", winner, winBy: "home", throw: null, forfeited: false },
      events,
    };
  }
  return advance(next, bonus, events);
}

/** No move (or a forfeit): hand the turn on, honouring the bonus a
 *  special throw still earns when it wasn't the forfeiting one. */
export function passTurn(state) {
  if (state.phase !== "move") throw new Error(`passTurn in phase ${state.phase}`);
  const bonus =
    !state.forfeited && state.throw?.special && state.rules.bonusOnSpecial ? ["special"] : [];
  return advance({ ...state, stats: state.stats.map((s) => ({ ...s })) }, bonus, []);
}

/** Hand the turn on with no bonus at all: after a skipped turn, or when
 *  the player on turn has just been removed. */
function handOn(state, events) {
  const current = getNextPlayer(state);
  events.push({ type: "turn", player: current, turn: state.turn + 1 });
  return {
    state: {
      ...state,
      current,
      phase: "throw",
      throw: null,
      forfeited: false,
      moves: [],
      consecutiveSpecial: 0,
      turn: state.turn + 1,
    },
    events,
  };
}

/** Online: the player on turn let the clock run out. That's a strike
 *  and the turn passes with nothing earned — a standing throw is
 *  wasted — and the last allowed strike puts the player out. */
export function skipTurn(state) {
  if (state.phase !== "throw" && state.phase !== "move") throw new Error(`skipTurn in phase ${state.phase}`);
  const me = currentPlayer(state);
  const strikes = (me.strikes || 0) + 1;
  const players = state.players.map((p) => (p.id === me.id ? { ...p, strikes } : p));
  const stats = state.stats.map((s) => ({ ...s }));
  stats[me.id].skips += 1;
  const events = [{ type: "skip", player: me.id, strikes, max: state.rules.maxStrikes }];
  const next = { ...state, players, stats };
  if (state.rules.maxStrikes > 0 && strikes >= state.rules.maxStrikes) {
    const removed = removePlayer(next, me.id, "strikes");
    return { state: removed.state, events: events.concat(removed.events) };
  }
  return handOn(next, events);
}

/**
 * Online: a seat leaves the game for good. Its pieces come off the
 * board (into the base, where the table hides them), the turn order
 * skips it from now on, and a standing move list is rebuilt since the
 * pieces it could capture are gone. The last player left wins.
 */
export function removePlayer(state, playerId, reason = "left") {
  const target = state.players[playerId];
  if (!target || target.out || state.phase === "over") return { state, events: [] };
  const players = state.players.map((p) => (p.id === playerId ? { ...p, out: true, outReason: reason } : p));
  const pieces = state.pieces.map((pc) => (pc.player === playerId ? { ...pc, step: -1 } : pc));
  const events = [{ type: "remove", player: playerId, reason }];
  let next = { ...state, players, pieces };
  const active = players.filter((p) => !p.out);
  if (active.length <= 1) {
    const winner = active.length ? active[0].id : null;
    events.push({ type: "win", player: winner, by: "forfeit" });
    return {
      state: { ...next, phase: "over", winner, winBy: "forfeit", throw: null, forfeited: false, moves: [] },
      events,
    };
  }
  if (state.current === playerId) return handOn(next, events);
  if (next.phase === "move" && !next.forfeited) next = { ...next, moves: getLegalMoves(next) };
  return { state: next, events };
}
