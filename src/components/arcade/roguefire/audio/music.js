/**
 * The dynamic score: a step sequencer on a lookahead timer that layers
 * up with intensity — 0 menu bed, 1 patrol, 2 firefight, 3 wave,
 * 4 boss, 5 final — over a chord progression picked by theme. Nothing is
 * recorded; every note is an oscillator through the music bus.
 */

const NOTE = (n) => 440 * Math.pow(2, (n - 69) / 12);

/** Progressions per theme as MIDI roots + chord shapes (minor/major). */
const PROGRESSIONS = {
  jungle: {
    bpm: 128,
    chords: [
      [45, "m"],
      [48, "M"],
      [41, "M"],
      [43, "M"],
    ],
    lead: [0, 3, 7, 10, 7, 3, 0, 3],
  },
  industrial: {
    bpm: 134,
    chords: [
      [40, "m"],
      [40, "m"],
      [43, "M"],
      [38, "m"],
    ],
    lead: [0, 0, 7, 6, 7, 10, 7, 6],
  },
  underground: {
    bpm: 112,
    chords: [
      [38, "m"],
      [41, "M"],
      [38, "m"],
      [36, "M"],
    ],
    lead: [0, 7, 10, 7, 12, 10, 7, 3],
  },
  machine: {
    bpm: 140,
    chords: [
      [36, "m"],
      [39, "M"],
      [36, "m"],
      [42, "m"],
    ],
    lead: [0, 12, 7, 12, 3, 12, 7, 15],
  },
  fortress: {
    bpm: 132,
    chords: [
      [43, "m"],
      [41, "M"],
      [43, "m"],
      [46, "M"],
    ],
    lead: [0, 3, 5, 7, 5, 3, 0, -2],
  },
  orbital: {
    bpm: 126,
    chords: [
      [42, "m"],
      [45, "M"],
      [37, "M"],
      [40, "m"],
    ],
    lead: [0, 7, 12, 14, 12, 7, 3, 7],
  },
  menu: {
    bpm: 96,
    chords: [
      [45, "m"],
      [41, "M"],
      [48, "M"],
      [43, "M"],
    ],
    lead: [0, 7, 3, 7, 10, 7, 3, 0],
  },
};

const chordTones = (root, kind) =>
  kind === "m" ? [root, root + 3, root + 7] : [root, root + 4, root + 7];

