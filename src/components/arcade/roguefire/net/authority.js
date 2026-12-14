/**
 * The match authority. Whoever runs this owns the truth: it takes one
 * input per player per tick (the latest a client sent, held if a packet
 * is late), steps the world, validates nothing a client could lie about
 * (positions, damage, score are never accepted from clients) and emits
 * snapshots. Transport-agnostic — today it runs on the hosting peer,
 * tomorrow it can run on a server.
 */

import { EMPTY_INPUT } from "../engine/input.js";
import { SNAP_EVERY, encodeSnapshot } from "./protocol.js";

export function createAuthority({ world }) {
  const last = new Map(); // pid → { seq, input }
  const queues = new Map(); // pid → [[seq, input], ...] not yet applied
  let pendingEvents = [];

  const sanitize = (inp) => ({
    mx: inp.mx > 0 ? 1 : inp.mx < 0 ? -1 : 0,
    my: inp.my > 0 ? 1 : inp.my < 0 ? -1 : 0,
    jump: !!inp.jump,
    fire: !!inp.fire,
    dash: !!inp.dash,
    gren: !!inp.gren,
    melee: !!inp.melee,
    reload: !!inp.reload,
    swap: !!inp.swap,
    act: !!inp.act,
    lock: !!inp.lock,
  });

  return {
    /** A batch of [seq, input] from a client; out-of-order and duplicates are dropped. */
    receive(pid, list) {
      if (!world.players.some((p) => p.id === pid)) return;
      let q = queues.get(pid);
      if (!q) {
        q = [];
        queues.set(pid, q);
      }
      const lastSeq = last.get(pid)?.seq ?? -1;
      for (const [seq, inp] of list) {
        if (seq <= lastSeq) continue;
        if (q.some((e) => e[0] === seq)) continue;
        q.push([seq, sanitize(inp)]);
      }
      q.sort((a, b) => a[0] - b[0]);
      if (q.length > 20) q.splice(0, q.length - 20); // a flood is not a client we trust
    },
    /** One simulation tick with the host's own input. */
    tick(localPid, localInput) {
      const inputs = {};
      for (const p of world.players) {
        if (p.id === localPid) {
          inputs[p.id] = localInput ?? EMPTY_INPUT;
          continue;
        }
        if (p.bot) continue; // brains are installed on the world
        const q = queues.get(p.id);
        if (q && q.length) {
          // Apply exactly one queued input per tick so the client's replay matches ours.
          const [seq, inp] = q.shift();
          last.set(p.id, { seq, input: inp });
          inputs[p.id] = inp;
        } else {
          const l = last.get(p.id);
          inputs[p.id] = l ? l.input : EMPTY_INPUT; // hold the last input through a hiccup
        }
      }
      world.step(inputs);
      pendingEvents.push(...world.drain());
      return world.tick % SNAP_EVERY === 0;
    },
    snapshot() {
      const acks = {};
      for (const [pid, l] of last) acks[pid] = l.seq;
      const snap = encodeSnapshot(world, pendingEvents, acks);
      pendingEvents = [];
      return snap;
    },
    /** Events the host itself should hear (it is also a player). */
    takeEvents() {
      const out = pendingEvents;
      pendingEvents = [];
      return out;
    },
    peekEvents: () => pendingEvents,
    lastSeq: (pid) => last.get(pid)?.seq ?? -1,
    forget(pid) {
      last.delete(pid);
      queues.delete(pid);
    },
  };
}
