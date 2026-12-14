/**
 * The wire. Online rooms are peer-to-peer WebRTC via Trystero: peers
 * find each other through public Nostr relays (only the handshake goes
 * through them, encrypted), then talk directly. No server of our own,
 * no keys, nothing to deploy — a room is just a six-letter code, and a
 * link carries it. A free public TURN relay is listed so phones behind
 * carrier NAT can still connect; swap in Cloudflare's if it ever
 * misbehaves.
 */

const APP_ID = "vishvam-me-ludo-v1";

export const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export const CODE_LENGTH = 6;

/** Open Relay Project's public TURN servers (metered.ca). */
const TURN = [
  {
    urls: ["turn:openrelay.metered.ca:80", "turn:openrelay.metered.ca:443", "turns:openrelay.metered.ca:443"],
    username: "openrelayproject",
    credential: "openrelayproject",
  },
];

export function genCode() {
  const out = [];
  const bytes = new Uint8Array(CODE_LENGTH);
  if (typeof crypto !== "undefined" && crypto.getRandomValues) crypto.getRandomValues(bytes);
  else for (let i = 0; i < CODE_LENGTH; i += 1) bytes[i] = Math.floor(Math.random() * 256);
  for (let i = 0; i < CODE_LENGTH; i += 1) out.push(CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length]);
  return out.join("");
}

/** Uppercase and strip separators. Codes never contain the look-alikes
 *  (0/O, 1/I/L), so anything else typed is simply not a code. */
export function normalizeCode(raw) {
  const code = String(raw || "")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "");
  if (code.length !== CODE_LENGTH) return "";
  for (const ch of code) if (!CODE_ALPHABET.includes(ch)) return "";
  return code;
}

export const roomIdFor = (code) => `ludo-${code}`;

export const shareLink = (code) =>
  `${typeof window !== "undefined" ? window.location.origin : ""}/arcade/ludo?room=${code}`;

/* --- what a browser remembers about its table --------------------------- */

const CLIENT_KEY = "ludo-client";
/** One record per seat, so two tabs of one browser at the same table
 *  (a host and a guest, say) never overwrite each other. */
const TABLE_PREFIX = "ludo-table:";
const SEAT_CHANNEL = "ludo-seat";
/** A remembered table older than this is stale: the others have moved on. */
export const TABLE_TTL = 15 * 60 * 1000;

const newId = () =>
  typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : `c-${Date.now()}-${Math.random().toString(36).slice(2)}`;

/** This tab's id, if it has one already (it survives a reload). */
export function loadClientId() {
  try {
    return sessionStorage.getItem(CLIENT_KEY) || "";
  } catch {
    return "";
  }
}

function storeClientId(id) {
  try {
    sessionStorage.setItem(CLIENT_KEY, id);
  } catch {}
}

const parseTable = (raw) => {
  try {
    const rec = JSON.parse(raw || "null");
    if (!rec || rec.v !== 1 || !rec.code || !rec.clientId) return null;
    if (Date.now() - (rec.at || 0) > TABLE_TTL) return null;
    return rec;
  } catch {
    return null;
  }
};

/** The table a seat (client id) was at — host or guest — or null. */
export function loadTable(clientId) {
  if (!clientId) return null;
  try {
    return parseTable(localStorage.getItem(TABLE_PREFIX + clientId));
  } catch {
    return null;
  }
}

/** Every remembered table, newest first (stale ones are dropped on the way). */
function allTables() {
  const out = [];
  try {
    for (let i = localStorage.length - 1; i >= 0; i -= 1) {
      const key = localStorage.key(i);
      if (!key || !key.startsWith(TABLE_PREFIX)) continue;
      const rec = parseTable(localStorage.getItem(key));
      if (rec) out.push(rec);
      else localStorage.removeItem(key);
    }
  } catch {}
  return out.sort((a, b) => (b.at || 0) - (a.at || 0));
}

export function saveTable(record) {
  try {
    localStorage.setItem(TABLE_PREFIX + record.clientId, JSON.stringify({ ...record, v: 1, at: Date.now() }));
  } catch {}
}

export function clearTable(clientId) {
  if (!clientId) return;
  try {
    localStorage.removeItem(TABLE_PREFIX + clientId);
  } catch {}
}

/**
 * Is the seat with this client id held by another open tab of this
 * browser? Tabs at a table answer on a BroadcastChannel; silence means
 * the tab that held it is gone (closed, crashed) and this one may take
 * the seat over.
 */
export function seatIsLive(clientId, waitMs = 450) {
  return new Promise((resolve) => {
    if (typeof BroadcastChannel === "undefined") {
      resolve(false);
      return;
    }
    let channel;
    try {
      channel = new BroadcastChannel(SEAT_CHANNEL);
    } catch {
      resolve(false);
      return;
    }
    let timer = null;
    const done = (live) => {
      clearTimeout(timer);
      try {
        channel.close();
      } catch {}
      resolve(live);
    };
    timer = setTimeout(() => done(false), waitMs);
    channel.onmessage = (event) => {
      if (event.data?.a === "mine" && event.data.clientId === clientId) done(true);
    };
    channel.postMessage({ q: "own", clientId });
  });
}

/** Answer other tabs asking whether this one holds a seat. Returns a disposer. */
export function holdSeat(getClientId) {
  if (typeof BroadcastChannel === "undefined") return () => {};
  let channel;
  try {
    channel = new BroadcastChannel(SEAT_CHANNEL);
  } catch {
    return () => {};
  }
  channel.onmessage = (event) => {
    const id = getClientId();
    if (id && event.data?.q === "own" && event.data.clientId === id) channel.postMessage({ a: "mine", clientId: id });
  };
  return () => {
    try {
      channel.close();
    } catch {}
  };
}

/**
 * Who this tab is. A tab keeps its id across reloads, so a refresh walks
 * straight back into its seat. A brand-new tab opening the link to the
 * table this browser last sat at inherits that seat too — unless the
 * old tab is still open, in which case this is a second player on the
 * same device and gets an id of its own.
 */
export async function resolveClientId(code) {
  const existing = loadClientId();
  if (existing) return existing;
  if (code) {
    for (const table of allTables()) {
      if (table.code !== code) continue;
      if (await seatIsLive(table.clientId)) continue;
      storeClientId(table.clientId);
      return table.clientId;
    }
  }
  const id = newId();
  storeClientId(id);
  return id;
}

/**
 * Join a room. Resolves to a small handle: send(data, [toPeerId]),
 * peers(), leave(), selfId. Trystero is loaded on demand so the shelf
 * and offline games never pay for it.
 */
export async function openRoom(code, { onPeerJoin, onPeerLeave, onMessage, onError }) {
  const { joinRoom, selfId } = await import("trystero");
  const room = joinRoom(
    { appId: APP_ID, turnConfig: TURN },
    roomIdFor(code),
    {
      onJoinError: (details) => onError?.(details),
    },
  );
  const msg = room.makeAction("msg");
  msg.onMessage = (data, meta) => {
    if (data && typeof data === "object") onMessage(data, meta?.peerId);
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
