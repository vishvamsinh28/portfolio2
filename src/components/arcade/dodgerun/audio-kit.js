/**
 * The SFX kit: every one-shot the game makes, built from the core's tone
 * and noise primitives. Coins climb a pentatonic ladder with your streak,
 * so a run of pickups literally plays a melody that resets when you're
 * hit.
 */

const PENTA = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.7, 1318.5];

export function createKit({ tone, noise }) {
  return {
    coin(streak) {
      const note = PENTA[Math.min(streak % 8, 7)];
      tone("square", note, note * 1.01, 0.07, 0.035);
      tone("sine", note * 2, note * 2, 0.09, 0.028);
    },
    rich(kind) {
      if (kind === "gold") {
        tone("square", 659.25, 659.25, 0.08, 0.045);
        tone("square", 987.77, 987.77, 0.12, 0.045, 0.06);
      } else if (kind === "diamond") {
        [1046.5, 1318.5, 1568].forEach((f, i) =>
          tone("sine", f, f, 0.1, 0.04, i * 0.045),
        );
      } else {
        [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) =>
          tone("square", f, f, 0.12, 0.038, i * 0.055),
        );
        noise(0.3, 0.03, 0, 6000, 0.6);
      }
    },
    combo(mult) {
      tone("sawtooth", 300, 300 + mult * 160, 0.16, 0.045);
      tone("sine", 600 + mult * 120, 620 + mult * 120, 0.2, 0.05, 0.1);
    },
    power(kind) {
      if (kind === "shield") {
        tone("sine", 420, 840, 0.16, 0.055);
        tone("sine", 840, 840, 0.2, 0.04, 0.12);
      } else if (kind === "magnet") {
        tone("square", 220, 520, 0.14, 0.045);
        tone("square", 520, 320, 0.14, 0.045, 0.12);
      } else if (kind === "double") {
        tone("square", 523.25, 523.25, 0.09, 0.05);
        tone("square", 783.99, 783.99, 0.14, 0.05, 0.08);
      } else {
        tone("sine", 700, 220, 0.3, 0.045);
        noise(0.28, 0.02, 0, 1200, 0.5);
      }
    },
    powerEnd() {
      tone("square", 500, 320, 0.12, 0.03);
    },
    shieldBreak() {
      noise(0.22, 0.08, 0, 3200, 0.5);
      tone("sine", 900, 240, 0.24, 0.06);
    },
    hit() {
      tone("sawtooth", 190, 55, 0.26, 0.09);
      tone("square", 80, 34, 0.22, 0.06);
      noise(0.16, 0.07, 0, 900, 0.6);
    },
    eliminated(isHuman) {
      tone("sawtooth", 240, 40, 0.55, isHuman ? 0.1 : 0.05);
      tone("square", 120, 24, 0.4, isHuman ? 0.06 : 0.03, 0.05);
      if (isHuman) noise(0.4, 0.06, 0, 700, 0.5);
    },
    bump(force) {
      tone("triangle", 150, 90, 0.07, 0.03 + force * 0.04);
      noise(0.05, 0.025, 0, 1600, 0.7);
    },
    laser(closeness) {
      noise(0.18, 0.05 * closeness, 0, 4200, 0.4);
      tone("sawtooth", 1400, 300, 0.18, 0.035 * closeness);
    },
    countTick(n) {
      tone("square", n === 1 ? 493.88 : 440, n === 1 ? 493.88 : 440, 0.09, 0.06);
    },
    go() {
      tone("square", 587.33, 587.33, 0.1, 0.06);
      tone("square", 880, 880, 0.22, 0.07, 0.09);
      tone("sine", 1174.7, 1174.7, 0.3, 0.05, 0.09);
    },
    danger() {
      for (let i = 0; i < 3; i += 1) {
        tone("square", 622.25, 622.25, 0.1, 0.055, i * 0.16);
        tone("square", 415.3, 415.3, 0.1, 0.055, i * 0.16 + 0.08);
      }
    },
    finish(won) {
      if (won) {
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) =>
          tone("square", f, f, 0.16, 0.05, i * 0.09),
        );
        tone("sine", 1318.5, 1318.5, 0.42, 0.045, 0.36);
      } else {
        tone("square", 392, 392, 0.14, 0.05);
        tone("square", 523.25, 523.25, 0.24, 0.05, 0.12);
      }
    },
    click() {
      tone("square", 640, 660, 0.05, 0.03);
    },
  };
}