export function createMusic(core) {
  let seq = null; // {timer, step, nextAt, intensity, theme}
  let theme = "menu";
  let fadeTo = null;

  const scheduleStep = (step, at, intensity) => {
    const { ctx, musicBus, noiseBuf } = core.raw();
    const prog = PROGRESSIONS[theme] ?? PROGRESSIONS.jungle;
    const bar = Math.floor(step / 16) % prog.chords.length;
    const [root, kind] = prog.chords[bar];
    const chord = chordTones(root, kind);
    const stepLen = 60 / bpmFor(prog, intensity) / 4;
    const mtone = (type, f, dur, vol, when, o = {}) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.value = f;
      if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, when + dur);
      gain.gain.setValueAtTime(0.0001, when);
      gain.gain.exponentialRampToValueAtTime(vol, when + (o.attack ?? 0.005));
      gain.gain.exponentialRampToValueAtTime(0.0001, when + dur);
      let node = osc;
      if (o.lp) {
        const f2 = ctx.createBiquadFilter();
        f2.type = "lowpass";
        f2.frequency.value = o.lp;
        osc.connect(f2);
        node = f2;
      }
      node.connect(gain).connect(musicBus);
      osc.start(when);
      osc.stop(when + dur + 0.02);
    };
    const mnoise = (dur, vol, when, freq, type = "highpass") => {
      const src = ctx.createBufferSource();
      src.buffer = noiseBuf;
      const filter = ctx.createBiquadFilter();
      filter.type = type;
      filter.frequency.value = freq;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(vol, when);
      gain.gain.exponentialRampToValueAtTime(0.0001, when + dur);
      src.connect(filter).connect(gain).connect(musicBus);
      src.start(when);
      src.stop(when + dur + 0.02);
    };
    const kick = (when, vol = 0.24) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(150, when);
      osc.frequency.exponentialRampToValueAtTime(42, when + 0.1);
      gain.gain.setValueAtTime(vol, when);
      gain.gain.exponentialRampToValueAtTime(0.0001, when + 0.12);
      osc.connect(gain).connect(musicBus);
      osc.start(when);
      osc.stop(when + 0.14);
    };

    const s16 = step % 16;
    const bassNote = NOTE(root - 12);
    // Pad: soft chord on the bar for calm layers, stabs when hot.
    if (intensity <= 1 && s16 === 0)
      chord.forEach((n) =>
        mtone("triangle", NOTE(n), stepLen * 14, 0.05, at, {
          attack: 0.3,
          lp: 900,
        }),
      );
    if (intensity >= 3 && (s16 === 0 || s16 === 10))
      chord.forEach((n) =>
        mtone("sawtooth", NOTE(n + 12), stepLen * 1.5, 0.035, at, { lp: 1800 }),
      );
    // Bass: quarter notes calm, eighths in combat, driving 16ths hot.
    const bassEvery = intensity >= 4 ? 1 : intensity >= 2 ? 2 : 4;
    if (step % bassEvery === 0) {
      const oct = intensity >= 2 && s16 % 4 === 2 ? 12 : 0;
      mtone(
        intensity >= 2 ? "sawtooth" : "triangle",
        bassNote * (oct ? 2 : 1),
        stepLen * 0.9,
        intensity >= 2 ? 0.12 : 0.15,
        at,
        { lp: intensity >= 2 ? 700 : 500 },
      );
    }
    if (intensity >= 1) {
      // Drums.
      const kickPat =
        intensity >= 4
          ? [0, 4, 6, 8, 12, 14]
          : intensity >= 2
            ? [0, 6, 8, 12]
            : [0, 8];
      if (kickPat.includes(s16)) kick(at, intensity >= 4 ? 0.28 : 0.22);
      if (s16 === 4 || s16 === 12)
        mnoise(0.1, intensity >= 3 ? 0.09 : 0.06, at, 1800);
      if (intensity >= 2 && (s16 % 2 === 1 || intensity >= 3))
        mnoise(0.035, s16 % 4 === 2 ? 0.05 : 0.03, at, 7000);
      // Lead line on 16ths, phrased over the chord.
      const lead = prog.lead;
      if (intensity >= 2 && s16 % 2 === 0 && s16 < 14) {
        const n = chord[0] + 24 + lead[(s16 / 2) % 8];
        mtone(
          "square",
          NOTE(n),
          stepLen * 0.8,
          intensity >= 4 ? 0.05 : 0.04,
          at,
        );
      }
      if (intensity >= 3 && s16 % 4 === 1) {
        const n = chord[((step / 4) % 3) | 0] + 36;
        mtone("triangle", NOTE(n), stepLen * 0.5, 0.035, at);
      }
      if (intensity >= 5 && s16 % 8 === 6)
        mtone("sawtooth", NOTE(chord[2] + 24), stepLen * 2, 0.04, at, {
          to: NOTE(chord[2] + 36),
        });
    } else if (s16 === 8 && theme !== "menu") {
      mtone("sine", NOTE(chord[1] + 24), stepLen * 3, 0.03, at, {
        attack: 0.1,
      });
    }
  };

  const bpmFor = (prog, intensity) =>
    prog.bpm * (intensity >= 5 ? 1.12 : intensity >= 4 ? 1.06 : 1);

  const start = (intensity = 0, wantTheme) => {
    const ac = core.ensure();
    if (wantTheme) theme = wantTheme;
    if (!ac || seq) {
      if (seq) seq.intensity = intensity;
      return;
    }
    seq = { step: 0, nextAt: ac.currentTime + 0.06, intensity };
    seq.timer = setInterval(() => {
      const { ctx } = core.raw();
      if (core.musicMuted() || !seq || !ctx || ctx.state !== "running") return;
      if (seq.nextAt < ctx.currentTime) seq.nextAt = ctx.currentTime + 0.06;
      const prog = PROGRESSIONS[theme] ?? PROGRESSIONS.jungle;
      const stepLen = 60 / bpmFor(prog, seq.intensity) / 4;
      while (seq.nextAt < ctx.currentTime + 0.24) {
        scheduleStep(seq.step, seq.nextAt, seq.intensity);
        seq.nextAt += stepLen;
        seq.step = (seq.step + 1) % (16 * prog.chords.length);
      }
    }, 80);
  };

  const stop = () => {
    if (seq) {
      clearInterval(seq.timer);
      seq = null;
    }
    fadeTo = null;
  };

  return {
    start,
    stop,
    setIntensity: (i) => {
      if (seq) seq.intensity = i;
    },
    setTheme: (t) => {
      theme = t;
      if (seq) seq.step = 0;
    },
    intensity: () => seq?.intensity ?? 0,
    active: () => !!seq,
  };
}
