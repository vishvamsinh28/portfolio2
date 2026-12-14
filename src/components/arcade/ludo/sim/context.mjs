// Per-tab context (which "browser" a piece of hook code belongs to), carried
// across awaits and timers with AsyncLocalStorage, plus the browser globals
// the hooks touch: storage, window, document.
import { AsyncLocalStorage } from "node:async_hooks";

export const als = new AsyncLocalStorage();
export const current = () => als.getStore() || null;
export const withTab = (tab, fn) => als.run(tab, fn);

class Storage {
  constructor() {
    this.m = new Map();
  }
  getItem(k) {
    return this.m.has(k) ? this.m.get(k) : null;
  }
  setItem(k, v) {
    this.m.set(k, String(v));
  }
  removeItem(k) {
    this.m.delete(k);
  }
  key(i) {
    return [...this.m.keys()][i] ?? null;
  }
  get length() {
    return this.m.size;
  }
}

let tabSeq = 0;
export class Browser {
  constructor(name) {
    this.name = name;
    this.localStorage = new Storage();
  }
}
export class Tab {
  constructor(browser, { search = "", session = null } = {}) {
    this.id = `${browser.name}#${++tabSeq}`;
    this.browser = browser;
    this.search = search;
    this.sessionStorage = session || new Storage();
    this.peers = new Set();
    this.channels = new Set();
    this.listeners = new Map();
    this.url = "";
  }
  fire(type) {
    for (const fn of this.listeners.get(type) || []) fn({ type });
  }
}

const need = () => {
  const t = current();
  if (!t) throw new Error("no tab context");
  return t;
};

Object.defineProperty(globalThis, "localStorage", { get: () => need().browser.localStorage, configurable: true });
Object.defineProperty(globalThis, "sessionStorage", { get: () => need().sessionStorage, configurable: true });
const channels = new Set();
globalThis.BroadcastChannel = class BroadcastChannel {
  constructor(name) {
    this.name = name;
    this.tab = need();
    this.onmessage = null;
    this.open = true;
    channels.add(this);
    this.tab.channels.add(this);
  }
  postMessage(data) {
    if (!this.open) return;
    for (const ch of channels) {
      if (ch === this || !ch.open || ch.name !== this.name || ch.tab.browser !== this.tab.browser) continue;
      const payload = JSON.parse(JSON.stringify(data));
      setTimeout(() => {
        if (ch.open) withTab(ch.tab, () => ch.onmessage?.({ data: payload }));
      }, 0);
    }
  }
  close() {
    this.open = false;
    channels.delete(this);
    this.tab.channels.delete(this);
  }
};

const listen = (type, fn) => {
  const t = current();
  if (!t) return;
  if (!t.listeners.has(type)) t.listeners.set(type, new Set());
  t.listeners.get(type).add(fn);
};
const unlisten = (type, fn) => {
  const t = current();
  t?.listeners.get(type)?.delete(fn);
};

globalThis.window = {
  get location() {
    return { search: current()?.search || "", origin: "http://localhost" };
  },
  history: {
    state: null,
    replaceState(_s, _t, url) {
      const t = current();
      if (t) t.url = url;
    },
  },
  addEventListener: listen,
  removeEventListener: unlisten,
};
globalThis.document = {
  visibilityState: "visible",
  addEventListener: listen,
  removeEventListener: unlisten,
  body: { style: {} },
};
