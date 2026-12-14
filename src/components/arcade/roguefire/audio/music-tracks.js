/**
 * The soundtrack: Juhani Junkala's CC0 chiptunes (/public/roguefire/music)
 * as looping audio elements routed through the music bus, crossfaded
 * by theme and intensity. The synth sequencer covers for it when a
 * track cannot play (before the first tap, or a missing file).
 */

const BASE = "/roguefire/music";
export const TRACKS = [
  "title-screen",
  "level-1",
  "level-2",
  "level-3",
  "ending",
];
const BY_THEME = {
  jungle: "level-1",
  industrial: "level-2",
  underground: "level-3",
  machine: "level-2",
  fortress: "level-3",
  orbital: "level-1",
};

export function createTrackPlayer(core) {
  const els = new Map();
  let current = null; // { name, el, gain }
  let theme = "menu";
  let intensity = 0;
  let enabled = true;
  let failed = false;

  const nodeFor = (name) => {
    const { ctx, musicBus } = core.raw();
    if (!ctx) return null;
    let entry = els.get(name);
    if (!entry) {
      const el = new Audio(`${BASE}/${name}.m4a`);
      el.loop = true;
      el.preload = "auto";
      el.crossOrigin = "anonymous";
      el.onerror = () => {
        failed = true;
      };
      const src = ctx.createMediaElementSource(el);
      const gain = ctx.createGain();
      gain.gain.value = 0;
      src.connect(gain).connect(musicBus);
      entry = { name, el, gain, src };
      els.set(name, entry);
    }
    return entry;
  };

  const pick = () => {
    if (theme === "results") return "ending";
    if (theme === "menu" || intensity === 0) return "title-screen";
    const base = BY_THEME[theme] ?? "level-1";
    if (intensity >= 4) return base === "level-3" ? "level-2" : "level-3";
    return base;
  };

  const apply = () => {
    const { ctx } = core.raw();
    if (!ctx || !enabled) return;
    const name = pick();
    if (current && current.name === name && !current.el.paused) return;
    const next = nodeFor(name);
    if (!next) return;
    const t = ctx.currentTime;
    if (current && current !== next) {
      const prev = current;
      prev.gain.gain.cancelScheduledValues(t);
      prev.gain.gain.setValueAtTime(prev.gain.gain.value, t);
      prev.gain.gain.linearRampToValueAtTime(0, t + 0.7);
      setTimeout(() => {
        if (current !== prev) prev.el.pause();
      }, 800);
    }
    next.gain.gain.cancelScheduledValues(t);
    next.gain.gain.setValueAtTime(next.gain.gain.value, t);
    next.gain.gain.linearRampToValueAtTime(1, t + 0.6);
    if (next.el.paused) {
      if (current !== next) next.el.currentTime = 0;
      const p = next.el.play();
      if (p && typeof p.then === "function")
        p.then(
          () => {
            failed = false;
          },
          () => {
            failed = true;
          },
        );
    }
    current = next;
  };

  return {
    setTheme(t) {
      theme = t;
      apply();
    },
    setIntensity(i) {
      intensity = i;
      apply();
    },
    /** After a user gesture unlocked audio: try again. */
    poke() {
      failed = false;
      apply();
    },
    stop() {
      for (const e of els.values()) e.el.pause();
      current = null;
    },
    setEnabled(v) {
      enabled = v;
      if (!v) {
        for (const e of els.values()) e.el.pause();
        current = null;
      } else apply();
    },
    playing: () => !!current && !current.el.paused && !failed,
    failed: () => failed,
  };
}
