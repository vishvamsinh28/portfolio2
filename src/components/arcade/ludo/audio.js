/**
 * Ludo's sound, all synthesized — no audio files. One WebAudio
 * context with separate effect and music buses, tied to page
 * visibility so a hidden tab (or a closed browser pane) goes silent.
 * The kit is wood, shell and bell: taps for hops, a clack for a
 * capture, a marimba chime for the throw. The music is a tanpura drone
 * with a slow bansuri line over it — a room tone, not a soundtrack.
 */

export function createAudio() {
  let ctx = null;
  let sfxBus = null;
  let musicBus = null;
  let noiseBuf = null;
  let sfxMuted = false;
  let musicMuted = false;
  let drone = null;

  const ensure = () => {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!ctx) {
      ctx = new AC();
      sfxBus = ctx.createGain();
      sfxBus.gain.value = 0.7;
      sfxBus.connect(ctx.destination);
      musicBus = ctx.createGain();
      musicBus.gain.value = 0.5;
      musicBus.connect(ctx.destination);
      const len = Math.floor(ctx.sampleRate * 0.5);
      noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
    }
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
    stopMusic();
    if (ctx) {
      try {
        ctx.close();
      } catch {}
      ctx = null;
    }
  };
  document.addEventListener("visibilitychange", onVisibility);
  window.addEventListener("pagehide", onPageHide);

  /** One-shot oscillator through the SFX bus, optionally low-passed. */
  const tone = ({ type = "sine", from, to = from, dur, vol, delay = 0, lp = 0, attack = 0.004 }) => {
    if (sfxMuted) return;
    const ac = ensure();
    if (!ac) return;
    const t = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(from, 1), t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(to, 1), t + dur);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(vol, t + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let node = osc;
    if (lp) {
      const filter = ac.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = lp;
      osc.connect(filter);
      node = filter;
    }
    node.connect(gain).connect(sfxBus);
    osc.start(t);
    osc.stop(t + dur + 0.03);
  };

  /** One-shot filtered noise burst through the SFX bus. */
  const noise = (dur, vol, delay = 0, freq = 2400, q = 0.8, type = "bandpass") => {
    if (sfxMuted) return;
    const ac = ensure();
    if (!ac) return;
    const t = ac.currentTime + delay;
    const src = ac.createBufferSource();
    src.buffer = noiseBuf;
    const filter = ac.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = freq;
    filter.Q.value = q;
    const gain = ac.createGain();
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter).connect(gain).connect(sfxBus);
    src.start(t);
    src.stop(t + dur + 0.03);
  };

  /* --- the kit -------------------------------------------------------- */

  const kit = {
    click() {
      tone({ type: "triangle", from: 880, to: 700, dur: 0.05, vol: 0.03 });
    },
    shake() {
      for (let i = 0; i < 5; i += 1) noise(0.04, 0.05, i * 0.055, 3600 + i * 350, 1.1);
    },
    shellLand(i) {
      noise(0.03, 0.1, 0, 5600 - i * 350, 1.4);
      tone({ type: "sine", from: 2100 - i * 140, to: 1000, dur: 0.05, vol: 0.05 });
      tone({ type: "triangle", from: 300, to: 160, dur: 0.05, vol: 0.035 });
    },
    result(value) {
      if (value === 8) {
        [659.25, 880, 1174.7, 1318.5].forEach((f, i) =>
          tone({ type: "triangle", from: f, dur: 0.26, vol: 0.05, delay: i * 0.07 }),
        );
        tone({ type: "sine", from: 2637, dur: 0.4, vol: 0.02, delay: 0.28 });
      } else if (value === 4) {
        [783.99, 987.77, 1318.5].forEach((f, i) =>
          tone({ type: "triangle", from: f, dur: 0.22, vol: 0.05, delay: i * 0.07 }),
        );
      } else {
        tone({ type: "triangle", from: 660, dur: 0.18, vol: 0.045 });
        tone({ type: "sine", from: 1320, dur: 0.2, vol: 0.025, delay: 0.02 });
      }
    },
    step() {
      tone({ type: "triangle", from: 430, to: 250, dur: 0.045, vol: 0.03 });
      noise(0.018, 0.02, 0, 1400, 0.7);
    },
    land() {
      tone({ type: "sine", from: 200, to: 90, dur: 0.11, vol: 0.06 });
      noise(0.03, 0.03, 0, 800, 0.8);
    },
    enter() {
      tone({ type: "sawtooth", from: 320, to: 640, dur: 0.14, vol: 0.04, lp: 1800 });
      tone({ type: "sine", from: 640, dur: 0.22, vol: 0.03, delay: 0.1 });
    },
    capture() {
      noise(0.08, 0.11, 0, 2600, 0.6);
      tone({ type: "sawtooth", from: 520, to: 110, dur: 0.38, vol: 0.07, lp: 2200 });
      tone({ type: "sine", from: 150, to: 70, dur: 0.26, vol: 0.06, delay: 0.09 });
      noise(0.05, 0.05, 0.42, 900, 0.8);
    },
    safe() {
      tone({ from: 1046.5, dur: 0.24, vol: 0.035 });
      tone({ from: 1568, dur: 0.3, vol: 0.022, delay: 0.03 });
    },
    home() {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) =>
        tone({ type: "triangle", from: f, dur: 0.24, vol: 0.05, delay: i * 0.07 }),
      );
      tone({ type: "sine", from: 2093, dur: 0.5, vol: 0.02, delay: 0.3 });
    },
    win() {
      [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5, 1318.5].forEach((f, i) =>
        tone({ type: "triangle", from: f, dur: 0.3, vol: 0.055, delay: i * 0.11 }),
      );
      [261.63, 329.63, 392].forEach((f) =>
        tone({ type: "sawtooth", from: f, dur: 1.4, vol: 0.018, delay: 0.75, lp: 900 }),
      );
    },
    noMove() {
      tone({ type: "triangle", from: 330, to: 300, dur: 0.16, vol: 0.035 });
      tone({ type: "triangle", from: 262, to: 240, dur: 0.24, vol: 0.035, delay: 0.14 });
    },
    forfeit() {
      [392, 349.23, 293.66].forEach((f, i) =>
        tone({ type: "triangle", from: f, dur: 0.2, vol: 0.04, delay: i * 0.12 }),
      );
    },
    bonus() {
      tone({ type: "triangle", from: 784, dur: 0.1, vol: 0.04 });
      tone({ type: "triangle", from: 1175, dur: 0.18, vol: 0.04, delay: 0.09 });
    },
    turn() {
      tone({ from: 880, dur: 0.14, vol: 0.03 });
    },
    start() {
      [392, 523.25, 659.25].forEach((f, i) =>
        tone({ type: "triangle", from: f, dur: 0.22, vol: 0.045, delay: i * 0.09 }),
      );
    },
  };

  /* --- the music -------------------------------------------------------- */

  // Bhoopali over Sa = D: D E F# A B, an octave and a bit.
  const SCALE = [293.66, 329.63, 369.99, 440, 493.88, 587.33, 659.25];

  const startMusic = () => {
    if (musicMuted || drone) return;
    const ac = ensure();
    if (!ac) return;
    const now = ac.currentTime;
    const master = ac.createGain();
    master.gain.setValueAtTime(0.0001, now);
    master.gain.exponentialRampToValueAtTime(1, now + 2.5);
    master.connect(musicBus);

    // Tanpura: two detuned saws per string, low-passed, breathing slowly.
    const filter = ac.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 480;
    filter.Q.value = 0.6;
    const droneGain = ac.createGain();
    droneGain.gain.value = 0.05;
    filter.connect(droneGain).connect(master);
    const oscs = [];
    for (const f of [73.42, 110, 146.83]) {
      for (const cents of [-4, 5]) {
        const osc = ac.createOscillator();
        osc.type = "sawtooth";
        osc.frequency.value = f * 2 ** (cents / 1200);
        osc.connect(filter);
        osc.start(now);
        oscs.push(osc);
      }
    }
    const lfo = ac.createOscillator();
    lfo.frequency.value = 0.09;
    const lfoGain = ac.createGain();
    lfoGain.gain.value = 0.014;
    lfo.connect(lfoGain).connect(droneGain.gain);
    lfo.start(now);
    oscs.push(lfo);

    // Bansuri: a sparse line, mostly stepwise, scheduled ahead.
    let lastIdx = 3;
    let nextAt = now + 2.2;
    const playNote = (at) => {
      const move = Math.random() < 0.7 ? (Math.random() < 0.5 ? -1 : 1) : Math.random() < 0.5 ? -2 : 2;
      lastIdx = Math.min(Math.max(lastIdx + move, 0), SCALE.length - 1);
      const f = SCALE[lastIdx];
      const dur = 0.7 + Math.random() * 1.1;
      const osc = ac.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(f, at);
      const vib = ac.createOscillator();
      vib.frequency.value = 5.2;
      const vibGain = ac.createGain();
      vibGain.gain.value = 3.5;
      vib.connect(vibGain).connect(osc.frequency);
      const g = ac.createGain();
      g.gain.setValueAtTime(0.0001, at);
      g.gain.exponentialRampToValueAtTime(0.04, at + 0.12);
      g.gain.setValueAtTime(0.04, at + dur * 0.55);
      g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
      const breath = ac.createBufferSource();
      breath.buffer = noiseBuf;
      const bf = ac.createBiquadFilter();
      bf.type = "bandpass";
      bf.frequency.value = f * 2;
      bf.Q.value = 6;
      const bg = ac.createGain();
      bg.gain.setValueAtTime(0.0001, at);
      bg.gain.exponentialRampToValueAtTime(0.012, at + 0.1);
      bg.gain.exponentialRampToValueAtTime(0.0001, at + dur);
      osc.connect(g).connect(master);
      breath.connect(bf).connect(bg).connect(master);
      osc.start(at);
      vib.start(at);
      breath.start(at);
      osc.stop(at + dur + 0.05);
      vib.stop(at + dur + 0.05);
      breath.stop(at + dur + 0.05);
      return dur;
    };
    const timer = setInterval(() => {
      if (!drone || ctx.state !== "running") return;
      if (nextAt < ctx.currentTime) nextAt = ctx.currentTime + 0.1;
      while (nextAt < ctx.currentTime + 0.4) {
        const dur = playNote(nextAt);
        nextAt += dur + 0.9 + Math.random() * 2.2;
      }
    }, 150);

    drone = { oscs, master, timer };
  };

  const stopMusic = () => {
    if (!drone) return;
    const { oscs, master, timer } = drone;
    drone = null;
    clearInterval(timer);
    try {
      const t = ctx.currentTime;
      master.gain.cancelScheduledValues(t);
      master.gain.setValueAtTime(master.gain.value, t);
      master.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
      for (const o of oscs) o.stop(t + 0.7);
    } catch {}
  };

  return {
    unlock: ensure,
    kit,
    startMusic,
    stopMusic,
    setSfxMuted: (m) => {
      sfxMuted = m;
    },
    setMusicMuted: (m) => {
      musicMuted = m;
      if (m) stopMusic();
    },
    musicActive: () => !!drone,
    state: () => ctx?.state ?? "none",
    dispose: () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", onPageHide);
      stopMusic();
      if (ctx) {
        try {
          ctx.close();
        } catch {}
      }
      ctx = null;
    },
  };
}
