/**
 * The wire, behind one small interface so the backend can be swapped:
 *   room = await openRoom(code, handlers)   → { selfId, send(msg, [to]), peers(), leave() }
 * The default backend is peer-to-peer WebRTC through Trystero (handshake
 * over public relays, then direct, with a TURN fallback for carrier NAT).
 * A fake in-memory backend with latency, jitter and loss serves the sims.
 */

const APP_ID = "vishvam-me-roguefire-v1";
const TURN = [
  {
    urls: ["turn:openrelay.metered.ca:80", "turn:openrelay.metered.ca:443", "turns:openrelay.metered.ca:443"],
    username: "openrelayproject",
    credential: "openrelayproject",
  },
];

export const roomIdFor = (code) => `roguefire-${code}`;

export async function openRoom(code, { onPeerJoin, onPeerLeave, onMessage, onError }) {
  const { joinRoom, selfId } = await import("trystero");
  const room = joinRoom({ appId: APP_ID, turnConfig: TURN }, roomIdFor(code), { onJoinError: (details) => onError?.(details) });
  // Same wire shape the Ludo table uses: makeAction returns an object with
  // send() and an onMessage setter; peer hooks are assigned.
  const msg = room.makeAction("m");
  msg.onMessage = (data, meta) => {
    if (data && typeof data === "object") onMessage(data, meta?.peerId ?? meta);
  };
  room.onPeerJoin = (peerId) => onPeerJoin?.(peerId);
  room.onPeerLeave = (peerId) => onPeerLeave?.(peerId);
  return {
    selfId,
    send: (data, target) => {
      try {
        const p = target ? msg.send(data, { target }) : msg.send(data);
        if (p && typeof p.catch === "function") p.catch(() => {});
      } catch {}
    },
    peers: () => Object.keys(room.getPeers()),
    leave: () => {
      try {
        room.leave();
      } catch {}
    },
  };
}

/* --- the sims' network: an in-memory hub ------------------------------ */

export function createFakeHub({ latency = 60, jitter = 20, loss = 0 } = {}) {
  const rooms = new Map();
  let clock = 0;
  const queue = []; // {at, fn}
  const rng = { next: () => Math.random() };
  const hub = {
    /** Advance virtual time and deliver what is due. */
    advance(ms) {
      clock += ms;
      queue.sort((a, b) => a.at - b.at);
      while (queue.length && queue[0].at <= clock) queue.shift().fn();
    },
    get now() {
      return clock;
    },
    setNet: (o) => {
      latency = o.latency ?? latency;
      jitter = o.jitter ?? jitter;
      loss = o.loss ?? loss;
    },
    open(code, id, handlers) {
      let members = rooms.get(code);
      if (!members) {
        members = new Map();
        rooms.set(code, members);
      }
      const me = { id, handlers, alive: true };
      const deliver = (to, fn) => {
        if (loss > 0 && rng.next() < loss) return;
        queue.push({ at: clock + latency + (rng.next() * 2 - 1) * jitter, fn: () => to.alive && fn() });
      };
      for (const other of members.values()) {
        deliver(other, () => other.handlers.onPeerJoin?.(id));
        deliver(me, () => me.handlers.onPeerJoin?.(other.id));
      }
      members.set(id, me);
      return {
        selfId: id,
        send: (data, target) => {
          const payload = JSON.parse(JSON.stringify(data));
          for (const other of members.values()) {
            if (other === me) continue;
            if (target && other.id !== target) continue;
            deliver(other, () => other.handlers.onMessage?.(payload, id));
          }
        },
        peers: () => [...members.keys()].filter((k) => k !== id),
        leave: () => {
          me.alive = false;
          members.delete(id);
          for (const other of members.values()) deliver(other, () => other.handlers.onPeerLeave?.(id));
        },
      };
    },
  };
  return hub;
}
