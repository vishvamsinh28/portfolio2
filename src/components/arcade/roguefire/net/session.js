/**
 * An online session: the lobby (roster, ready, settings) and then the
 * match, from either side. The host session owns the authority and the
 * real world; a client session owns a mirrored world with prediction.
 * Both expose the same small surface the runtime loop drives:
 *   step(localInput), frame(dt), world, localId, leave(), status
 */

import { createWorld } from "../engine/world.js";
import { createWarzone } from "../engine/warzone.js";
import { createBotBrain } from "../engine/bot.js";
import { getLevel } from "../content/levels/index.js";
import { createAuthority } from "./authority.js";
import { createClient } from "./client.js";
import { PROTO, SNAP_EVERY, decodeInputs } from "./protocol.js";
import { TEAM } from "../core/constants.js";

const HOST_PID = 0;

/** Shared lobby bookkeeping. */
function makeRoster() {
  return { players: [], settings: { mode: "coop", level: 1, map: "yard", teamSize: 2 }, started: false };
}

export function createHostSession({ room, me, mode, settings, onRoster, onStart, onEnd, onStatus }) {
  const roster = makeRoster();
  roster.settings = { ...roster.settings, mode, ...settings };
  roster.players.push({ pid: HOST_PID, peer: room.selfId, name: me.name, skin: me.skin, loadout: me.loadout, mods: me.mods, wmods: me.wmods, team: TEAM.ALPHA, ready: true, host: true });
  let nextPid = 1;
  let world = null;
  let authority = null;
  let status = "lobby";
  const state = { world: null, localId: HOST_PID, canPause: false, status: () => status, roster, peers: () => room.peers().length };

  const broadcastRoster = () => {
    room.send({ t: "roster", v: PROTO, players: roster.players.map(({ pid, peer, name, skin, team, ready, host }) => ({ pid, peer, name, skin, team, ready, host })), settings: roster.settings, hostPid: HOST_PID });
    onRoster?.(roster);
  };

  const handlers = {
    onPeerJoin: () => {},
    onPeerLeave: (peer) => {
      const entry = roster.players.find((p) => p.peer === peer);
      if (!entry) return;
      roster.players = roster.players.filter((p) => p !== entry);
      if (world) {
        const p = world.players.find((x) => x.id === entry.pid);
        if (p) {
          // Their seat becomes a bot so the match carries on.
          p.bot = true;
          p.name = `${entry.name} (bot)`;
          world.setBrain(p.id, createBotBrain({ skill: 0.5 }));
          authority.forget(p.id);
        }
        world.emit?.({ type: "event", title: `${entry.name} LEFT`, sub: "a bot takes over" });
      }
      broadcastRoster();
    },
    onMessage: (msg, peer) => {
      if (!msg || typeof msg !== "object") return;
      if (msg.t === "hi") {
        if (roster.started) {
          room.send({ t: "full", reason: "started" }, peer);
          return;
        }
        const max = roster.settings.mode === "warzone" ? roster.settings.teamSize * 2 : 2;
        if (roster.players.length >= max) {
          room.send({ t: "full", reason: "full" }, peer);
          return;
        }
        const alpha = roster.players.filter((p) => p.team === TEAM.ALPHA).length;
        const bravo = roster.players.filter((p) => p.team === TEAM.BRAVO).length;
        const team = roster.settings.mode === "warzone" ? (alpha <= bravo ? TEAM.ALPHA : TEAM.BRAVO) : TEAM.PLAYERS;
        const existing = roster.players.find((p) => p.peer === peer);
        if (existing) Object.assign(existing, { name: String(msg.name || "Guest").slice(0, 12), skin: msg.skin | 0, loadout: msg.loadout, mods: msg.mods, wmods: msg.wmods });
        else roster.players.push({ pid: nextPid++, peer, name: String(msg.name || "Guest").slice(0, 12), skin: msg.skin | 0, loadout: msg.loadout, mods: msg.mods, wmods: msg.wmods, team, ready: false, host: false });
        roster.players[0].team = roster.settings.mode === "warzone" ? TEAM.ALPHA : TEAM.PLAYERS;
        broadcastRoster();
      } else if (msg.t === "ready") {
        const p = roster.players.find((x) => x.peer === peer);
        if (!p) return;
        p.ready = !!msg.ready;
        if (msg.team === TEAM.ALPHA || msg.team === TEAM.BRAVO) p.team = msg.team;
        if (msg.skin != null) p.skin = msg.skin | 0;
        broadcastRoster();
      } else if (msg.t === "in" && authority) {
        const p = roster.players.find((x) => x.peer === peer);
        if (!p || msg.pid !== p.pid) return; // only your own seat
        authority.receive(p.pid, decodeInputs(msg));
      } else if (msg.t === "leave") {
        handlers.onPeerLeave(peer);
      }
    },
  };

  const start = () => {
    const s = roster.settings;
    const seed = (Math.random() * 0xffffffff) >>> 0;
    const players = roster.players.map((p, i) => ({ id: p.pid, slot: i, name: p.name, skin: p.skin, team: s.mode === "warzone" ? p.team : TEAM.PLAYERS, loadout: p.loadout, mods: p.mods, wmods: p.wmods }));
    if (s.mode === "warzone") {
      world = createWarzone({ mapId: s.map, teamSize: s.teamSize, players, seed, localId: HOST_PID }).world;
    } else {
      const level = getLevel(s.level);
      world = createWorld({ level, mode: "coop", players, seed, opts: { lives: 5 } });
    }
    authority = createAuthority({ world });
    roster.started = true;
    status = "playing";
    state.world = world;
    const peerOf = (pid) => roster.players.find((r) => r.pid === pid)?.peer ?? null;
    const startMsg = { t: "start", v: PROTO, mode: s.mode, level: s.level, map: s.map, teamSize: s.teamSize, seed, players: world.players.map((p) => ({ id: p.id, slot: p.slot, name: p.name, skin: p.skin, team: p.team, bot: !!p.bot, peer: peerOf(p.id), loadout: { weapons: p.weapons.map((w) => w.id), grenade: p.grenadeType }, mods: p.mods, wmods: p.wmods })) };
    room.send(startMsg);
    // Late acknowledgement: resend once so a peer whose channel was still settling gets it.
    setTimeout(() => room.send(startMsg), 800);
    onStart?.(world);
  };

  return Object.assign(state, {
    handlers,
    isHost: true,
    broadcastRoster,
    setSettings(patch) {
      roster.settings = { ...roster.settings, ...patch };
      broadcastRoster();
    },
    setMe(patch) {
      Object.assign(roster.players[0], patch);
      broadcastRoster();
    },
    canStart: () => roster.players.length >= 1 && roster.players.every((p) => p.ready),
    start,
    step(localInput) {
      if (!world) return;
      const due = authority.tick(HOST_PID, localInput);
      // The host hears its own world too: hand the tick's events back before
      // the snapshot (which ships and clears them) or instead of it.
      const evs = authority.peekEvents();
      for (const ev of evs) world.events.push(ev);
      if (due) room.send(authority.snapshot());
      else authority.takeEvents();
    },
    /** After a match, the lobby again: clients get a fresh start message later. */
    backToLobby() {
      roster.started = false;
      world = null;
      authority = null;
      state.world = null;
      status = "lobby";
      for (const p of roster.players) if (!p.host) p.ready = false;
      broadcastRoster();
    },
    drain: () => world?.drain() ?? [],
    frame() {},
    leave() {
      try {
        room.send({ t: "leave" });
      } catch {}
      room.leave();
      status = "left";
    },
    endMatch() {
      status = "over";
    },
    get world() {
      return world;
    },
    onStatus,
  });
}

