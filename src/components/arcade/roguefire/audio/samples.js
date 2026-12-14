/**
 * Sampled sound effects: the CC0 retro collection by Juhani Junkala
 * (/public/roguefire/sfx, see ASSET_CREDITS.md), decoded into WebAudio
 * buffers after the first user gesture. The synth kit keeps working as
 * the fallback until a sample has arrived.
 */

const BASE = "/roguefire/sfx";
export const SAMPLE_NAMES = [
  "rifle",
  "smg",
  "ebullet",
  "hmg",
  "shotgun",
  "eshotgun",
  "sniper",
  "cannon",
  "shell",
  "plasma",
  "laser",
  "bolt",
  "arc",
  "umbra",
  "rocket",
  "grenade",
  "melee",
  "slash",
  "meleehit",
  "empty",
  "reload",
  "boom_s1",
  "boom_s2",
  "boom_m1",
  "boom_m2",
  "boom_l1",
  "boom_l2",
  "boom_cluster",
  "hit1",
  "hit2",
  "hit3",
  "hurt1",
  "hurt2",
  "armor",
  "denied",
  "die_h1",
  "die_h2",
  "die_r1",
  "die_r2",
  "jump",
  "land",
  "step1",
  "step2",
  "fall",
  "blink",
  "door",
  "scrap",
  "ammo",
  "hp",
  "weapon",
  "intel",
  "fanfare",
  "clear",
  "alarm",
  "lowhp",
  "click",
  "confirm",
  "back",
  "switch",
  "tick",
];

export function createSamples(core) {
  const buffers = new Map();
  const last = new Map();
  let loading = null;

  const load = () => {
    if (loading) return loading;
    const ac = core.ensure();
    if (!ac) return Promise.resolve();
    loading = Promise.all(
      SAMPLE_NAMES.map(async (name) => {
        try {
          const res = await fetch(`${BASE}/${name}.m4a`);
          if (!res.ok) return;
          const data = await res.arrayBuffer();
          const buf = await new Promise((resolve, reject) => {
            // Safari still wants the callback form.
            const p = ac.decodeAudioData(data, resolve, reject);
            if (p && typeof p.then === "function") p.then(resolve, reject);
          });
          buffers.set(name, buf);
        } catch {}
      }),
    );
    return loading;
  };

  return {
    load,
    has: (name) => buffers.has(name),
    /** Play a sample through the SFX bus. vol 0..1, rate shifts pitch, gap throttles repeats. */
    play(name, { vol = 1, rate = 1, delay = 0, gap = 0.03 } = {}) {
      const buf = buffers.get(name);
      if (!buf || core.sfxMuted()) return false;
      const { ctx, sfxBus } = core.raw();
      if (!ctx || ctx.state !== "running") return false;
      const now = ctx.currentTime;
      if (now - (last.get(name) ?? -1) < gap) return true;
      last.set(name, now);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.playbackRate.value = rate;
      const g = ctx.createGain();
      g.gain.value = vol;
      src.connect(g).connect(sfxBus);
      src.start(now + delay);
      return true;
    },
  };
}
