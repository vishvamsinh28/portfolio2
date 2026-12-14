/** localStorage keys for everything Dodgerun remembers, in one place. */

export const KEYS = {
  best: "dodgerun-best",
  bestDist: "dodgerun-best-dist",
  bestCombo: "dodgerun-best-combo",
  wins: "dodgerun-wins",
  races: "dodgerun-races",
  muted: "dodgerun-muted",
  music: "dodgerun-music-muted",
  botCount: "dodgerun-bot-count",
  botDiff: "dodgerun-bot-diff",
};

export const read = (key, fallback = 0) =>
  Number(localStorage.getItem(key)) || fallback;
