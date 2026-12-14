/**
 * One WebAudio context, SFX and music buses with a soft limiter, a
 * noise buffer, and the primitive one-shots (tone sweeps, filtered
 * noise) every sound is built from. Tied to page visibility so a hidden
 * tab goes silent and teardown really closes the context.
 */

export function createAudioCore() {
  let ctx = null;
  let master = null;
  let sfxBus = null;
  let musicBus = null;
  let noiseBuf = null;
  let sfxVol = 0.6;
  let musicVol = 0.32;
  let sfxMuted = false;
  let musicMuted = false;
  let teardown = null;
  const voices = new Map(); // dedupe key → last start time

  const ensure = () => {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!ctx) {
      ctx = new AC();
      master = ctx.createDynamicsCompressor();
      master.threshold.value = -12;
      master.knee.value = 18;
      master.ratio.value = 6;
      master.attack.value = 0.003;
      master.release.value = 0.12;
      master.connect(ctx.destination);
      sfxBus = ctx.createGain();
      sfxBus.gain.value = sfxVol;
      sfxBus.connect(master);
      musicBus = ctx.createGain();
      musicBus.gain.value = musicVol;
      musicBus.connect(master);
      const len = Math.floor(ctx.sampleRate * 0.6);
      noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
    }
    if (document.hidden) {
      if (ctx.state === "running") ctx.suspend().catch(() => {});
    } else if (ctx.state === "suspended") ctx.resume().catch(() => {});
    return ctx;
  };

  const onVisibility = () => {
    if (!ctx || ctx.state === "closed") return;
    if (document.hidden) {
      if (ctx.state === "running") ctx.suspend().catch(() => {});
    } else if (ctx.state === "suspended") ctx.resume().catch(() => {});
  };
  const onPageHide = () => {
    teardown?.();
    if (ctx) {
      try {
        ctx.close();
      } catch {}
      ctx = null;
    }
  };
  document.addEventListener("visibilitychange", onVisibility);
  window.addEventListener("pagehide", onPageHide);

  /** Too many identical sounds in the same instant just get louder, not better. */
  const throttled = (key, gap) => {
    if (!key) return false;
    const now = ctx.currentTime;
    const last = voices.get(key) ?? -1;
    if (now - last < gap) return true;
    voices.set(key, now);
    return false;
  };

  /** Oscillator sweep: type, from→to Hz over dur, volume, delay, optional shape. */
  const tone = (type, from, to, dur, vol, delay = 0, o = {}) => {
    if (sfxMuted) return;
    const ac = ensure();
    if (!ac) return;
    if (o.key && throttled(o.key, o.gap ?? 0.03)) return;
    const t = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(from, 1), t);
    if (o.linear)
      osc.frequency.linearRampToValueAtTime(Math.max(to, 1), t + dur);
    else osc.frequency.exponentialRampToValueAtTime(Math.max(to, 1), t + dur);
    const atk = o.attack ?? 0.002;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(vol, t + atk);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let node = osc;
    if (o.filter) {
      const f = ac.createBiquadFilter();
      f.type = o.filter;
      f.frequency.value = o.freq ?? 1200;
      f.Q.value = o.q ?? 1;
      osc.connect(f);
      node = f;
    }
    node.connect(gain).connect(o.bus === "music" ? musicBus : sfxBus);
    osc.start(t);
    osc.stop(t + dur + 0.03);
  };

  /** Filtered noise burst: dur, vol, delay, centre Hz, Q, filter type. */
  const noise = (dur, vol, delay = 0, freq = 2400, q = 0.8, o = {}) => {
    if (sfxMuted) return;
    const ac = ensure();
    if (!ac) return;
    if (o.key && throttled(o.key, o.gap ?? 0.03)) return;
    const t = ac.currentTime + delay;
    const src = ac.createBufferSource();
    src.buffer = noiseBuf;
    src.playbackRate.value = o.rate ?? 1;
    const filter = ac.createBiquadFilter();
    filter.type = o.type ?? "bandpass";
    filter.frequency.setValueAtTime(freq, t);
    if (o.freqTo)
      filter.frequency.exponentialRampToValueAtTime(
        Math.max(o.freqTo, 20),
        t + dur,
      );
    filter.Q.value = q;
    const gain = ac.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(vol, t + (o.attack ?? 0.003));
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter).connect(gain).connect(sfxBus);
    src.start(t);
    src.stop(t + dur + 0.03);
  };

  /** Sub thump: a sine pitched down fast. */
  const thump = (from, to, dur, vol, delay = 0) =>
    tone("sine", from, to, dur, vol, delay);

  return {
    ensure,
    tone,
    noise,
    thump,
    raw: () => ({ ctx, musicBus, sfxBus, noiseBuf }),
    musicMuted: () => musicMuted,
    sfxMuted: () => sfxMuted,
    setSfxMuted: (m) => {
      sfxMuted = m;
    },
    setMusicMuted: (m) => {
      musicMuted = m;
      if (musicBus) musicBus.gain.value = m ? 0 : musicVol;
    },
    setVolumes: (sfx, music) => {
      sfxVol = sfx;
      musicVol = music;
      if (sfxBus) sfxBus.gain.value = sfxVol;
      if (musicBus) musicBus.gain.value = musicMuted ? 0 : musicVol;
    },
    setTeardown: (fn) => {
      teardown = fn;
    },
    state: () => ctx?.state ?? "none",
    dispose: () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", onPageHide);
      teardown?.();
      if (ctx) {
        try {
          ctx.close();
        } catch {}
      }
      ctx = null;
    },
  };
}
