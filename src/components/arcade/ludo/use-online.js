"use client";

/**
 * Online rooms. One browser hosts: it owns the roster, seats guests
 * when they say hello, broadcasts the lobby, and when the game starts
 * everyone builds the same table from the host's player list, seed and
 * rules. From then on peers only exchange numbered actions (see
 * use-ludo), and the host's clock is the one that skips a turn.
 *
 * Nothing here is allowed to lose a game:
 *   · Every browser keeps its table in localStorage. A reload — host or
 *     guest — walks straight back in: a guest gets its seat and a fresh
 *     copy of the state; the host re-opens the same room code with the
 *     roster and state it had, and the guests, who were holding the
 *     table for it, carry on.
 *   · A closed tab is a seat that has gone quiet. The others play on;
 *     the clock skips its turns, three of them and it is out. Open the
 *     link again and the seat is yours until then.
 *   · A host that stays away past the grace period is replaced: the
 *     remaining players agree (from the roster order and who they can
 *     still see) on who takes over, the table gets a new term, and an
 *     old host that turns up later with a stale term is politely told
 *     to sit down as a guest.
 */

import { useEffect, useRef, useState } from "react";

import { loadOnlineName } from "./keys";
import { clearTable, genCode, holdSeat, loadTable, normalizeCode, openRoom, resolveClientId, saveTable, shareLink } from "./net";
import { randomSeed } from "./rng";
import { resolveRules } from "./rules";
import { AI_NAMES, COLOR_ORDER } from "./theme";

const MAX_PLAYERS = 4;
/** How long guests hold the table for a vanished host before choosing a new one. */
export const HOST_GRACE_MS = 45000;
/** A guest that lost its host re-opens the room after this, so a host
 *  whose link dropped (but whose page is up) finds it again quickly. */
const REJOIN_AFTER_MS = 10000;
/** A lobby seat is held this long for a dropped guest. */
const LOBBY_HOLD_MS = 30000;
const JOIN_TIMEOUT_MS = 40000;
const HELLO_EVERY_MS = 5000;
const ELECT_RETRY_MS = 8000;
/** Election rounds after which a live candidate stops waiting on others. */
const ELECT_PATIENCE = 3;

const INITIAL = {
  status: "idle", // idle | connecting | lobby | playing
  role: null, // host | guest
  code: "",
  name: "",
  players: [], // [{ clientId, name, color, kind, host, connected, left }]
  hostId: null,
  myId: "",
  error: "",
  inGame: false,
  term: 0, // bumps every time the table changes hands
  hostDown: false, // guest: false | "lost" | "left" | "finding"
  hostDownSince: 0,
  rejoining: false, // re-opening the room ourselves
};

