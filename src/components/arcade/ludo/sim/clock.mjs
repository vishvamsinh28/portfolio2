// Virtual time. Every timer the hooks set lands here; advance() runs them in
// order, flushing microtasks between, so a 45-second grace period costs nothing.
import { als } from "./context.mjs";

const realSetImmediate = setImmediate;
const BASE = 1_700_000_000_000;

export const clock = {
  now: 0,
  timers: [],
  seq: 0,
  setTimeout(fn, ms = 0, ...args) {
    const id = ++this.seq;
    this.timers.push({ id, at: this.now + Math.max(0, Number(ms) || 0), fn, args, store: als.getStore() });
    return id;
  },
  clearTimeout(id) {
    this.timers = this.timers.filter((t) => t.id !== id);
  },
  setInterval(fn, ms = 0) {
    const id = ++this.seq;
    const store = als.getStore();
    const tick = () => {
      fn();
      if (this.timers.some((t) => t.id === id)) return;
      this.timers.push({ id, at: this.now + Math.max(1, Number(ms) || 1), fn: tick, args: [], store });
    };
    this.timers.push({ id, at: this.now + Math.max(1, Number(ms) || 1), fn: tick, args: [], store });
    return id;
  },
  clearInterval(id) {
    this.clearTimeout(id);
  },
  async advance(ms) {
    const end = this.now + ms;
    for (;;) {
      const due = this.timers.filter((t) => t.at <= end).sort((a, b) => a.at - b.at || a.id - b.id);
      if (due.length === 0) break;
      const next = due[0];
      this.timers = this.timers.filter((t) => t !== next);
      this.now = next.at;
      als.run(next.store, () => next.fn(...next.args));
      await flush();
    }
    this.now = end;
    await flush();
  },
};

export const flush = async () => {
  for (let i = 0; i < 6; i += 1) await new Promise((r) => realSetImmediate(r));
};

globalThis.setTimeout = (fn, ms, ...a) => clock.setTimeout(fn, ms, ...a);
globalThis.clearTimeout = (id) => clock.clearTimeout(id);
globalThis.setInterval = (fn, ms) => clock.setInterval(fn, ms);
globalThis.clearInterval = (id) => clock.clearInterval(id);
globalThis.requestAnimationFrame = (fn) => clock.setTimeout(() => fn(clock.now), 16);
globalThis.cancelAnimationFrame = (id) => clock.clearTimeout(id);
Date.now = () => BASE + clock.now;
globalThis.performance = { now: () => clock.now };
