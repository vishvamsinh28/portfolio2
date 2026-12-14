// Just enough of React's hooks to run the game's two hooks headless: slots
// in call order, state setters that schedule a re-render on a microtask,
// effects re-run when their deps change, cleanups on unmount.
import { withTab } from "./context.mjs";

let active = null;
const slot = () => {
  const inst = active;
  if (!inst) throw new Error("hook outside render");
  const s = inst.slots[inst.cursor] || (inst.slots[inst.cursor] = { has: false });
  inst.cursor += 1;
  return s;
};
const same = (a, b) => !!a && !!b && a.length === b.length && a.every((v, i) => Object.is(v, b[i]));

export function useState(init) {
  const s = slot();
  const inst = active;
  if (!s.has) {
    s.has = true;
    s.value = typeof init === "function" ? init() : init;
    s.set = (v) => {
      const nv = typeof v === "function" ? v(s.value) : v;
      if (Object.is(nv, s.value)) return;
      s.value = nv;
      inst.schedule();
    };
  }
  return [s.value, s.set];
}
export function useRef(init) {
  const s = slot();
  if (!s.has) {
    s.has = true;
    s.value = { current: init };
  }
  return s.value;
}
export function useMemo(fn, deps) {
  const s = slot();
  if (!s.has || !same(s.deps, deps)) {
    s.has = true;
    s.deps = deps;
    s.value = fn();
  }
  return s.value;
}
export const useCallback = (fn, deps) => useMemo(() => fn, deps);
export function useEffect(fn, deps) {
  const s = slot();
  const run = !s.has || !deps || !same(s.deps, deps);
  s.has = true;
  s.deps = deps;
  if (run) active.pending.push({ s, fn });
}
export const useLayoutEffect = useEffect;

export function mount(renderFn, tab) {
  const inst = {
    slots: [],
    cursor: 0,
    pending: [],
    scheduled: false,
    result: null,
    tab,
    mounted: true,
    renders: 0,
    render() {
      if (!this.mounted) return;
      withTab(this.tab, () => {
        const prev = active;
        active = this;
        this.cursor = 0;
        this.pending = [];
        try {
          this.result = renderFn();
        } finally {
          active = prev;
        }
        this.renders += 1;
        const pend = this.pending;
        this.pending = [];
        for (const { s, fn } of pend) {
          if (typeof s.cleanup === "function") s.cleanup();
          s.cleanup = fn();
        }
      });
    },
    schedule() {
      if (this.scheduled || !this.mounted) return;
      this.scheduled = true;
      queueMicrotask(() => {
        this.scheduled = false;
        this.render();
      });
    },
    unmount() {
      if (!this.mounted) return;
      this.mounted = false;
      withTab(this.tab, () => {
        for (const s of this.slots) {
          if (typeof s.cleanup === "function") s.cleanup();
          s.cleanup = null;
        }
      });
    },
  };
  inst.render();
  return inst;
}

export default { useState, useRef, useMemo, useEffect, useCallback, useLayoutEffect };