export function useOnline({ game, settingsRef, onEnterGame, onLeft, onBoot }) {
  const [net, setNet] = useState(INITIAL);
  const ref = useRef(INITIAL);
  const roomRef = useRef(null);
  const rosterRef = useRef([]); // host only, authoritative
  const hostPeerRef = useRef(null); // guest only
  const myIdRef = useRef("");
  const peersRef = useRef(new Map()); // peerId → { clientId, name }, learnt from hellos
  const timers = useRef(new Set());
  const named = useRef(new Map()); // key → timer id, for the ones we cancel by name
  const syncedRef = useRef(null); // { seq, at } of the last sync we loaded
  const electRounds = useRef(0);
  const connectGen = useRef(0);
  const gameRef = useRef(game);
  gameRef.current = game;
  const cbRef = useRef({ onEnterGame, onLeft, onBoot });
  cbRef.current = { onEnterGame, onLeft, onBoot };

  const patch = (p) => {
    ref.current = { ...ref.current, ...p };
    setNet(ref.current);
  };
  const later = (fn, ms) => {
    const id = setTimeout(() => {
      timers.current.delete(id);
      fn();
    }, ms);
    timers.current.add(id);
    return id;
  };
  const cancel = (key) => {
    const id = named.current.get(key);
    if (id == null) return;
    clearTimeout(id);
    timers.current.delete(id);
    named.current.delete(key);
  };
  /** A named timer; scheduling it again replaces the old one. */
  const after = (key, fn, ms) => {
    cancel(key);
    const id = later(() => {
      named.current.delete(key);
      fn();
    }, ms);
    named.current.set(key, id);
  };
  const clearTimers = () => {
    for (const id of timers.current) clearTimeout(id);
    timers.current.clear();
    named.current.clear();
  };
  const send = (data, target) => roomRef.current?.send(data, target);
  const livePeers = () => new Set(roomRef.current?.peers() || []);
  /** The live peer that holds a client id, if we've heard from it. */
  const peerFor = (clientId) => {
    const live = livePeers();
    for (const [peerId, info] of peersRef.current) if (info.clientId === clientId && live.has(peerId)) return peerId;
    return null;
  };
  const seatRank = (clientId) => {
    const i = ref.current.players.findIndex((p) => p.clientId === clientId);
    return i < 0 ? Infinity : i;
  };
  const nameOfClient = (clientId) => ref.current.players.find((p) => p.clientId === clientId)?.name || "The host";
  const gameIndexOf = (clientId) => {
    const s = gameRef.current.view.state;
    return s ? s.players.findIndex((p) => p.clientId === clientId) : -1;
  };

  /* --- roster helpers (host) ------------------------------------------------ */

  const publicRoster = () =>
    rosterRef.current.map(({ clientId, name, color, kind, host, connected, left }) => ({ clientId, name, color, kind, host, connected, left: !!left }));
  const playersForGame = () =>
    rosterRef.current.map((p) => ({ clientId: p.clientId, name: p.name, color: p.color, kind: p.kind, diff: settingsRef.current.aiLevel }));
  const nextColor = (except) => {
    const used = new Set(rosterRef.current.filter((p) => p !== except).map((p) => p.color));
    return COLOR_ORDER.find((c) => !used.has(c)) || COLOR_ORDER[0];
  };
  const uniqueName = (name, exceptId) => {
    const base = String(name || "Player").trim().slice(0, 12) || "Player";
    let out = base;
    let n = 2;
    while (rosterRef.current.some((p) => p.clientId !== exceptId && p.name.toLowerCase() === out.toLowerCase())) {
      out = `${base} ${n}`;
      n += 1;
    }
    return out;
  };
  const nextAiName = () => {
    const used = new Set(rosterRef.current.map((p) => p.name));
    return AI_NAMES.find((n) => !used.has(n)) || `Bot ${rosterRef.current.length + 1}`;
  };

  const onlineFor = (isHost, seed, rules) => ({
    isHost,
    seed,
    rules,
    myClientId: myIdRef.current,
    send: (act) => send({ t: "act", ...act }),
    requestSync: () => {
      if (ref.current.role !== "host" && hostPeerRef.current) send({ t: "syncReq" }, hostPeerRef.current);
    },
    /** Two actions with one number crossed on the wire: the host's table stands. */
    conflict: (peerId) => {
      if (ref.current.role === "host") {
        if (peerId) sendSync(peerId);
      } else if (peerId && peerId === hostPeerRef.current) {
        send({ t: "syncReq" }, peerId);
      }
    },
  });

  const setUrl = (code) => {
    try {
      window.history.replaceState(window.history.state, "", code ? `/arcade/ludo?room=${code}` : "/arcade/ludo");
    } catch {}
  };

  const leaveRoom = () => {
    clearTimers();
    roomRef.current?.leave();
    roomRef.current = null;
    hostPeerRef.current = null;
    rosterRef.current = [];
    peersRef.current = new Map();
    syncedRef.current = null;
  };

  const fail = (error) => {
    leaveRoom();
    setUrl(null);
    clearTable(myIdRef.current);
    patch({ ...INITIAL, myId: myIdRef.current, name: ref.current.name, code: ref.current.code, error });
  };

  /** Everything ends here: the room is closed and the caller goes home. */
  const exit = (notice) => {
    leaveRoom();
    setUrl(null);
    clearTable(myIdRef.current);
    gameRef.current.actions.stop();
    patch({ ...INITIAL, myId: myIdRef.current, name: ref.current.name });
    cbRef.current.onLeft?.(notice || "");
  };

  /** What this browser would need to walk back into the table after a reload. */
  const persist = () => {
    const st = ref.current;
    if (st.status !== "lobby" && st.status !== "playing") return;
    const snap = st.status === "playing" ? gameRef.current.actions.snapshot() : null;
    saveTable({
      code: st.code,
      clientId: myIdRef.current,
      role: st.role,
      term: st.term,
      hostId: st.hostId,
      name: st.name,
      players: st.players,
      roster: st.role === "host" ? rosterRef.current.map(({ peerId, ...p }) => p) : null,
      state: snap ? snap.state : null,
      seq: snap ? snap.seq : 0,
    });
  };

  const hello = () => {
    const snap = ref.current.status === "playing" ? gameRef.current.actions.snapshot() : null;
    return { t: "hello", clientId: myIdRef.current, name: ref.current.name, seq: snap ? snap.seq : undefined };
  };
  const helloAll = () => {
    for (const peerId of livePeers()) send(hello(), peerId);
  };
  /** Keep saying hello while we have no host: a host that missed it seats us on the next one. */
  const helloLoop = () => {
    const st = ref.current;
    if (st.role !== "guest" || !(st.status === "connecting" || st.hostDown)) return;
    helloAll();
    after("hello", helloLoop, HELLO_EVERY_MS);
  };

  const broadcastLobby = () => {
    const players = publicRoster();
    send({ t: "lobby", hostId: myIdRef.current, term: ref.current.term, players, inGame: ref.current.status === "playing" });
    patch({ players });
  };

  const sendSync = (peerId) => {
    const snap = gameRef.current.actions.snapshot();
    if (!snap) return;
    send(
      { t: "sync", state: snap.state, seq: snap.seq, turnRemaining: snap.turnRemaining, players: publicRoster(), term: ref.current.term },
      peerId,
    );
  };

  /** A seat changed kind or name mid-game: every table re-labels it. */
  const sendRoster = () => {
    const players = playersForGame();
    send({ t: "roster", players, term: ref.current.term });
    gameRef.current.actions.setRoster(players);
    broadcastLobby();
  };

  /* --- host ----------------------------------------------------------------- */

  const hostOnHello = (data, peerId) => {
    if (!data.clientId) return;
    const roster = rosterRef.current;
    const st = ref.current;
    const existing = roster.find((p) => p.clientId === data.clientId);
    if (existing) {
      cancel(`hold:${existing.clientId}`);
      const wasAway = existing.connected === false;
      let changed = false;
      existing.peerId = peerId;
      existing.connected = true;
      existing.left = false;
      if (existing.kind === "ai" && existing.wasHuman) {
        // Their seat went to the computer while they were away; it's theirs again.
        existing.kind = "human";
        existing.name = uniqueName(existing.humanName || data.name, existing.clientId);
        existing.wasHuman = false;
        changed = true;
      } else if (data.name && existing.kind === "human") {
        const name = uniqueName(data.name, existing.clientId);
        changed = name !== existing.name;
        existing.name = name;
      }
      if (st.status === "playing") {
        if (changed) sendRoster();
        else broadcastLobby();
        if (wasAway) gameRef.current.actions.flash(`${existing.name} is back`);
        // A guest can be ahead of a host that reloaded mid-game: ask before telling.
        const snap = gameRef.current.actions.snapshot();
        if (typeof data.seq === "number" && snap && data.seq > snap.seq) send({ t: "stateReq" }, peerId);
        else sendSync(peerId);
      } else {
        broadcastLobby();
      }
      return;
    }
    if (st.status === "lobby" && roster.filter((p) => !p.left).length < MAX_PLAYERS) {
      rosterRef.current = roster.filter((p) => !p.left);
      rosterRef.current.push({
        clientId: data.clientId,
        peerId,
        name: uniqueName(data.name),
        color: nextColor(),
        kind: "human",
        host: false,
        connected: true,
        left: false,
      });
      broadcastLobby();
      return;
    }
    send({ t: "full", inGame: st.status === "playing" }, peerId);
  };

  const hostOnUpdate = (data) => {
    const p = rosterRef.current.find((x) => x.clientId === data.clientId);
    if (!p) return;
    if (typeof data.name === "string") p.name = uniqueName(data.name, p.clientId);
    if (data.color && COLOR_ORDER.includes(data.color) && !rosterRef.current.some((x) => x !== p && x.color === data.color)) p.color = data.color;
    broadcastLobby();
  };

  const hostOnPeerLeave = (peerId) => {
    peersRef.current.delete(peerId);
    const p = rosterRef.current.find((x) => x.peerId === peerId);
    if (!p) return;
    p.peerId = null;
    p.connected = false;
    if (ref.current.status === "lobby") {
      // Hold the seat a while: a reload comes back with the same id.
      after(
        `hold:${p.clientId}`,
        () => {
          if (ref.current.status === "lobby" && p.connected === false) {
            rosterRef.current = rosterRef.current.filter((x) => x !== p);
            broadcastLobby();
          }
        },
        LOBBY_HOLD_MS,
      );
    } else if (ref.current.status === "playing") {
      gameRef.current.actions.flash(`${p.name} lost connection`);
    }
    broadcastLobby();
  };

  /** A seat is gone for good: out of the game now, out of the next lobby. */
  const dropSeat = (p, reason) => {
    p.left = true;
    p.connected = false;
    p.peerId = null;
    cancel(`hold:${p.clientId}`);
    if (ref.current.status === "playing") {
      const idx = gameIndexOf(p.clientId);
      if (idx >= 0) gameRef.current.actions.kick(idx, reason);
    } else if (ref.current.status === "lobby") {
      rosterRef.current = rosterRef.current.filter((x) => x !== p);
    }
    broadcastLobby();
  };

  const hostOnBye = (data, peerId) => {
    const p = rosterRef.current.find((x) => x.peerId === peerId || (data.clientId && x.clientId === data.clientId));
    if (p && p.clientId !== myIdRef.current) dropSeat(p, "left");
  };

  /** A guest holds a newer state than we do (we reloaded mid-game): adopt it. */
  const hostOnState = (data) => {
    const snap = gameRef.current.actions.snapshot();
    if (ref.current.status === "playing" && data.state && typeof data.seq === "number" && snap && data.seq > snap.seq) {
      gameRef.current.actions.loadSync(data.state, data.seq, onlineFor(true), null);
      gameRef.current.actions.setRoster(playersForGame());
    }
    sendSync();
  };

  /** Does another host's claim beat ours? The newer term wins; the same
   *  term goes to the seat nearer the top of the roster. */
  const outranksMe = (data) => {
    const st = ref.current;
    const term = typeof data.term === "number" ? data.term : 0;
    return term > st.term || (term === st.term && seatRank(data.hostId) < seatRank(myIdRef.current));
  };

  /** Another browser claims to host this table. */
  const hostOnLobby = (data, peerId) => {
    if (!data.hostId || data.hostId === myIdRef.current) return;
    if (outranksMe(data)) {
      demote(data);
      guestOnLobby(data, peerId);
      send(hello(), peerId);
      helloLoop();
    } else {
      send({ t: "stale", term: ref.current.term, hostId: myIdRef.current, hostPeer: roomRef.current?.selfId || null }, peerId);
    }
  };

  /** A host we've just met introduced itself (a returning host meeting the
   *  one that took over, say). Two hosts, one table: the loser sits down. */
  const hostOnHostHere = (data, peerId) => {
    if (!data.hostId || data.hostId === myIdRef.current) return;
    if (outranksMe(data)) {
      demote(data);
      send(hello(), peerId);
      helloLoop();
    } else {
      send({ t: "stale", term: ref.current.term, hostId: myIdRef.current, hostPeer: roomRef.current?.selfId || null }, peerId);
    }
  };

  const hostOnStale = (data) => {
    if (outranksMe(data)) {
      demote(data);
      if (data.hostPeer) send(hello(), data.hostPeer);
      helloLoop();
    }
  };

  /** Somebody else runs this table now: sit down as a guest and ask for our seat back. */
  const demote = (data) => {
    for (const key of [...named.current.keys()]) if (key.startsWith("hold:")) cancel(key);
    rosterRef.current = [];
    hostPeerRef.current = null;
    patch({
      role: "guest",
      hostId: data.hostId,
      term: typeof data.term === "number" ? data.term : ref.current.term,
      hostDown: "finding",
      hostDownSince: Date.now(),
    });
    gameRef.current.actions.attach(onlineFor(false));
    if (ref.current.status === "playing") gameRef.current.actions.setFrozen(true);
    gameRef.current.actions.flash(`${nameOfClient(data.hostId)} is hosting the table now`);
    electRounds.current = 0;
    after("grace", elect, HOST_GRACE_MS);
  };

  /* --- guest ---------------------------------------------------------------- */

  const guestOnLobby = (data, peerId) => {
    if (!Array.isArray(data.players) || !data.hostId) return;
    const st = ref.current;
    const term = typeof data.term === "number" ? data.term : 0;
    if (hostPeerRef.current && peerId !== hostPeerRef.current) {
      // A second host. The newer term wins; the same term goes to the seat nearer the top.
      const better = term > st.term || (term === st.term && seatRank(data.hostId) < seatRank(st.hostId));
      if (!better) {
        send({ t: "stale", term: st.term, hostId: st.hostId, hostPeer: hostPeerRef.current }, peerId);
        return;
      }
    }
    const mine = data.players.find((p) => p.clientId === myIdRef.current);
    if (!mine) {
      fail(data.inGame ? "That game has already started." : "That room is full.");
      return;
    }
    const hadHost = !!hostPeerRef.current && !st.hostDown;
    hostPeerRef.current = peerId;
    for (const key of ["grace", "rejoin", "elect", "join", "hello"]) cancel(key);
    electRounds.current = 0;
    const playing = st.status === "playing";
    patch({
      players: data.players,
      hostId: data.hostId,
      term,
      hostDown: false,
      hostDownSince: 0,
      rejoining: false,
      status: playing ? "playing" : data.inGame ? "connecting" : "lobby",
      inGame: !!data.inGame,
    });
    if (!hadHost && playing) gameRef.current.actions.flash(`${nameOfClient(data.hostId)} is back`);
    if (data.inGame && !playing) send({ t: "syncReq" }, peerId);
  };

  const guestOnStart = (data, peerId) => {
    if (peerId !== hostPeerRef.current || !Array.isArray(data.players)) return;
    syncedRef.current = null;
    patch({ status: "playing", inGame: true, players: data.players.map((p) => ({ ...p, connected: true })) });
    gameRef.current.actions.start({ players: data.players }, onlineFor(false, data.seed, data.rules));
    cbRef.current.onEnterGame?.();
  };

  const guestOnSync = (data, peerId) => {
    if (peerId !== hostPeerRef.current || !data.state) return;
    const st = ref.current;
    const frozen = !!gameRef.current.view.ui.frozen;
    const mine = st.status === "playing" ? gameRef.current.actions.snapshot() : null;
    if (mine && typeof data.seq === "number" && data.seq < mine.seq) {
      // We're ahead of the host (it reloaded, or missed something): hand it ours.
      send({ t: "state", state: mine.state, seq: mine.seq }, peerId);
      return;
    }
    // A join can trigger two syncs (hello and our own request); loading
    // the same position twice would only restart the animations.
    const last = syncedRef.current;
    if (!frozen && last && last.seq === data.seq && st.status === "playing" && Date.now() - last.at < 5000) return;
    syncedRef.current = { seq: data.seq, at: Date.now() };
    gameRef.current.actions.loadSync(data.state, data.seq, onlineFor(false), data.turnRemaining);
    patch({ status: "playing", inGame: true, players: data.players || st.players, hostDown: false, hostDownSince: 0, rejoining: false });
    cbRef.current.onEnterGame?.();
  };

  const guestOnPeerLeave = (peerId) => {
    peersRef.current.delete(peerId);
    if (peerId === hostPeerRef.current) hostGone("lost");
  };

  const markLeft = (clientId) => {
    if (!clientId) return;
    patch({ players: ref.current.players.map((p) => (p.clientId === clientId ? { ...p, left: true, connected: false } : p)) });
  };

  /** The host is gone. Hold the table; if they don't come back, pick a new host. */
  const hostGone = (how) => {
    hostPeerRef.current = null;
    const st = ref.current;
    if (st.status !== "playing" && st.status !== "lobby") return;
    patch({ hostDown: how, hostDownSince: Date.now() });
    if (st.status === "playing") gameRef.current.actions.setFrozen(true);
    electRounds.current = 0;
    if (how === "left") {
      after("grace", elect, 800);
      return;
    }
    after("grace", elect, HOST_GRACE_MS);
    after("rejoin", rejoin, REJOIN_AFTER_MS);
    helloLoop();
  };

  /** Re-open the room with a fresh peer: a new announcement finds a host
   *  whose link to us dropped while its page stayed up. */
  const rejoin = async () => {
    const st = ref.current;
    if (st.role !== "guest" || !st.hostDown || hostPeerRef.current || !roomRef.current) return;
    const code = st.code;
    const gen = ++connectGen.current;
    patch({ rejoining: true });
    roomRef.current.leave();
    roomRef.current = null;
    peersRef.current = new Map();
    let room;
    try {
      room = await openRoom(code, handlers);
    } catch {
      patch({ rejoining: false });
      return;
    }
    if (gen !== connectGen.current || ref.current.code !== code || ref.current.status === "idle") {
      room.leave();
      return;
    }
    roomRef.current = room;
    patch({ rejoining: false });
  };

  /**
   * Who hosts now that the host is gone: the first human in roster order
   * who is still here, the old host excepted. Everyone works it out from
   * the same list, so at most one browser steps up; if two ever do, the
   * term and seat order settle it. A candidate that waits too long on
   * someone it can see stops waiting and steps up itself.
   */
  const elect = () => {
    const st = ref.current;
    if (st.role !== "guest" || !st.hostDown || hostPeerRef.current) return;
    const state = gameRef.current.view.state;
    const isOut = (p) => !!state?.players.find((x) => x.clientId === p.clientId)?.out;
    const here = (p) => p.clientId === myIdRef.current || peerFor(p.clientId) != null;
    const candidates = st.players
      .filter((p) => p.kind === "human" && !p.left && p.clientId !== st.hostId && here(p))
      .sort((a, b) => Number(isOut(a)) - Number(isOut(b)));
    const me = candidates.findIndex((p) => p.clientId === myIdRef.current);
    if (me === 0 || (me > 0 && electRounds.current >= ELECT_PATIENCE)) {
      becomeHost();
      return;
    }
    electRounds.current += 1;
    after("elect", elect, ELECT_RETRY_MS);
  };

  const becomeHost = () => {
    const st = ref.current;
    const oldHost = st.hostId;
    const term = st.term + 1;
    rosterRef.current = st.players.map((p) => {
      const mine = p.clientId === myIdRef.current;
      const peerId = mine ? roomRef.current?.selfId || null : p.kind === "ai" ? null : peerFor(p.clientId);
      return {
        clientId: p.clientId,
        name: p.name,
        color: p.color,
        kind: p.kind,
        host: mine,
        peerId,
        connected: p.kind === "ai" || mine || !!peerId,
        left: !!p.left || (p.clientId === oldHost && st.hostDown === "left"),
      };
    });
    hostPeerRef.current = null;
    for (const key of ["grace", "rejoin", "elect", "hello", "join"]) cancel(key);
    patch({ role: "host", hostId: myIdRef.current, term, hostDown: false, hostDownSince: 0, rejoining: false });
    gameRef.current.actions.attach(onlineFor(true));
    gameRef.current.actions.setFrozen(false);
    gameRef.current.actions.flash("You're hosting the table now");
    broadcastLobby();
    if (st.status === "playing") {
      sendSync();
      // Seats that said goodbye leave the game now.
      for (const p of rosterRef.current) {
        if (!p.left) continue;
        const idx = gameIndexOf(p.clientId);
        if (idx >= 0) gameRef.current.actions.kick(idx, "left");
      }
    }
  };

  /* --- the wire ------------------------------------------------------------- */

  const handle = (data, peerId) => {
    if (!data || typeof data !== "object") return;
    const isHost = ref.current.role === "host";
    switch (data.t) {
      case "hello":
        if (data.clientId) peersRef.current.set(peerId, { clientId: data.clientId, name: data.name });
        if (isHost) hostOnHello(data, peerId);
        break;
      case "update":
        if (isHost) hostOnUpdate(data);
        break;
      case "syncReq":
        if (isHost) sendSync(peerId);
        break;
      case "stateReq": {
        const snap = ref.current.status === "playing" ? gameRef.current.actions.snapshot() : null;
        if (snap) send({ t: "state", state: snap.state, seq: snap.seq }, peerId);
        break;
      }
      case "state":
        if (isHost) hostOnState(data);
        break;
      case "lobby":
        if (isHost) hostOnLobby(data, peerId);
        else guestOnLobby(data, peerId);
        break;
      case "stale":
        if (isHost) hostOnStale(data);
        break;
      case "hostHere":
        if (isHost) hostOnHostHere(data, peerId);
        break;
      case "start":
        if (!isHost) guestOnStart(data, peerId);
        break;
      case "sync":
        if (!isHost) guestOnSync(data, peerId);
        break;
      case "roster":
        if (!isHost && peerId === hostPeerRef.current && Array.isArray(data.players)) gameRef.current.actions.setRoster(data.players);
        break;
      case "act":
        gameRef.current.actions.receiveAction(data, peerId);
        break;
      case "full":
        if (!isHost) fail(data.inGame ? "That game has already started." : "That room is full.");
        break;
      case "end":
        if (!isHost && peerId === hostPeerRef.current) exit(data.reason || "The host closed the table.");
        break;
      case "bye":
        if (isHost) hostOnBye(data, peerId);
        else if (peerId === hostPeerRef.current) {
          markLeft(data.clientId);
          hostGone("left");
        } else {
          markLeft(data.clientId);
        }
        break;
      default:
        break;
    }
  };

  const handlers = {
    onPeerJoin: (peerId) => {
      const st = ref.current;
      if (st.role === "guest") send(hello(), peerId);
      // A host introduces itself too, so two hosts (one back from a reload,
      // one that took over meanwhile) find out about each other at once.
      else if (st.role === "host" && (st.status === "lobby" || st.status === "playing")) send({ t: "hostHere", hostId: myIdRef.current, term: st.term }, peerId);
    },
    onPeerLeave: (peerId) => {
      if (ref.current.role === "host") hostOnPeerLeave(peerId);
      else guestOnPeerLeave(peerId);
    },
    onMessage: (data, peerId) => handle(data, peerId),
    onError: () => {},
  };

  const connect = async (code, role, name) => {
    leaveRoom();
    const gen = ++connectGen.current;
    patch({ ...INITIAL, myId: myIdRef.current, status: "connecting", role, code, name, error: "" });
    let room;
    try {
      room = await openRoom(code, handlers);
    } catch {
      fail("Online play needs a browser with WebRTC. Try Chrome, Safari or Firefox.");
      return false;
    }
    if (gen !== connectGen.current || ref.current.code !== code || ref.current.status !== "connecting") {
      room.leave();
      return false;
    }
    roomRef.current = room;
    setUrl(code);
    return true;
  };

  const joinTimeout = () =>
    after(
      "join",
      () => {
        if (ref.current.status === "connecting") fail("Couldn't find that table. Check the code, and that the host still has it open.");
      },
      JOIN_TIMEOUT_MS,
    );

  /* --- actions -------------------------------------------------------------- */

  const host = async (name) => {
    const code = genCode();
    const ok = await connect(code, "host", name);
    if (!ok) return;
    rosterRef.current = [
      { clientId: myIdRef.current, peerId: roomRef.current.selfId, name: uniqueName(name), color: "red", kind: "human", host: true, connected: true, left: false },
    ];
    patch({ status: "lobby", hostId: myIdRef.current, term: 1, players: publicRoster() });
  };

  const join = async (rawCode, name) => {
    const code = normalizeCode(rawCode);
    if (!code) {
      patch({ error: "Enter the six-letter room code.", code: rawCode });
      return;
    }
    const ok = await connect(code, "guest", name);
    if (!ok) return;
    joinTimeout();
    helloLoop();
  };

  /** Walk back into the table this browser was at before a reload. */
  const resume = async (record) => {
    const { code, role, name } = record;
    const ok = await connect(code, role, name);
    if (!ok) return;
    if (role === "host") {
      const seats = Array.isArray(record.roster) && record.roster.length ? record.roster : record.players || [];
      rosterRef.current = seats.map((p) => {
        const mine = p.clientId === myIdRef.current;
        return {
          ...p,
          host: mine,
          peerId: mine ? roomRef.current.selfId : null,
          connected: p.kind === "ai" || mine,
          left: !!p.left,
        };
      });
      if (!rosterRef.current.some((p) => p.clientId === myIdRef.current)) {
        rosterRef.current.unshift({ clientId: myIdRef.current, peerId: roomRef.current.selfId, name: uniqueName(name), color: nextColor(), kind: "human", host: true, connected: true, left: false });
      }
      const playing = !!record.state;
      patch({ status: playing ? "playing" : "lobby", hostId: myIdRef.current, term: record.term || 1, inGame: playing, players: publicRoster() });
      if (playing) {
        // A fresh clock: nobody pays for the host's reload.
        gameRef.current.actions.loadSync(record.state, record.seq || 0, onlineFor(true), null);
        gameRef.current.actions.setRoster(playersForGame());
        cbRef.current.onEnterGame?.();
      }
      // The guests were holding the table for us; they say hello as they see us.
      return;
    }
    patch({ hostId: record.hostId || null, term: record.term || 0, players: record.players || [] });
    if (record.state) {
      // Show the board we had, on hold, while the host finds us again.
      patch({ status: "playing", inGame: true });
      gameRef.current.actions.loadSync(record.state, record.seq || 0, onlineFor(false), null);
      gameRef.current.actions.setFrozen(true);
      cbRef.current.onEnterGame?.();
      hostGone("finding");
      cancel("rejoin"); // we just opened the room
    } else {
      joinTimeout();
      helloLoop();
    }
  };

  const leave = () => {
    const st = ref.current;
    if (!roomRef.current) {
      exit("");
      return;
    }
    if (st.role === "host" && st.status === "lobby") {
      send({ t: "end", reason: "The host closed the table." });
      exit("");
      return;
    }
    // Say goodbye first — the others act on it at once — then close the room
    // a beat later so the message gets out ahead of it.
    send({ t: "bye", clientId: myIdRef.current });
    const room = roomRef.current;
    roomRef.current = null;
    setTimeout(() => room.leave(), 150);
    exit("");
  };

  const setName = (name) => {
    const clean = String(name || "").slice(0, 12);
    patch({ name: clean });
    if (ref.current.role === "host") {
      const me = rosterRef.current.find((p) => p.clientId === myIdRef.current);
      if (me) {
        me.name = uniqueName(clean, me.clientId);
        broadcastLobby();
      }
    } else if (ref.current.role === "guest" && hostPeerRef.current) {
      send({ t: "update", clientId: myIdRef.current, name: clean }, hostPeerRef.current);
    }
  };

  const cycleColor = () => {
    const players = ref.current.players;
    const me = players.find((p) => p.clientId === myIdRef.current);
    if (!me) return;
    const used = new Set(players.filter((p) => p !== me).map((p) => p.color));
    const start = COLOR_ORDER.indexOf(me.color);
    let color = me.color;
    for (let k = 1; k <= COLOR_ORDER.length; k += 1) {
      const c = COLOR_ORDER[(start + k) % COLOR_ORDER.length];
      if (!used.has(c)) {
        color = c;
        break;
      }
    }
    if (ref.current.role === "host") {
      const mine = rosterRef.current.find((p) => p.clientId === myIdRef.current);
      if (mine) mine.color = color;
      broadcastLobby();
    } else if (hostPeerRef.current) {
      send({ t: "update", clientId: myIdRef.current, color }, hostPeerRef.current);
    }
  };

  const addComputer = () => {
    if (ref.current.role !== "host" || ref.current.status !== "lobby" || rosterRef.current.length >= MAX_PLAYERS) return;
    rosterRef.current.push({
      clientId: `ai-${randomSeed().toString(36)}`,
      peerId: null,
      name: nextAiName(),
      color: nextColor(),
      kind: "ai",
      host: false,
      connected: true,
      left: false,
    });
    broadcastLobby();
  };

  const removeComputer = (clientId) => {
    if (ref.current.role !== "host" || ref.current.status !== "lobby") return;
    rosterRef.current = rosterRef.current.filter((p) => !(p.clientId === clientId && p.kind === "ai"));
    broadcastLobby();
  };

  const startGame = () => {
    if (ref.current.role !== "host") return;
    // Seats that left for good aren't dealt in again; away seats are —
    // their owners can come back, and the clock deals with them otherwise.
    rosterRef.current = rosterRef.current.filter((p) => !p.left);
    if (rosterRef.current.length < 2) return;
    const players = playersForGame();
    const seed = randomSeed();
    const rules = { ...resolveRules(settingsRef.current.rules) };
    for (const p of rosterRef.current) if (p.kind === "human") p.connected = p.connected !== false;
    syncedRef.current = null;
    send({ t: "start", players, seed, rules, term: ref.current.term });
    patch({ status: "playing", inGame: true, players: publicRoster() });
    gameRef.current.actions.start({ players }, onlineFor(true, seed, rules));
    cbRef.current.onEnterGame?.();
  };

  /** Host: the computer takes an away seat — and gives it back if its owner returns. */
  const replaceWithAi = (clientId) => {
    if (ref.current.role !== "host") return;
    const p = rosterRef.current.find((x) => x.clientId === clientId);
    if (!p || p.kind !== "human") return;
    p.wasHuman = true;
    p.humanName = p.name;
    p.kind = "ai";
    p.name = nextAiName();
    p.connected = true;
    p.peerId = null;
    sendRoster();
  };

  /** Host: put an away seat out of the game now rather than waiting on the clock. */
  const removePlayer = (clientId) => {
    if (ref.current.role !== "host") return;
    const p = rosterRef.current.find((x) => x.clientId === clientId);
    if (!p || p.clientId === myIdRef.current) return;
    dropSeat(p, "removed");
  };

  /* --- lifecycle ------------------------------------------------------------ */

  useEffect(() => {
    let code = "";
    try {
      code = normalizeCode(new URLSearchParams(window.location.search).get("room") || "");
    } catch {}
    let cancelled = false;
    const release = holdSeat(() => (ref.current.status !== "idle" ? myIdRef.current : ""));
    (async () => {
      const id = await resolveClientId(code);
      if (cancelled) return;
      myIdRef.current = id;
      patch({ myId: id });
      if (!code) return;
      // A shared link, or our own table after a reload.
      const record = loadTable(id);
      const savedName = loadOnlineName();
      if (record && record.code === code && record.clientId === id && (record.role === "host" || record.role === "guest")) {
        cbRef.current.onBoot?.(code, true);
        resume(record);
      } else if (savedName) {
        cbRef.current.onBoot?.(code, true);
        join(code, savedName);
      } else {
        cbRef.current.onBoot?.(code, false);
      }
    })();
    const onHide = () => persist();
    // Back from the background (a phone's screen, another app): if we lost
    // the host meanwhile, don't wait the usual beat before looking again.
    const onWake = () => {
      const st = ref.current;
      if (st.role === "guest" && st.hostDown && !hostPeerRef.current && !st.rejoining) rejoin();
    };
    const onVisible = () => {
      if (document.visibilityState === "visible") onWake();
    };
    window.addEventListener("pagehide", onHide);
    window.addEventListener("online", onWake);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      cancelled = true;
      release();
      window.removeEventListener("pagehide", onHide);
      window.removeEventListener("online", onWake);
      document.removeEventListener("visibilitychange", onVisible);
      leaveRoom();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // The table on disk follows the table in memory.
  const { state: viewState, ui: viewUi } = game.view;
  useEffect(() => {
    persist();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewState, viewUi.phaseKey, net.players, net.status, net.role, net.term]);

  return {
    net,
    link: net.code ? shareLink(net.code) : "",
    isHost: net.role === "host",
    host,
    join,
    leave,
    setName,
    cycleColor,
    addComputer,
    removeComputer,
    startGame,
    playAgain: startGame,
    replaceWithAi,
    removePlayer,
  };
}
