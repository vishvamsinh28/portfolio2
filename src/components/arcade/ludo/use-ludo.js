/**
 * The game's runtime as one hook: it owns the engine state, the random
 * stream, the phase the table is in (throwing, choosing, moving…), the
 * timers that pace the computer players and the animations that carry a
 * move from one cell to the next. Components read `view` and call
 * `actions`; the engine decides everything else.
 *
 * The state a move produces is computed up front (the engine is pure)
 * but only published once the piece has finished travelling, so React
 * never draws a token at its destination while it's still in the air.
 *
 * Online games run in lockstep: every table holds the same engine state
 * and only a few things are ever sent, each numbered — the shells a
 * player threw, the piece they moved, and from the host alone a skipped
 * turn (the clock ran out) or a removed seat. No-move turns, forfeits
 * and bonus throws follow from those deterministically, so nobody has
 * to agree on anything else. A seat is "local" when this browser owns
 * it (or, for a computer player, when this browser is the host).
 *
 * Every table has a clock: a human seat that doesn't throw or move in
 * time is skipped, and enough skips put it out of the game. Offline
 * this browser keeps the clock (and pausing stops it); online only the
 * host's clock counts — every table shows a countdown, but only the
 * host turns its end into a skip. If a throw and a skip ever cross on
 * the wire, whoever applied the wrong one notices the clash and reloads
 * the host's state.
 */

import { useEffect, useMemo, useRef, useState } from "react";

import { chooseMove } from "./ai";
import { celebrate, createAnimator, flyHome, hopAlong } from "./animator";
import { N } from "./board";
import { PAD } from "./board-art";
import {
  applyMove,
  createGame,
  currentPlayer,
  passTurn,
  previewPath,
  progressOf,
  removePlayer,
  skipTurn,
  throwKodi as engineThrow,
} from "./engine";
import { makeThrow, rollShells } from "./kodi";
import { AI_PACE, SPEEDS, bumpRecord } from "./keys";
import { cellPoint, layoutPieces } from "./layout";
import { makeRng, randomSeed } from "./rng";

const REST = [true, false, true, false];
/** The host lets a turn run this much past the clock before skipping it,
 *  so a throw sent at the last second still lands first. */
const SKIP_GRACE_MS = 1500;
/** Applied online actions remembered for clash checks. */
const APPLIED_LOG = 24;

const idleUi = (gameId = 0) => ({
  phase: "idle", // idle | throw | throwing | select | moving | nomove | over
  phaseKey: 0,
  banner: null,
  message: "",
  sub: "",
  kodi: null,
  throwId: 0,
  throwResult: null,
  shells: REST,
  paused: false,
  /** Online: the table is on hold — the host is away, or we're rejoining. */
  frozen: false,
  /** When the clock runs out for the player on turn (ms epoch); 0 for no clock. */
  deadline: 0,
  /** A short notice over the table: { id, text }. */
  toast: null,
  gameId,
  startedAt: 0,
});

const possessive = (name) => (name.toLowerCase() === "you" ? "Your" : `${name}'s`);
const rand = ([lo, hi]) => lo + Math.random() * (hi - lo);
const reasonText = (reasons) => {
  const words = reasons.map((r) => (r === "special" ? "a special throw" : r === "capture" ? "a capture" : "reaching home"));
  return `For ${words.join(" and ")}`;
};
/** What an action amounts to, for telling two actions with one number apart. */
const actSig = (a) => {
  if (a.kind === "throw") return `throw:${a.by}:${(a.shells || []).map((s) => (s ? 1 : 0)).join("")}`;
  if (a.kind === "move") return `move:${a.by}:${a.piece}>${a.to}`;
  if (a.kind === "skip") return `skip:${a.by}:${a.phase}`;
  if (a.kind === "remove") return `remove:${a.player}`;
  return String(a.kind);
};

