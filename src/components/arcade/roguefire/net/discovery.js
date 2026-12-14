/**
 * Quick match: a well-known discovery room per mode and size where
 * hosts announce open rooms and joiners listen for a few seconds. No
 * server — the same peer-to-peer relay finds the players.
 */

import { openRoom } from "./transport.js";

export async function createDiscovery({ mode, size, open }) {
  const room = await open(`lobby-${mode}-${size}`, {
    onMessage: (msg) => {
      if (msg?.t === "open" && msg.code) found.set(msg.code, { ...msg, at: Date.now() });
    },
  });
  const found = new Map();
  let timer = null;
  return {
    announce(info) {
      timer = setInterval(() => room.send({ t: "open", ...info }), 1500);
      room.send({ t: "open", ...info });
    },
    /** Wait up to `ms` for an open room; resolves a code or null. */
    find(ms = 6000) {
      return new Promise((resolve) => {
        const t0 = Date.now();
        const poll = setInterval(() => {
          const fresh = [...found.values()].filter((f) => Date.now() - f.at < 6000);
          if (fresh.length) {
            clearInterval(poll);
            resolve(fresh[0].code);
          } else if (Date.now() - t0 > ms) {
            clearInterval(poll);
            resolve(null);
          }
        }, 250);
      });
    },
    leave() {
      if (timer) clearInterval(timer);
      room.leave();
    },
  };
}

export { openRoom };
