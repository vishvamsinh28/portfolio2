/**
 * The online table, headless. Fake React hooks, a virtual clock and an
 * in-memory room stand in for the browser so the two hooks that run a
 * table (use-ludo, use-online) can be driven through reloads, closed
 * tabs, dead networks and host handovers in milliseconds. Run:
 *
 *   npm run sim:ludo
 */
import "./context.mjs";
import "./clock.mjs";
import { Browser, Tab, withTab } from "./context.mjs";
import { clock, flush } from "./clock.mjs";
import { bus } from "./bus.mjs";
import { mount } from "./fake-react.mjs";

const { useLudo } = await import("../use-ludo.js");
const { useOnline } = await import("../use-online.js");

export { Browser, clock, bus, flush, withTab };

const SETTINGS = { sound: false, music: false, speed: "fast", aiLevel: "easy", aiPace: "quick", autoMoveSingle: false, rules: {} };

export function openTab(browser, { search = "", session = null, name = "" } = {}) {
  const tab = new Tab(browser, { search, session });
  if (name) withTab(tab, () => localStorage.setItem("ludo-online-name", name));
  const settingsRef = { current: { ...SETTINGS } };
  const audioRef = { current: null };
  const events = [];
  const inst = mount(() => {
    const game = useLudo({ settingsRef, audioRef });
    const online = useOnline({
      game,
      settingsRef,
      onEnterGame: () => events.push("enter"),
      onLeft: (m) => events.push(`left:${m}`),
      onBoot: (code, auto) => events.push(`boot:${code}:${auto}`),
    });
    return { game, online };
  }, tab);
  const t = {
    tab,
    inst,
    events,
    browser,
    get game() {
      return inst.result.game;
    },
    get online() {
      return inst.result.online;
    },
    get net() {
      return inst.result.online.net;
    },
    get state() {
      return inst.result.game.view.state;
    },
    get ui() {
      return inst.result.game.view.ui;
    },
    get peerId() {
      return [...tab.peers][0]?.selfId || null;
    },
    call(fn) {
      return withTab(tab, () => fn(inst.result));
    },
    /** The tab is closed or reloaded: the page dies and the room hears a leave at once. */
    close() {
      inst.mounted = false;
      for (const p of [...tab.peers]) bus.leave(p, 0);
      for (const ch of [...tab.channels]) ch.close();
    },
    /** The network is gone: the page lives on, but nobody hears anything until connections time out. */
    vanish() {
      tab.offline = true;
      for (const p of [...tab.peers]) bus.vanish(p, bus.dropNoticeMs);
    },
    /** The network is back. */
    online() {
      bus.reconnect(tab);
    },
    /** Reload: same sessionStorage, fresh page at the current URL. */
    reload() {
      this.close();
      return this.reopenSame();
    },
    /** The page after a reload: same sessionStorage, at the URL the tab had. */
    reopenSame() {
      const search = tab.url.includes("?") ? tab.url.slice(tab.url.indexOf("?")) : "";
      return openTab(browser, { search, session: tab.sessionStorage });
    },
    /** A brand-new tab in this browser opening the table's link. */
    reopen(code) {
      return openTab(browser, { search: `?room=${code}` });
    },
  };
  return t;
}

/** Let virtual time pass, settling shell throws (the tray's job in the real UI). */
export async function run(tabs, ms) {
  const end = clock.now + ms;
  while (clock.now < end) {
    await clock.advance(Math.min(40, end - clock.now));
    for (const t of tabs) if (t.inst.mounted && t.state && t.ui.phase === "throwing") t.call(({ game }) => game.actions.onThrowSettled());
    await flush();
  }
}

/** Take the standing prompt on this tab, if it owns the seat on turn. */
export function play(tab) {
  const { state, ui } = tab.game.view;
  if (!state || !tab.inst.mounted || ui.frozen || ui.paused) return false;
  const me = state.players[state.current];
  if (me.kind !== "human" || !tab.game.isLocal(state.current)) return false;
  if (ui.phase === "throw") {
    tab.call(({ game }) => game.actions.throwKodi());
    return true;
  }
  if (ui.phase === "select") {
    const mv = state.moves[0];
    if (!mv) return false;
    tab.call(({ game }) => game.actions.selectPiece(mv.piece));
    return true;
  }
  return false;
}

/** A number of actions (throws and moves), taken by whoever is on turn. */
export async function playActions(tabs, count, ms = 1200) {
  let done = 0;
  for (let i = 0; i < count * 4 && done < count; i += 1) {
    let acted = false;
    for (const t of tabs) if (play(t)) acted = true;
    if (acted) done += 1;
    // Nobody here owns the seat on turn (it's away, or the computer's): let the clock run.
    await run(tabs, acted ? ms : 62000);
  }
  return done;
}

export const digest = (state) =>
  state
    ? JSON.stringify({
        pieces: state.pieces.map((p) => [p.id, p.step]),
        current: state.current,
        phase: state.phase,
        turn: state.turn,
        players: state.players.map((p) => [p.kind, p.out, p.strikes]),
        winner: state.winner,
      })
    : "none";

export function sameState(tabs, label = "") {
  const live = tabs.filter((t) => t.inst.mounted && t.state);
  const d = live.map((t) => digest(t.state));
  for (let i = 1; i < d.length; i += 1) {
    if (d[i] !== d[0]) throw new Error(`${label} tables differ: ${live[0].tab.id} vs ${live[i].tab.id}\n${d[0]}\n${d[i]}`);
  }
  const seqs = live.map((t) => t.game.actions.snapshot()?.seq);
  if (new Set(seqs).size > 1) throw new Error(`${label} seqs differ: ${seqs.join(",")}`);
  return d[0];
}

bus.vanishedPeers = new Set();
bus.vanish = (peer, noticeMs) => {
  if (!peer.alive) return;
  peer.alive = false;
  peer.vanished = true;
  bus.vanishedPeers.add(peer);
  peer.room.delete(peer.selfId);
  peer.tab?.peers.delete(peer);
  // Both ends notice once their links time out — everyone this peer was
  // connected to, including one that has just left itself.
  for (const o of peer.room.values()) bus.notifyLeave(o, peer.selfId, noticeMs);
  for (const id of [...peer.known]) bus.notifyLeave(peer, id, noticeMs);
};
