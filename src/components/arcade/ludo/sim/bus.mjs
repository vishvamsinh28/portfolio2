// An in-memory stand-in for the WebRTC room: peers in a room see each other
// join and leave, and messages arrive a little later, on the recipient's
// own tab context. A tab that closes (or reloads) leaves at once, like
// Trystero does on unload; one whose network drops is only noticed after
// a delay, like a dead ICE connection.
import { clock } from "./clock.mjs";
import { current, withTab } from "./context.mjs";

export const bus = {
  rooms: new Map(),
  n: 0,
  latency: () => 1,
  dropNoticeMs: 8000,
  join(code, handlers) {
    const selfId = `peer${++this.n}`;
    const tab = current();
    // A tab whose network is down joins a room of its own: it announces into the void.
    const key = tab?.offline ? `${code}#${tab.id}` : code;
    const room = this.rooms.get(key) || new Map();
    this.rooms.set(key, room);
    const peer = { selfId, code, handlers, alive: true, tab, room, known: new Set() };
    const others = [...room.values()];
    room.set(selfId, peer);
    tab?.peers.add(peer);
    for (const o of others) {
      clock.setTimeout(() => {
        if (o.alive && peer.alive) {
          o.known.add(selfId);
          peer.known.add(o.selfId);
          withTab(o.tab, () => o.handlers.onPeerJoin?.(selfId));
          withTab(peer.tab, () => peer.handlers.onPeerJoin?.(o.selfId));
        }
      }, 5);
    }
    const handle = {
      selfId,
      send: (data, target) => {
        if (!peer.alive) return;
        const payload = JSON.parse(JSON.stringify(data));
        const targets = target ? [peer.room.get(target)] : [...peer.room.values()].filter((p) => p !== peer);
        for (const t of targets) {
          if (!t || !t.alive) continue;
          if (this.trace) console.log(`     [${clock.now}ms] ${peer.tab?.id} -> ${t.tab?.id}: ${payload.t}${payload.kind ? ":" + payload.kind : ""}${payload.seq != null ? " seq=" + payload.seq : ""}${payload.term != null ? " term=" + payload.term : ""}`);
          clock.setTimeout(() => {
            if (t.alive && peer.alive) withTab(t.tab, () => t.handlers.onMessage(payload, selfId));
          }, this.latency(selfId, t.selfId));
        }
      },
      peers: () => [...peer.room.values()].filter((p) => p !== peer && p.alive).map((p) => p.selfId),
      leave: () => this.leave(peer, 0),
    };
    peer.handle = handle;
    return handle;
  },
  /** The network is back: a tab's isolated peers rejoin the real room. */
  reconnect(tab) {
    tab.offline = false;
    for (const peer of [...tab.peers]) {
      if (!peer.alive) continue;
      const real = this.rooms.get(peer.code) || new Map();
      this.rooms.set(peer.code, real);
      if (peer.room === real) continue;
      peer.room.delete(peer.selfId);
      const others = [...real.values()];
      real.set(peer.selfId, peer);
      peer.room = real;
      for (const o of others) {
        clock.setTimeout(() => {
          if (o.alive && peer.alive) {
            withTab(o.tab, () => o.handlers.onPeerJoin?.(peer.selfId));
            withTab(peer.tab, () => peer.handlers.onPeerJoin?.(o.selfId));
          }
        }, 5);
      }
    }
  },
  /** Tell a peer that one it knew is gone — once, and only if it still cares. */
  notifyLeave(o, goneId, ms) {
    clock.setTimeout(() => {
      if (!o.known.has(goneId)) return;
      o.known.delete(goneId);
      if (o.alive || o.vanished) withTab(o.tab, () => o.handlers.onPeerLeave?.(goneId));
    }, ms);
  },
  leave(peer, noticeMs) {
    if (!peer.alive) return;
    peer.alive = false;
    peer.room.delete(peer.selfId);
    peer.tab?.peers.delete(peer);
    for (const o of peer.room.values()) this.notifyLeave(o, peer.selfId, noticeMs + 2);
    // A tab whose network is down still finds out, once its own link times out.
    for (const other of this.vanishedPeers || []) if (other.known.has(peer.selfId)) this.notifyLeave(other, peer.selfId, this.dropNoticeMs);
  },
};