export function useLudo({ settingsRef, audioRef }) {
  const stateRef = useRef(null);
  const rngRef = useRef(makeRng(1));
  const uiRef = useRef(idleUi());
  const [view, setView] = useState(() => ({ state: null, ui: uiRef.current }));
  const layoutRef = useRef({ cell: 24, size: 24 * (N + 2 * PAD) });
  const pieceEls = useRef(new Map());
  const animator = useMemo(() => createAnimator(), []);
  const timers = useRef(new Set());
  const gen = useRef(0);
  const lastConfig = useRef(null);
  const toastId = useRef(0);
  const pausedAt = useRef(0); // offline: when the pause began, so the clock can sit it out
  // Online: who we are, how to send, and the lockstep bookkeeping.
  const netRef = useRef(null);
  const seqRef = useRef(0);
  const queueRef = useRef([]);
  const appliedRef = useRef(new Map()); // seq → signature of what we applied
  const kicksRef = useRef([]); // host: seats to remove at the next quiet moment
  const pendingRef = useRef(null); // the state a move in flight will commit

  const kit = () => audioRef.current?.kit;
  const speed = () => SPEEDS[settingsRef.current.speed] || SPEEDS.normal;
  const pace = () => AI_PACE[settingsRef.current.aiPace] || AI_PACE.normal;

  /* --- who controls a seat -------------------------------------------- */

  const isLocal = (s, idx) => {
    const net = netRef.current;
    if (!net || !s) return true;
    const p = s.players[idx];
    if (!p) return false;
    if (p.kind === "ai") return net.isHost;
    return p.clientId === net.myClientId;
  };
  const isMe = (s, idx) => {
    const net = netRef.current;
    return !!net && !!s && s.players[idx]?.clientId === net.myClientId;
  };
  const nameOf = (s, idx) => (isMe(s, idx) ? "You" : s.players[idx].name);

  const publish = () => setView({ state: stateRef.current, ui: { ...uiRef.current } });
  const setUi = (patch) => {
    Object.assign(uiRef.current, patch);
    publish();
  };

  const later = (fn, ms) => {
    const g = gen.current;
    const id = setTimeout(() => {
      timers.current.delete(id);
      if (gen.current === g) fn();
    }, ms);
    timers.current.add(id);
    return id;
  };
  const clearTimers = () => {
    for (const id of timers.current) clearTimeout(id);
    timers.current.clear();
  };
  const atPrompt = () => uiRef.current.phase === "throw" || uiRef.current.phase === "select";

  /** When the clock runs out for whoever is on turn, or 0 for no clock. */
  const deadlineFor = (phase) => {
    const s = stateRef.current;
    if (!s || (phase !== "throw" && phase !== "select")) return 0;
    const me = currentPlayer(s);
    if (me.kind !== "human" || me.out || !(s.rules.turnSeconds > 0)) return 0;
    return Date.now() + s.rules.turnSeconds * 1000;
  };
  /** Whose clock counts here: this browser's offline, the host's online. */
  const keepsTheClock = () => !netRef.current || !!netRef.current.isHost;

  const setPhase = (phase, patch = {}) => {
    setUi({ deadline: deadlineFor(phase), ...patch, phase, phaseKey: uiRef.current.phaseKey + 1 });
    // A remote action, or a seat to remove, may have been waiting for exactly this phase.
    if (netRef.current && queueRef.current.length > 0) later(drainNet, 0);
    if (netRef.current?.isHost && kicksRef.current.length > 0) later(flushKicks, 0);
  };

  const bannerFor = (s, p) => ({
    text: `${isMe(s, p.id) ? "Your" : possessive(p.name)} turn`,
    color: p.color,
    name: p.name,
  });
  const throwPrompt = (s, p) =>
    p.kind === "ai" ? `${p.name} is getting ready…` : isLocal(s, p.id) ? "Throw the kodi" : `Waiting for ${p.name} to throw…`;

  /** A short notice over the table that clears itself. */
  const flash = (text) => {
    if (uiRef.current.phase === "idle" || !text) return;
    toastId.current += 1;
    const id = toastId.current;
    setUi({ toast: { id, text } });
    later(() => {
      if (uiRef.current.toast?.id === id) setUi({ toast: null });
    }, 3600);
  };

  /* --- lifecycle ------------------------------------------------------ */

  const resetRuntime = () => {
    gen.current += 1;
    clearTimers();
    animator.dispose();
    for (const el of pieceEls.current.values()) {
      if (el) {
        el.style.transition = "";
        el.style.zIndex = "";
      }
    }
    queueRef.current = [];
    appliedRef.current = new Map();
    kicksRef.current = [];
    pendingRef.current = null;
  };

  const attachNet = (online) => {
    netRef.current = online
      ? {
          myClientId: online.myClientId,
          isHost: !!online.isHost,
          send: online.send,
          requestSync: online.requestSync,
          conflict: online.conflict,
        }
      : null;
  };

  /** Start a game. `online` carries the shared seed and rules plus this
   *  browser's identity; without it every seat is local. */
  const start = (config, online = null) => {
    resetRuntime();
    lastConfig.current = config;
    attachNet(online);
    seqRef.current = 0;
    pausedAt.current = 0;
    const seed = online?.seed ?? randomSeed();
    rngRef.current = makeRng(seed);
    const state = createGame({ players: config.players, rules: online?.rules ?? settingsRef.current.rules, seed });
    stateRef.current = state;
    uiRef.current = idleUi(uiRef.current.gameId + 1);
    uiRef.current.startedAt = Date.now();
    kit()?.start();
    const me = currentPlayer(state);
    setPhase("throw", { banner: bannerFor(state, me), message: "", sub: throwPrompt(state, me), kodi: null });
  };

  /** Walk back into a local game after a reload: the saved state, a
   *  fresh clock, and the standing prompt again. */
  const loadLocal = (state, startedAt = 0) => {
    if (!state || !Array.isArray(state.players)) return;
    resetRuntime();
    attachNet(null);
    lastConfig.current = { players: state.players.map(({ name, color, kind, diff }) => ({ name, color, kind, diff })) };
    seqRef.current = 0;
    pausedAt.current = 0;
    rngRef.current = makeRng(randomSeed());
    stateRef.current = state;
    uiRef.current = idleUi(uiRef.current.gameId + 1);
    uiRef.current.startedAt = startedAt || Date.now();
    refreshPrompt();
  };

  const restart = () => {
    if (lastConfig.current && !netRef.current) start(lastConfig.current);
  };

  const stop = () => {
    resetRuntime();
    netRef.current = null;
    stateRef.current = null;
    uiRef.current = idleUi(uiRef.current.gameId);
    publish();
  };

  /* --- the turn ---------------------------------------------------------- */

  const afterTurn = (events) => {
    const s = stateRef.current;
    if (!s) return;
    const me = currentPlayer(s);
    const bonus = events.find((e) => e.type === "bonus");
    if (bonus) {
      kit()?.bonus();
      setPhase("throw", {
        banner: bannerFor(s, me),
        message: "Bonus throw",
        sub: `${reasonText(bonus.reasons)}${me.kind === "human" && isLocal(s, me.id) ? " — throw again" : ""}`,
        kodi: null,
      });
    } else {
      if (me.kind === "human" && isLocal(s, me.id)) kit()?.turn();
      setPhase("throw", { banner: bannerFor(s, me), message: "", sub: throwPrompt(s, me), kodi: null });
    }
  };

  const pass = () => {
    const s = stateRef.current;
    if (!s || s.phase !== "move") return;
    const { state, events } = passTurn(s);
    stateRef.current = state;
    afterTurn(events);
  };

  /** Remember a numbered action we applied, so a clashing one can be told apart. */
  const remember = (act) => {
    const log = appliedRef.current;
    log.set(act.seq, actSig(act));
    if (log.size > APPLIED_LOG) log.delete(log.keys().next().value);
  };
  /** Number and send one of our own actions. */
  const emit = (act) => {
    const net = netRef.current;
    if (!net) return;
    seqRef.current += 1;
    const numbered = { seq: seqRef.current, ...act };
    remember(numbered);
    net.send(numbered);
  };

  /** Put a throw on the table and start the shells tumbling. */
  const throwWith = (result) => {
    const s = stateRef.current;
    const ui = uiRef.current;
    const { state } = engineThrow(s, result);
    stateRef.current = state;
    audioRef.current?.unlock?.();
    kit()?.shake();
    const me = currentPlayer(state);
    const mine = isMe(state, me.id) || (!netRef.current && me.name.toLowerCase() === "you");
    setPhase("throwing", {
      throwId: ui.throwId + 1,
      throwResult: result,
      message: "",
      sub: mine ? "You throw…" : `${me.name} throws…`,
      kodi: null,
    });
  };

  /** Throw for the seat on turn, if this browser owns it. */
  const doThrow = () => {
    const s = stateRef.current;
    const ui = uiRef.current;
    if (!s || s.phase !== "throw" || ui.phase !== "throw" || ui.frozen) return;
    if (!isLocal(s, s.current)) return;
    const result = rollShells(rngRef.current, s.rules);
    emit({ kind: "throw", shells: result.shells, by: s.current });
    throwWith(result);
  };

  /** The throw button and keys: a person throwing. */
  const throwKodi = () => {
    const s = stateRef.current;
    if (!s || uiRef.current.paused || currentPlayer(s).kind !== "human") return;
    doThrow();
  };

  const onShellLand = (i) => kit()?.shellLand(i);

  /** What the throw means: no move, a forfeit, or pieces to choose from. */
  const resolveThrow = () => {
    const s = stateRef.current;
    if (!s || !s.throw) return;
    const me = currentPlayer(s);
    const { value, special, shells } = s.throw;
    const sp = speed();
    if (s.forfeited) {
      kit()?.forfeit();
      setPhase("nomove", { shells, message: "Three in a row!", sub: "A third special throw forfeits the turn", kodi: value });
      later(pass, 1500 * sp.pause);
      return;
    }
    if (s.moves.length === 0) {
      kit()?.noMove();
      const prog = progressOf(s, me.id);
      const entry = s.rules.entryThrows.length > 4 ? "any throw" : `a ${s.rules.entryThrows.join(" or an ")}`;
      setPhase("nomove", {
        shells,
        message: `No move for ${value}`,
        sub: prog.out === 0 && prog.base > 0 ? `It takes ${entry} to come out` : special && s.rules.bonusOnSpecial ? "But a special throw still earns another go" : "The turn passes",
        kodi: value,
      });
      later(pass, 1150 * sp.pause);
      return;
    }
    const local = isLocal(s, me.id);
    const auto = local && settingsRef.current.autoMoveSingle && s.moves.length === 1;
    setPhase("select", {
      shells,
      message: `Kodi ${value} · move ${value}`,
      sub:
        me.kind === "ai"
          ? `${me.name} is thinking…`
          : !local
            ? `${me.name} is choosing…`
            : auto
              ? "Only one piece can move"
              : special
                ? "Tap a glowing piece — then throw again"
                : "Tap a glowing piece",
      kodi: value,
    });
  };

  const onThrowSettled = () => {
    const s = stateRef.current;
    const ui = uiRef.current;
    if (!s || ui.phase !== "throwing" || !s.throw) return;
    kit()?.result(s.throw.value);
    resolveThrow();
  };

  /** Re-enter the standing prompt: the seat on turn, its moves or who
   *  controls it may have changed under it. */
  const refreshPrompt = () => {
    const s = stateRef.current;
    if (!s) return;
    if (s.phase === "over") {
      finishGame(s, true);
      return;
    }
    const me = currentPlayer(s);
    if (s.phase === "throw") {
      setPhase("throw", { banner: bannerFor(s, me), message: "", sub: throwPrompt(s, me), kodi: null });
      return;
    }
    setUi({ banner: bannerFor(s, me), shells: s.throw?.shells || REST });
    resolveThrow();
  };

  const performMove = (move, remote = false) => {
    const s = stateRef.current;
    const ui = uiRef.current;
    if (!s || s.phase !== "move" || ui.phase !== "select") return;
    // The caller may hold a move from an earlier render; trust only the
    // engine's current list.
    const legal = s.moves.find((m) => m.piece === move.piece && m.to === move.to);
    if (!legal) return;
    move = legal;
    if (netRef.current && !remote) emit({ kind: "move", piece: move.piece, to: move.to, by: s.current });
    const { state: next, events } = applyMove(s, move);
    pendingRef.current = next;
    const cell = layoutRef.current.cell;
    const toPx = (p) => ({ x: p.x * cell, y: p.y * cell, scale: p.scale });
    const before = layoutPieces(s);
    const after = layoutPieces(next);
    const el = pieceEls.current.get(move.piece);
    const path = previewPath(s, move);
    const points = [
      toPx(before.get(move.piece)),
      ...path.slice(0, -1).map((c) => toPx({ ...cellPoint(c), scale: 1 })),
      toPx(after.get(move.piece)),
    ];
    const me = currentPlayer(s);
    setPhase("moving", {
      message: move.type === "enter" ? "Onto the board" : `Kodi ${s.throw.value} · move ${s.throw.value}`,
      sub: move.type === "enter" ? `${isMe(s, me.id) ? "Your" : possessive(me.name)} piece comes out` : "",
      kodi: s.throw.value,
    });
    if (move.type === "enter") kit()?.enter();
    const sp = speed();
    hopAlong(animator, el, points, {
      size: cell,
      stepMs: move.type === "enter" ? sp.step * 1.8 : sp.step,
      hop: cell * 0.55,
      onStep: (i, last) => {
        if (!last) kit()?.step();
      },
      onDone: () => resolveMove(s, next, events, move, before, after),
    });
  };

  const resolveMove = (s, next, events, move, before, after) => {
    if (stateRef.current !== s) return; // a restart happened mid-flight
    const cell = layoutRef.current.cell;
    const toPx = (p) => ({ x: p.x * cell, y: p.y * cell, scale: p.scale });
    const capture = events.find((e) => e.type === "capture");
    const finish = events.find((e) => e.type === "finish");
    const safe = events.find((e) => e.type === "safe");
    const sp = speed();
    let wait = 140;
    if (capture) {
      kit()?.capture();
      const owners = [...new Set(capture.victims.map((v) => (isMe(s, v.player) ? "Your" : possessive(s.players[v.player].name))))];
      setUi({
        message: "Capture!",
        sub: `${owners.join(" and ")} ${capture.victims.length > 1 ? "pieces go" : "piece goes"} back to base`,
      });
      capture.victims.forEach((v, i) => {
        flyHome(animator, pieceEls.current.get(v.piece), toPx(before.get(v.piece)), toPx(after.get(v.piece)), {
          size: cell,
          ms: sp.fly,
          delay: 140 + i * 110,
        });
      });
      wait = sp.fly + 300 + capture.victims.length * 110;
    } else if (safe) {
      kit()?.safe();
    } else if (move.type !== "enter") {
      kit()?.land();
    }
    if (finish) {
      kit()?.home();
      const prog = progressOf(next, move.player);
      setUi({ message: "Home!", sub: `${prog.home} of ${prog.total} pieces home` });
      celebrate(animator, pieceEls.current.get(move.piece), toPx(after.get(move.piece)), cell);
      wait = Math.max(wait, 720);
    }
    later(() => {
      pendingRef.current = null;
      stateRef.current = next;
      if (next.phase === "over") finishGame(next);
      else afterTurn(events);
    }, wait);
  };

  const finishGame = (next, silent = false) => {
    const winner = next.players[next.winner];
    if (!silent) kit()?.win();
    const net = netRef.current;
    if (!silent) {
      if (net) {
        if (next.players.some((p) => p.clientId === net.myClientId)) bumpRecord(winner.clientId === net.myClientId);
      } else if (next.players.some((p) => p.kind === "human")) {
        bumpRecord(winner.kind === "human");
      }
    }
    setPhase("over", {
      banner: { text: `${isMe(next, winner.id) ? "You win" : `${winner.name} wins`}!`, color: winner.color, name: winner.name },
      message: `${isMe(next, winner.id) ? "You win" : `${winner.name} wins`}!`,
      sub: next.winBy === "forfeit" ? "Everyone else is out of the game" : "",
      kodi: null,
    });
  };

  const selectPiece = (id) => {
    const s = stateRef.current;
    const ui = uiRef.current;
    if (!s || ui.phase !== "select" || ui.paused || ui.frozen) return;
    if (currentPlayer(s).kind !== "human" || !isLocal(s, s.current)) return;
    const move = s.moves.find((m) => m.piece === id);
    if (!move) return;
    kit()?.click();
    performMove(move);
  };

  const aiMove = () => {
    const s = stateRef.current;
    if (!s || uiRef.current.phase !== "select") return;
    const me = currentPlayer(s);
    const move = chooseMove(s, me.diff, rngRef.current);
    if (move) performMove(move);
    else pass();
  };

  const setPaused = (paused) => {
    const ui = uiRef.current;
    if (ui.phase === "idle" || ui.paused === !!paused) return;
    const patch = { paused: !!paused };
    // Offline a pause is a real pause: the clock sits it out. Online it's
    // a personal menu and the host's clock keeps running.
    if (!netRef.current) {
      if (paused) pausedAt.current = Date.now();
      else if (pausedAt.current && ui.deadline > 0) patch.deadline = ui.deadline + (Date.now() - pausedAt.current);
      if (!paused) pausedAt.current = 0;
    }
    setUi(patch);
    if (!paused && netRef.current && queueRef.current.length > 0) later(drainNet, 0);
  };

  /** Online: hold the table (the host is away, or we're finding it again). */
  const setFrozen = (frozen) => {
    if (uiRef.current.phase === "idle" || uiRef.current.frozen === !!frozen) return;
    setUi({ frozen: !!frozen });
    if (!frozen) {
      if (atPrompt()) refreshPrompt();
      if (netRef.current && queueRef.current.length > 0) later(drainNet, 0);
    }
  };

  /* --- online: the clock, skips and removals ------------------------------ */

  /** The player on turn let the clock run out: a strike, and the turn passes. */
  const applySkip = () => {
    const s = stateRef.current;
    if (!s || (s.phase !== "throw" && s.phase !== "move")) return;
    const me = currentPlayer(s);
    const { state, events } = skipTurn(s);
    stateRef.current = state;
    const removed = events.some((e) => e.type === "remove");
    const who = nameOf(s, me.id);
    const max = s.rules.maxStrikes;
    const sp = speed();
    kit()?.forfeit();
    setPhase("nomove", {
      shells: REST,
      kodi: null,
      message: removed ? (who === "You" ? "You're out" : `${who} is out`) : "Time's up",
      sub: removed
        ? `${who} missed ${max} turns`
        : `${who} missed the turn${max > 0 ? ` · strike ${me.strikes + 1} of ${max}` : ""}`,
    });
    later(() => {
      if (state.phase === "over") finishGame(state);
      else afterTurn(events);
    }, 1500 * sp.pause);
  };

  /** The clock ran out on the seat on turn. */
  const clockSkip = () => {
    const s = stateRef.current;
    const ui = uiRef.current;
    if (!keepsTheClock() || !s || ui.frozen || !atPrompt()) return;
    if (ui.paused && !netRef.current) return;
    if (s.phase !== "throw" && s.phase !== "move") return;
    const me = currentPlayer(s);
    if (me.kind !== "human" || me.out) return;
    emit({ kind: "skip", by: s.current, phase: s.phase });
    applySkip();
  };

  /** A seat leaves the game for good. */
  const applyRemove = (idx, reason) => {
    const s = stateRef.current;
    if (!s || s.phase === "over") return;
    const target = s.players[idx];
    if (!target || target.out) return;
    const { state, events } = removePlayer(s, idx, reason);
    stateRef.current = state;
    const who = nameOf(s, idx);
    const why = reason === "strikes" ? `Missed ${s.rules.maxStrikes} turns` : reason === "left" ? "Left the table" : "";
    if (state.phase === "over") {
      finishGame(state);
      return;
    }
    kit()?.forfeit();
    if (s.current === idx) {
      // The seat on turn is gone: a short beat, then the next player.
      setPhase("nomove", { shells: REST, kodi: null, message: who === "You" ? "You're out" : `${who} is out`, sub: why });
      later(() => afterTurn(events), 1300 * speed().pause);
    } else {
      // Someone else's seat: the board updates under the standing prompt.
      refreshPrompt();
      flash(`${who === "You" ? "You're" : `${who} is`} out of the game${why ? ` — ${why.toLowerCase()}` : ""}`);
    }
  };

  /** Host: remove a seat from the game at the next quiet moment. */
  const kick = (idx, reason = "left") => {
    if (!netRef.current?.isHost || !stateRef.current) return;
    if (kicksRef.current.some((k) => k.idx === idx)) return;
    kicksRef.current.push({ idx, reason });
    flushKicks();
  };
  const flushKicks = () => {
    const s = stateRef.current;
    const net = netRef.current;
    if (!s || !net?.isHost || kicksRef.current.length === 0 || !atPrompt()) return;
    const { idx, reason } = kicksRef.current.shift();
    const target = s.players[idx];
    if (target && !target.out && s.phase !== "over") {
      emit({ kind: "remove", player: idx, reason });
      applyRemove(idx, reason);
    } else if (kicksRef.current.length > 0) {
      later(flushKicks, 0);
    }
  };

  /* --- online: lockstep actions ----------------------------------------- */

  const requestSync = () => netRef.current?.requestSync?.();

  /** Apply the next numbered action once the table is ready for it. */
  const drainNet = () => {
    const q = queueRef.current;
    const s = stateRef.current;
    const ui = uiRef.current;
    if (q.length === 0 || !s || !netRef.current) return;
    q.sort((a, b) => a.seq - b.seq);
    const act = q[0];
    if (act.seq <= seqRef.current) {
      q.shift();
      drainNet();
      return;
    }
    if (act.seq > seqRef.current + 1) {
      requestSync();
      return;
    }
    if (s.phase === "over" || ui.phase === "over") {
      q.shift();
      return;
    }
    // Animations and interludes finish first; a prompt is where actions land.
    if (!atPrompt()) return;
    q.shift();
    const commit = () => {
      seqRef.current = act.seq;
      remember(act);
    };
    if (act.kind === "throw") {
      if (ui.phase !== "throw" || act.by !== s.current || !Array.isArray(act.shells) || act.shells.length !== 4) {
        requestSync();
        return;
      }
      commit();
      throwWith(makeThrow(act.shells.map(Boolean), s.rules));
    } else if (act.kind === "move") {
      const move = ui.phase === "select" ? s.moves.find((m) => m.piece === act.piece && m.to === act.to) : null;
      if (!move || act.by !== s.current) {
        requestSync();
        return;
      }
      commit();
      performMove(move, true);
    } else if (act.kind === "skip") {
      if (act.by !== s.current || act.phase !== s.phase) {
        requestSync();
        return;
      }
      commit();
      applySkip();
    } else if (act.kind === "remove") {
      if (typeof act.player !== "number" || !s.players[act.player]) {
        requestSync();
        return;
      }
      commit();
      applyRemove(act.player, act.reason);
      if (q.length > 0) later(drainNet, 0);
    }
  };

  const receiveAction = (act, peerId = null) => {
    if (!netRef.current || !act || typeof act.seq !== "number") return;
    if (act.seq <= seqRef.current) {
      // Already past this number. The same action again is harmless; a
      // different one means the table has split, and the host decides.
      const seen = appliedRef.current.get(act.seq);
      if (seen && seen !== actSig(act)) netRef.current.conflict?.(peerId);
      return;
    }
    if (queueRef.current.some((a) => a.seq === act.seq)) return;
    queueRef.current.push(act);
    drainNet();
  };

  /** Take over the host's state wholesale (joining, rejoining, or after a gap).
   *  `turnRemaining` is the host's clock, in ms, for the standing prompt. */
  const loadSync = (state, seq, online, turnRemaining = null) => {
    if (!state || !state.players) return;
    resetRuntime();
    attachNet(online);
    rngRef.current = makeRng(randomSeed());
    seqRef.current = seq || 0;
    stateRef.current = state;
    const startedAt = uiRef.current.startedAt || Date.now();
    uiRef.current = idleUi(uiRef.current.gameId + 1);
    uiRef.current.startedAt = startedAt;
    const clock = typeof turnRemaining === "number" && turnRemaining >= 0 ? { deadline: Date.now() + turnRemaining } : {};
    if (state.phase === "over") {
      finishGame(state, true);
      return;
    }
    const me = currentPlayer(state);
    if (state.phase === "throw") {
      setPhase("throw", { banner: bannerFor(state, me), message: "", sub: throwPrompt(state, me), kodi: null, ...clock });
      return;
    }
    setUi({ banner: bannerFor(state, me), shells: state.throw?.shells || REST });
    resolveThrow();
    if (clock.deadline && uiRef.current.phase === "select") setUi(clock);
  };

  /** Keep the game but change what this browser is at the table — it
   *  became the host, or stopped being it. */
  const attach = (online) => {
    if (!stateRef.current) return;
    attachNet(online);
    if (atPrompt()) refreshPrompt();
  };

  /** A seat changed hands mid-game (a dropped player handed to the computer, or back). */
  const setRoster = (players) => {
    const s = stateRef.current;
    if (!s || !Array.isArray(players)) return;
    const merge = (st) => ({
      ...st,
      players: st.players.map((p) => {
        const r = players.find((x) => x.clientId === p.clientId);
        return r ? { ...p, kind: r.kind === "ai" ? "ai" : "human", name: r.name || p.name, diff: r.diff || p.diff } : p;
      }),
    });
    stateRef.current = merge(s);
    if (pendingRef.current) pendingRef.current = merge(pendingRef.current);
    if (atPrompt()) refreshPrompt();
    else setUi({ banner: bannerFor(stateRef.current, currentPlayer(stateRef.current)) });
  };

  /** The host's answer to "where are we?": the state a new arrival should load. */
  const snapshot = () => {
    const s = stateRef.current;
    if (!s) return null;
    const ui = uiRef.current;
    return {
      state: pendingRef.current || s,
      seq: seqRef.current,
      turnRemaining: ui.deadline > 0 && !pendingRef.current ? Math.max(0, ui.deadline - Date.now()) : null,
    };
  };

  /* --- pacing: computer turns and the one-choice auto-move ---------------- */

  useEffect(() => {
    const s = stateRef.current;
    const ui = uiRef.current;
    if (!s || ui.frozen || s.phase === "over" || ui.phase === "over") return undefined;
    // Pausing holds a local game entirely; online it's a personal menu and
    // the table — computer seats included — carries on behind it.
    const online = !!netRef.current;
    if (ui.paused && !online) return undefined;
    const me = currentPlayer(s);
    if (!isLocal(s, s.current)) return undefined;
    let id = null;
    const sp = speed();
    if (ui.phase === "throw" && me.kind === "ai") {
      id = later(doThrow, rand(pace().throw) * sp.pause);
    } else if (ui.phase === "select") {
      if (me.kind === "ai") id = later(aiMove, (s.moves.length > 1 ? rand(pace().move) : 320) * sp.pause);
      else if (!ui.paused && settingsRef.current.autoMoveSingle && s.moves.length === 1) id = later(() => performMove(s.moves[0]), 460 * sp.pause);
    }
    return () => {
      if (id != null) {
        clearTimeout(id);
        timers.current.delete(id);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view.ui.phaseKey, view.ui.paused, view.ui.frozen]);

  /* --- the clock ------------------------------------------------------------- */

  useEffect(() => {
    const s = stateRef.current;
    const ui = uiRef.current;
    if (!keepsTheClock() || !s || ui.frozen || !ui.deadline || !atPrompt()) return undefined;
    if (ui.paused && !netRef.current) return undefined;
    const key = ui.phaseKey;
    const id = later(
      () => {
        if (uiRef.current.phaseKey === key) clockSkip();
      },
      Math.max(0, ui.deadline - Date.now()) + (netRef.current ? SKIP_GRACE_MS : 250),
    );
    return () => {
      clearTimeout(id);
      timers.current.delete(id);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view.ui.phaseKey, view.ui.frozen, view.ui.deadline, view.ui.paused]);

  useEffect(
    () => () => {
      gen.current += 1;
      clearTimers();
      animator.dispose();
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const registerPiece = (id, el) => {
    if (el) pieceEls.current.set(id, el);
    else pieceEls.current.delete(id);
  };

  return {
    view,
    layoutRef,
    animator,
    registerPiece,
    isLocal: (idx) => isLocal(stateRef.current, idx),
    isMe: (idx) => isMe(stateRef.current, idx),
    actions: {
      start,
      loadLocal,
      restart,
      stop,
      throwKodi,
      selectPiece,
      onShellLand,
      onThrowSettled,
      setPaused,
      setFrozen,
      flash,
      kick,
      attach,
      receiveAction,
      loadSync,
      setRoster,
      snapshot,
    },
  };
}
