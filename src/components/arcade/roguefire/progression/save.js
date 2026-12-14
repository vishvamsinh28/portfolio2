/**
 * The save file: progress, scrap, unlocks, upgrades, loadout, records and
 * settings, in localStorage under one versioned key. Reads are cheap;
 * writes are synchronous and small. Competitive records (warzone) are
 * tallied by the match authority, never by the local client alone.
 */

import { KEYS } from "../keys.js";

export const SAVE_VERSION = 1;

export const DEFAULT_SETTINGS = Object.freeze({
  sfx: 0.8,
  music: 0.6,
  sfxMuted: false,
  musicMuted: false,
  shake: true,
  flash: true,
  numbers: true,
  touch: "auto", // auto | on | off
  autoReload: true,
  crosshairHelp: true,
});

export function defaultSave() {
  return {
    v: SAVE_VERSION,
    scrap: 0,
    scrapEarned: 0,
    unlocked: 1, // highest campaign level available
    completed: {}, // levelId -> { score, time, kills, objectives: n, total: n, noDeath }
    weapons: ["rifle", "smg"],
    grenades: ["frag"],
    upgrades: {}, // id -> level
    loadout: { weapons: ["rifle", "smg"], grenade: "frag", skin: 0 },
    endless: { best: 0, bestWave: 0, bestDist: 0, bestTime: 0, bestKills: 0, runs: 0, board: [] },
    warzone: { wins: 0, losses: 0, kills: 0, deaths: 0, matches: 0, board: [] },
    coop: { missions: 0, revives: 0 },
    stats: { kills: 0, deaths: 0, shots: 0, playtime: 0, bossKills: 0 },
    seen: {}, // cutscene ids
    settings: { ...DEFAULT_SETTINGS },
    name: "",
    skinsUnlocked: [0, 1],
    createdAt: Date.now(),
  };
}

let cache = null;

export function loadSave() {
  if (cache) return cache;
  try {
    const raw = localStorage.getItem(KEYS.save);
    if (raw) {
      const s = JSON.parse(raw);
      if (s && s.v === SAVE_VERSION) {
        cache = { ...defaultSave(), ...s, settings: { ...DEFAULT_SETTINGS, ...(s.settings || {}) } };
        return cache;
      }
    }
  } catch {}
  cache = defaultSave();
  return cache;
}

export function writeSave(s) {
  cache = s;
  try {
    localStorage.setItem(KEYS.save, JSON.stringify(s));
  } catch {}
  return s;
}

/** Update through a mutator and persist. Returns the new save. */
export function updateSave(fn) {
  const s = { ...loadSave() };
  fn(s);
  return writeSave(s);
}

export function resetSave() {
  cache = defaultSave();
  try {
    localStorage.removeItem(KEYS.save);
  } catch {}
  return cache;
}

/** Record a mission result; returns what changed (new best, unlock). */
export function recordMission(levelId, result) {
  let unlockedNew = false;
  let newBest = false;
  updateSave((s) => {
    const prev = s.completed[levelId];
    if (!prev || result.score > prev.score) newBest = true;
    s.completed = { ...s.completed, [levelId]: { score: Math.max(prev?.score ?? 0, result.score), time: prev ? Math.min(prev.time, result.time) : result.time, kills: result.kills, objectives: Math.max(prev?.objectives ?? 0, result.objectives), total: result.total, noDeath: !!(prev?.noDeath || result.noDeaths) } };
    if (levelId + 1 > s.unlocked && levelId < 30) {
      s.unlocked = levelId + 1;
      unlockedNew = true;
    }
    s.scrap += result.scrap;
    s.scrapEarned += result.scrap;
    s.stats = { ...s.stats, kills: s.stats.kills + result.kills, deaths: s.stats.deaths + (result.deaths ?? 0), playtime: s.stats.playtime + result.time, bossKills: s.stats.bossKills + (result.boss ? 1 : 0) };
  });
  return { unlockedNew, newBest };
}

export function recordEndless(run) {
  let newBest = false;
  updateSave((s) => {
    const e = { ...s.endless };
    if (run.score > e.best) {
      e.best = run.score;
      newBest = true;
    }
    e.bestWave = Math.max(e.bestWave, run.wave);
    e.bestDist = Math.max(e.bestDist, run.dist);
    e.bestTime = Math.max(e.bestTime, run.time);
    e.bestKills = Math.max(e.bestKills, run.kills);
    e.runs += 1;
    e.board = [...e.board, { score: run.score, wave: run.wave, dist: Math.round(run.dist), kills: run.kills, time: Math.round(run.time), at: Date.now(), name: s.name || "EMBER" }].sort((a, b) => b.score - a.score).slice(0, 10);
    s.endless = e;
    s.scrap += run.scrap;
    s.scrapEarned += run.scrap;
    s.stats = { ...s.stats, kills: s.stats.kills + run.kills, playtime: s.stats.playtime + run.time };
  });
  return { newBest };
}

export function recordWarzone(match) {
  updateSave((s) => {
    const w = { ...s.warzone };
    w.matches += 1;
    if (match.won) w.wins += 1;
    else if (!match.draw) w.losses += 1;
    w.kills += match.kills;
    w.deaths += match.deaths;
    w.board = [...w.board, { score: match.score, kills: match.kills, deaths: match.deaths, won: match.won, map: match.map, at: Date.now() }].sort((a, b) => b.score - a.score).slice(0, 10);
    s.warzone = w;
    s.scrap += match.scrap;
    s.scrapEarned += match.scrap;
  });
}

export function unlockWeapon(id) {
  updateSave((s) => {
    if (!s.weapons.includes(id)) s.weapons = [...s.weapons, id];
  });
}

export function setSettings(patch) {
  return updateSave((s) => {
    s.settings = { ...s.settings, ...patch };
  }).settings;
}
