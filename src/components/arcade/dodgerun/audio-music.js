/**
 * The chiptune sequencer: two bars of Am–C–F–G on a 16th-note grid,
 * scheduled ahead on a lookahead timer. Intensity layers it up — menu
 * bed is bass alone, the race adds hats/lead/kick, Danger Mode runs
 * faster and hotter. All through the core's music bus.
 */

const BASS = { A2: 110, C3: 130.81, F2: 87.31, G2: 98, E2: 82.41 };
const BASS_LINE = [
  "A2", "A2", "A2", "A2", "C3", "C3", "C3", "C3",
  "F2", "F2", "F2", "F2", "G2", "G2", "E2", "G2",
];
const CHORDS = {
  A2: [220, 261.63, 329.63],
  C3: [261.63, 329.63, 392],
  F2: [174.61, 220, 261.63],
  G2: [196, 246.94, 293.66],
  E2: [164.81, 246.94, 329.63],
};
const ARP = [0, 2, 1, 2, 0, 2, 1, 2]; // chord-tone pattern per 16th pair

export function createMusic(core) {
  let seq = null; // {timer, step, nextAt, intensity}

  const scheduleStep = (step, at, intensity) => {
    const { ctx, musicBus, noiseBuf } = core.raw();
    const eighth = Math.floor(step / 2);
    const chordKey = BASS_LINE[eighth % 16];
    const chord = CHORDS[chordKey];
    const mtone = (type, f, dur, vol, when) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.value = f;
      gain.gain.setValueAtTime(vol, when);
      gain.gain.exponentialRampToValueAtTime(0.0001, when + dur);
      osc.connect(gain).connect(musicBus);
      osc.start(when);
      osc.stop(when + dur + 0.02);
    };
    const mnoise = (dur, vol, when, freq) => {
      const src = ctx.createBufferSource();
      src.buffer = noiseBuf;
      const filter = ctx.createBiquadFilter();
      filter.type = "highpass";
      filter.frequency.value = freq;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(vol, when);
      gain.gain.exponentialRampToValueAtTime(0.0001, when + dur);
      src.connect(filter).connect(gain).connect(musicBus);
      src.start(when);
      src.stop(when + dur + 0.02);
    };

    // Bass on every 8th.
    if (step % 2 === 0) {
      mtone("triangle", BASS[chordKey], 0.16, 0.16, at);
    }
    if (intensity >= 1) {
      // Hats: offbeat 8ths, 16ths in danger.
      if (step % 2 === 1 || (intensity >= 2 && step % 2 === 0)) {
        mnoise(0.04, step % 4 === 3 ? 0.05 : 0.03, at, 6000);
      }
      // Lead arp on 16ths, resting the last quarter of each bar.
      if (step % 16 < 12) {
        const tone16 = chord[ARP[step % 8]] * (intensity >= 2 ? 4 : 2);
        mtone("square", tone16, 0.07, intensity >= 2 ? 0.05 : 0.038, at);
      }
      // Kick on 1 and 3 — every beat in danger.
      if (step % (intensity >= 2 ? 4 : 8) === 0) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(140, at);
        osc.frequency.exponentialRampToValueAtTime(46, at + 0.09);
        gain.gain.setValueAtTime(0.22, at);
        gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.1);
        osc.connect(gain).connect(musicBus);
        osc.start(at);
        osc.stop(at + 0.12);
      }
      // Snare on 2 and 4.
      if (step % 8 === 4) mnoise(0.09, 0.06, at, 1800);
    }
  };

  const start = (intensity = 0) => {
    const ac = core.ensure();
    if (!ac || seq) {
      if (seq) seq.intensity = intensity;
      return;
    }
    seq = { step: 0, nextAt: ac.currentTime + 0.06, intensity };
    seq.timer = setInterval(() => {
      const { ctx } = core.raw();
      if (core.musicMuted() || !seq || !ctx || ctx.state !== "running") return;
      // After a mute or a suspension the clock kept running; snap the
      // cursor forward or unmuting would machine-gun every missed note.
      if (seq.nextAt < ctx.currentTime) seq.nextAt = ctx.currentTime + 0.06;
      const bpm = seq.intensity >= 2 ? 142 : 126;
      const stepLen = 60 / bpm / 4;
      while (seq.nextAt < ctx.currentTime + 0.22) {
        scheduleStep(seq.step, seq.nextAt, seq.intensity);
        seq.nextAt += stepLen;
        seq.step = (seq.step + 1) % 32;
      }
    }, 80);
  };

  const stop = () => {
    if (seq) {
      clearInterval(seq.timer);
      seq = null;
    }
  };

  return {
    start,
    stop,
    setIntensity: (i) => {
      if (seq) seq.intensity = i;
    },
    active: () => !!seq,
  };
}
