/** TapTap's audio: a tiny oscillator arcade kit, no assets. */

const PENTA = [523.25, 587.33, 659.25, 783.99, 880]; // C5 D5 E5 G5 A5

export function createSfx(isMuted) {
  let ctx = null;
  const ensure = () => {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!ctx && AC) ctx = new AC();
    if (ctx && ctx.state === "suspended") ctx.resume();
    return ctx;
  };
  const tone = (type, from, to, dur, vol, delay = 0) => {
    if (isMuted()) return;
    const ac = ensure();
    if (!ac) return;
    const t = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(to, 1), t + dur);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain).connect(ac.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  };
  return {
    unlock: ensure,
    hop: () => {
      tone("square", 290, 410, 0.07, 0.04);
      tone("sine", 520, 660, 0.09, 0.03);
    },
    score: (n) => {
      const note = PENTA[n % PENTA.length];
      tone("sine", note, note * 1.02, 0.14, 0.07);
    },
    milestone: () => {
      tone("sine", 523.25, 523.25, 0.2, 0.05);
      tone("sine", 659.25, 659.25, 0.2, 0.05, 0.05);
      tone("sine", 783.99, 783.99, 0.26, 0.05, 0.1);
    },
    bounce: () => tone("triangle", 170, 120, 0.05, 0.045),
    die: () => {
      tone("sawtooth", 210, 45, 0.42, 0.085);
      tone("square", 95, 28, 0.3, 0.05);
    },
    best: () => {
      [523.25, 659.25, 783.99, 1046.5].forEach((note, i) =>
        tone("sine", note, note, 0.16, 0.055, i * 0.07),
      );
    },
  };
}
