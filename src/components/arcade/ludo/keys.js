/** Everything Ludo remembers between visits, and the settings shape. */

export const KEYS = {
  settings: "ludo-settings",
  names: "ludo-names",
  record: "ludo-record",
  onlineName: "ludo-online-name",
  /** The local game in progress (quick game, local multiplayer, AI battle). */
  game: "ludo-game",
};

/** A saved local game older than this is not brought back. */
export const LOCAL_GAME_TTL = 3 * 24 * 60 * 60 * 1000;

export const SPEEDS = {
  relaxed: { key: "relaxed", label: "Relaxed", step: 250, fly: 700, throw: 1.3, pause: 1.25 },
  normal: { key: "normal", label: "Normal", step: 175, fly: 520, throw: 1, pause: 1 },
  fast: { key: "fast", label: "Fast", step: 105, fly: 360, throw: 0.62, pause: 0.6 },
};
export const SPEED_ORDER = ["relaxed", "normal", "fast"];

/** How long the computer "thinks" before throwing and before moving. */
export const AI_PACE = {
  quick: { key: "quick", label: "Quick", throw: [200, 400], move: [220, 420] },
  normal: { key: "normal", label: "Natural", throw: [550, 900], move: [600, 1050] },
  slow: { key: "slow", label: "Unhurried", throw: [900, 1400], move: [1000, 1700] },
};
export const AI_PACE_ORDER = ["quick", "normal", "slow"];

export const DEFAULT_SETTINGS = {
  sound: true,
  music: true,
  speed: "normal",
  aiLevel: "medium",
  aiPace: "normal",
  autoMoveSingle: true,
  rules: {},
};

export function loadSettings() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEYS.settings) || "null");
    if (!raw || typeof raw !== "object") return { ...DEFAULT_SETTINGS };
    return { ...DEFAULT_SETTINGS, ...raw, rules: { ...(raw.rules || {}) } };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings) {
  try {
    localStorage.setItem(KEYS.settings, JSON.stringify(settings));
  } catch {}
}

export function loadRecord() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEYS.record) || "null");
    return { games: Number(raw?.games) || 0, wins: Number(raw?.wins) || 0 };
  } catch {
    return { games: 0, wins: 0 };
  }
}

export function bumpRecord(won) {
  const record = loadRecord();
  const next = { games: record.games + 1, wins: record.wins + (won ? 1 : 0) };
  try {
    localStorage.setItem(KEYS.record, JSON.stringify(next));
  } catch {}
  return next;
}

export function loadNames() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEYS.names) || "null");
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
}

export function saveNames(names) {
  try {
    localStorage.setItem(KEYS.names, JSON.stringify(names));
  } catch {}
}

export function loadOnlineName() {
  try {
    return localStorage.getItem(KEYS.onlineName) || "";
  } catch {
    return "";
  }
}

export function saveOnlineName(name) {
  try {
    localStorage.setItem(KEYS.onlineName, name);
  } catch {}
}

/* --- the local game in progress ------------------------------------------ */

/** The local game to walk back into after a reload, or null. */
export function loadLocalGame() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEYS.game) || "null");
    if (!raw || raw.v !== 1 || !raw.state || !Array.isArray(raw.state.players)) return null;
    if (Date.now() - (raw.at || 0) > LOCAL_GAME_TTL) return null;
    return raw;
  } catch {
    return null;
  }
}

export function saveLocalGame({ state, startedAt }) {
  try {
    localStorage.setItem(KEYS.game, JSON.stringify({ v: 1, state, startedAt, at: Date.now() }));
  } catch {}
}

export function clearLocalGame() {
  try {
    localStorage.removeItem(KEYS.game);
  } catch {}
}