export function createClientSession({ room, me, onRoster, onStart, onEnd, onFull }) {
  const roster = makeRoster();
  let client = null;
  let status = "joining";
  let myPid = null;
  let hostPeer = null;
  let helloTimer = null;
  let lastStartSeed = null;
  const state = { world: null, localId: null, canPause: false, status: () => status, roster, isHost: false, peers: () => room.peers().length };

  const hello = () => room.send({ t: "hi", v: PROTO, name: me.name, skin: me.skin, loadout: me.loadout, mods: me.mods, wmods: me.wmods });

  const handlers = {
    onPeerJoin: (peer) => {
      // The first peer we meet is (probably) the host; say hello to everyone.
      if (!hostPeer) hostPeer = peer;
      hello();
    },
    onPeerLeave: (peer) => {
      if (peer === hostPeer) {
        status = "hostLeft";
        onEnd?.("host");
      }
    },
    onMessage: (msg, peer) => {
      if (!msg || typeof msg !== "object") return;
      if (msg.t === "roster") {
        hostPeer = peer;
        roster.players = msg.players;
        roster.settings = msg.settings;
        const mine = roster.players.find((p) => p.peer === room.selfId);
        if (mine) myPid = mine.pid;
        status = "lobby";
        onRoster?.(roster);
      } else if (msg.t === "full") {
        status = "full";
        onFull?.(msg.reason);
      } else if (msg.t === "start") {
        if (client) return;
        if (msg.seed === lastStartSeed) return;
        lastStartSeed = msg.seed;
        const players = msg.players;
        const mine = players.find((p) => p.peer === room.selfId);
        if (mine) myPid = mine.id;
        if (myPid == null) return; // not our match
        client = createClient({ level: msg.mode === "warzone" ? null : getLevel(msg.level), mode: msg.mode === "warzone" ? "warzone" : "coop", players, seed: msg.seed, localId: myPid, mapId: msg.map, teamSize: msg.teamSize });
        state.world = client.world;
        state.localId = myPid;
        status = "playing";
        roster.started = true;
        onStart?.(client.world);
      } else if (msg.t === "snap" && client) {
        client.apply(msg);
      }
    },
  };

  helloTimer = setInterval(() => {
    if (status === "joining") hello();
    else clearInterval(helloTimer);
  }, 1500);

  return Object.assign(state, {
    handlers,
    setReady(ready, extra = {}) {
      room.send({ t: "ready", ready, ...extra });
    },
    step(localInput) {
      if (!client) return;
      const msg = client.step(localInput);
      room.send(msg, hostPeer ?? undefined);
    },
    drain: () => client?.world.drain() ?? [],
    frame(dt) {
      client?.frame(dt);
      const s = client?.stalledFor ?? 0;
      if (client && s > 2 && status === "playing") status = "stalled";
      else if (client && s <= 2 && status === "stalled") status = "playing";
      if (client && s > 25) {
        status = "hostLost";
        onEnd?.("timeout");
      }
    },
    backToLobby() {
      client = null;
      state.world = null;
      status = "lobby";
      roster.started = false;
    },
    leave() {
      clearInterval(helloTimer);
      try {
        room.send({ t: "leave" });
      } catch {}
      room.leave();
      status = "left";
    },
    get world() {
      return client?.world ?? null;
    },
    get myPid() {
      return myPid;
    },
  });
}

export { SNAP_EVERY };
