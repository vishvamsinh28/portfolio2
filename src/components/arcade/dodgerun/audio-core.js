/**
 * The audio foundation: one WebAudio context, separate SFX/music buses,
 * a shared noise buffer, the oscillator/noise one-shot builders, and the
 * page-visibility lifecycle. Browsers keep WebAudio running for hidden
 * tabs, so the context is tied to visibility — hide → suspend, show →
 * resume, real teardown → close. Without that, closing the browser pane
 * leaves sound running in the background forever.
 */

export function createAudioCore() {
  let ctx = null;
  let sfxBus = null;
  let musicBus = null;
  let noiseBuf = null;
  let sfxMuted = false;
  let musicMuted = false;
  let teardown = null; // composed later (the sequencer registers itself)

  const ensure = () => {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!ctx) {
      ctx = new AC();
      sfxBus = ctx.createGain();
      sfxBus.gain.value = 0.55;
      sfxBus.connect(ctx.destination);
      musicBus = ctx.createGain();
      musicBus.gain.value = 0.3;
      musicBus.connect(ctx.destination);
      const len = Math.floor(ctx.sampleRate * 0.4);
      noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
    }
    // Never let the context run while the page can't be seen — a hidden
    // tab (or a closed browser pane, which merely hides the page) must be
    // silent. Freshly created contexts can come up "running" when the
    // browser allows autoplay, so enforce it in both directions.
    if (document.hidden) {
      if (ctx.state === "running") ctx.suspend().catch(() => {});
    } else if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    return ctx;
  };

  const onVisibility = () => {
    if (!ctx || ctx.state === "closed") return;
    if (document.hidden) {
      if (ctx.state === "running") ctx.suspend().catch(() => {});
    } else if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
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

  /** One-shot oscillator sweep through the SFX bus. */
  const tone = (type, from, to, dur, vol, delay = 0) => {
    if (sfxMuted) return;
    const ac = ensure();
    if (!ac) return;
    const t = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(from, 1), t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(to, 1), t + dur);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain).connect(sfxBus);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  };

  /** One-shot filtered noise burst through the SFX bus. */
  const noise = (dur, vol, delay = 0, freq = 2400, q = 0.8) => {
    if (sfxMuted) return;
    const ac = ensure();
    if (!ac) return;
    const t = ac.currentTime + delay;
    const src = ac.createBufferSource();
    src.buffer = noiseBuf;
    const filter = ac.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = freq;
    filter.Q.value = q;
    const gain = ac.createGain();
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter).connect(gain).connect(sfxBus);
    src.start(t);
    src.stop(t + dur + 0.02);
  };

  return {
    ensure,
    tone,
    noise,
    /** The sequencer needs the raw plumbing. */
    raw: () => ({ ctx, musicBus, noiseBuf }),
    musicMuted: () => musicMuted,
    setSfxMuted: (m) => {
      sfxMuted = m;
    },
    setMusicMuted: (m) => {
      musicMuted = m;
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
