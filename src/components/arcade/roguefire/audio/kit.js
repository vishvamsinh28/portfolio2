/**
 * Every sound effect, synthesized from the core's tone/noise/thump
 * primitives. Guns are layered noise bursts with pitched clicks; each
 * weapon has its own envelope so the ear can tell them apart in a
 * firefight. Distant sounds arrive quieter through `vol`.
 */

export function createKit(core) {
  const { tone, noise, thump } = core;
  const guns = {
    rifle(v) {
      noise(0.07, 0.28 * v, 0, 2600, 0.7, {
        key: "rifle",
        gap: 0.04,
        freqTo: 900,
      });
      tone("square", 520, 140, 0.05, 0.11 * v);
      thump(140, 50, 0.06, 0.12 * v);
    },
    smg(v) {
      noise(0.045, 0.2 * v, 0, 3200, 0.8, {
        key: "smg",
        gap: 0.03,
        freqTo: 1200,
      });
      tone("square", 700, 220, 0.035, 0.08 * v);
    },
    shotgun(v) {
      noise(0.18, 0.45 * v, 0, 1400, 0.5, { freqTo: 300, type: "lowpass" });
      noise(0.08, 0.3 * v, 0, 4000, 0.6);
      thump(160, 40, 0.16, 0.3 * v);
    },
    sniper(v) {
      noise(0.05, 0.4 * v, 0, 5000, 0.7);
      noise(0.35, 0.22 * v, 0.02, 1600, 0.4, { freqTo: 200, type: "lowpass" });
      tone("sawtooth", 900, 90, 0.2, 0.12 * v);
      thump(120, 35, 0.25, 0.25 * v);
    },
    hmg(v) {
      noise(0.06, 0.3 * v, 0, 1800, 0.6, {
        key: "hmg",
        gap: 0.04,
        freqTo: 600,
      });
      tone("square", 360, 120, 0.05, 0.14 * v);
      thump(110, 45, 0.07, 0.18 * v);
    },
    rocket(v) {
      noise(0.5, 0.3 * v, 0, 900, 0.5, {
        freqTo: 3000,
        type: "bandpass",
        attack: 0.03,
      });
      tone("sawtooth", 180, 520, 0.4, 0.12 * v, 0, { linear: true });
      thump(90, 40, 0.2, 0.2 * v);
    },
    plasma(v) {
      tone("sine", 1400, 300, 0.12, 0.16 * v, 0, { key: "plasma", gap: 0.05 });
      tone("square", 900, 450, 0.08, 0.06 * v);
      noise(0.05, 0.08 * v, 0, 6000, 1);
    },
    cannon(v) {
      noise(0.3, 0.4 * v, 0, 2400, 0.5, { freqTo: 300 });
      tone("sawtooth", 200, 60, 0.4, 0.25 * v);
      tone("sine", 1800, 200, 0.3, 0.12 * v);
      thump(100, 30, 0.35, 0.35 * v);
    },
    flame(v) {
      noise(0.25, 0.16 * v, 0, 700, 0.6, {
        key: "flame",
        gap: 0.18,
        type: "lowpass",
        attack: 0.04,
      });
    },
    umbra(v) {
      tone("sine", 220, 60, 0.5, 0.2 * v, 0, { linear: true });
      tone("sawtooth", 110, 30, 0.4, 0.08 * v, 0, {
        filter: "lowpass",
        freq: 400,
      });
    },
    arc(v) {
      noise(0.12, 0.25 * v, 0, 4200, 0.4, { key: "arc", gap: 0.08 });
      tone("square", 2200, 300, 0.1, 0.07 * v);
      tone("sawtooth", 120, 40, 0.12, 0.08 * v);
    },
    ricochet(v) {
      tone("triangle", 1800, 900, 0.07, 0.12 * v, 0, { key: "ric", gap: 0.05 });
      noise(0.04, 0.15 * v, 0, 3000, 0.9);
    },
    // Enemy flavours.
    bullet(v) {
      noise(0.06, 0.16 * v, 0, 2000, 0.7, {
        key: "ebul",
        gap: 0.05,
        freqTo: 800,
      });
      tone("square", 400, 160, 0.04, 0.06 * v);
    },
    pellet(v) {
      noise(0.14, 0.24 * v, 0, 1200, 0.5, {
        key: "epel",
        gap: 0.1,
        type: "lowpass",
      });
      thump(140, 50, 0.1, 0.12 * v);
    },
    eshotgun(v) {
      noise(0.16, 0.3 * v, 0, 1300, 0.5, { type: "lowpass" });
      thump(150, 45, 0.12, 0.18 * v);
    },
    heavy(v) {
      noise(0.06, 0.2 * v, 0, 1500, 0.6, { key: "ehvy", gap: 0.05 });
      thump(120, 50, 0.06, 0.12 * v);
    },
    snipe(v) {
      noise(0.05, 0.35 * v, 0, 4800, 0.7);
      noise(0.3, 0.15 * v, 0.02, 1400, 0.4, { freqTo: 200, type: "lowpass" });
      thump(110, 35, 0.2, 0.18 * v);
    },
    esniper(v) {
      guns.snipe(v);
    },
    laser(v) {
      tone("sawtooth", 1200, 400, 0.09, 0.09 * v, 0, {
        key: "elas",
        gap: 0.05,
      });
      tone("sine", 2400, 600, 0.06, 0.05 * v);
    },
    elaser(v) {
      guns.laser(v);
    },
    bolt(v) {
      tone("square", 1100, 500, 0.06, 0.07 * v, 0, { key: "ebolt", gap: 0.04 });
    },
    ebolt(v) {
      guns.bolt(v);
    },
    erocket(v) {
      guns.rocket(v * 0.8);
    },
    shell(v) {
      noise(0.2, 0.3 * v, 0, 800, 0.5, { type: "lowpass" });
      thump(90, 35, 0.25, 0.3 * v);
      tone("sawtooth", 600, 120, 0.3, 0.08 * v);
    },
    eshell(v) {
      guns.shell(v);
    },
    eflame(v) {
      guns.flame(v);
    },
    eturret(v) {
      noise(0.05, 0.2 * v, 0, 2200, 0.7, { key: "etur", gap: 0.05 });
      tone("square", 480, 200, 0.04, 0.06 * v);
    },
    orb(v) {
      guns.umbra(v * 0.7);
    },
    none() {},
  };

  return {
    guns,
    gun(id, v = 1) {
      (guns[id] ?? guns.bullet)(v);
    },
    reloadStart(id) {
      tone("square", 900, 600, 0.04, 0.05);
      noise(0.05, 0.08, 0.05, 3000, 1);
      void id;
    },
    reloadDone() {
      tone("square", 700, 1100, 0.05, 0.06);
      noise(0.04, 0.1, 0.02, 4000, 1);
    },
    empty() {
      tone("square", 500, 400, 0.04, 0.05, 0, { key: "empty", gap: 0.15 });
    },
    swap() {
      noise(0.06, 0.12, 0, 2500, 1);
      tone("square", 600, 900, 0.05, 0.04);
    },
    charge(level) {
      tone("sine", 300 * level, 600 * level, 0.15, 0.08);
    },
    // Impacts.
    hitEnemy(big, crit) {
      noise(0.05, crit ? 0.25 : 0.14, 0, crit ? 3800 : 2600, 1, {
        key: "hit",
        gap: 0.02,
      });
      thump(crit ? 260 : 180, 60, 0.06, big ? 0.16 : 0.08);
      if (crit) tone("square", 1600, 800, 0.05, 0.06);
    },
    hitWall(v = 1) {
      noise(0.03, 0.1 * v, 0, 3400, 1, { key: "wall", gap: 0.03 });
    },
    block() {
      tone("triangle", 1400, 700, 0.08, 0.14, 0, { key: "block", gap: 0.05 });
      noise(0.04, 0.12, 0, 5000, 1);
    },
    explosion(big, v = 1) {
      noise(big ? 0.9 : 0.5, (big ? 0.6 : 0.42) * v, 0, big ? 500 : 800, 0.4, {
        freqTo: 80,
        type: "lowpass",
        attack: 0.005,
      });
      noise(0.12, 0.3 * v, 0, 3000, 0.6);
      thump(big ? 110 : 90, 24, big ? 0.7 : 0.4, (big ? 0.55 : 0.4) * v);
      if (big) tone("sawtooth", 120, 30, 0.6, 0.12 * v);
    },
    plasmaPop() {
      tone("sine", 900, 200, 0.1, 0.1, 0, { key: "ppop", gap: 0.04 });
    },
    emp() {
      tone("sawtooth", 2400, 60, 0.35, 0.16, 0, { linear: true });
      noise(0.3, 0.15, 0, 1200, 0.5, { freqTo: 100 });
    },
    // Player.
    hurt(v = 1) {
      noise(0.14, 0.25 * v, 0, 900, 0.6, { key: "hurt", gap: 0.1 });
      tone("square", 240, 80, 0.16, 0.14 * v);
      thump(120, 40, 0.15, 0.2 * v);
    },
    armorHit() {
      tone("triangle", 1200, 600, 0.08, 0.12, 0, { key: "armor", gap: 0.08 });
    },
    die() {
      tone("sawtooth", 300, 40, 0.7, 0.16);
      tone("square", 150, 30, 0.5, 0.1, 0.05);
      noise(0.5, 0.2, 0, 700, 0.5, { freqTo: 100 });
    },
    downed() {
      tone("sawtooth", 200, 60, 0.5, 0.12);
      tone("sine", 880, 440, 0.4, 0.06, 0.1);
    },
    revive() {
      [440, 660, 880, 1320].forEach((f, i) =>
        tone("square", f, f, 0.12, 0.06, i * 0.07),
      );
    },
    respawn() {
      tone("sine", 300, 900, 0.3, 0.08);
      noise(0.2, 0.06, 0, 4000, 0.8);
    },
    jump() {
      tone("square", 240, 520, 0.09, 0.05, 0, { key: "jump", gap: 0.08 });
    },
    land(force) {
      noise(0.05, 0.06 + 0.12 * force, 0, 500, 0.7, {
        key: "land",
        gap: 0.06,
        type: "lowpass",
      });
      if (force > 0.5) thump(120, 50, 0.08, 0.1 * force);
    },
    step() {
      noise(0.025, 0.035, 0, 900, 0.8, {
        key: "step",
        gap: 0.12,
        type: "lowpass",
      });
    },
    dash() {
      noise(0.14, 0.18, 0, 1400, 0.5, { key: "dash", gap: 0.1, freqTo: 4000 });
      tone("sine", 400, 900, 0.1, 0.05);
    },
    slide() {
      noise(0.25, 0.14, 0, 600, 0.6, {
        key: "slide",
        gap: 0.2,
        type: "lowpass",
        attack: 0.02,
      });
    },
    melee() {
      noise(0.08, 0.16, 0, 1800, 0.6, { key: "melee", gap: 0.1, freqTo: 5000 });
      tone("sawtooth", 200, 500, 0.06, 0.05);
    },
    meleeHit() {
      thump(220, 60, 0.1, 0.22);
      noise(0.07, 0.24, 0, 1400, 0.9);
    },
    grenadeThrow() {
      noise(0.06, 0.1, 0, 1600, 0.6);
      tone("sine", 500, 900, 0.08, 0.04);
    },
    bounce() {
      tone("triangle", 700, 400, 0.05, 0.06, 0, { key: "bounce", gap: 0.06 });
    },
    // Pickups and progress.
    pickup(kind) {
      if (kind === "hp" || kind === "hpBig") {
        tone("sine", 660, 990, 0.1, 0.07);
        tone("sine", 990, 1320, 0.14, 0.06, 0.08);
      } else if (kind === "scrap")
        tone("square", 1568, 1760, 0.06, 0.035, 0, { key: "scrap", gap: 0.05 });
      else if (kind === "ammo") {
        tone("square", 500, 500, 0.04, 0.05);
        tone("square", 750, 750, 0.06, 0.05, 0.05);
      } else if (kind === "armor") tone("triangle", 400, 800, 0.15, 0.07);
      else if (kind === "gren") {
        tone("square", 300, 300, 0.05, 0.05);
        tone("square", 450, 450, 0.06, 0.05, 0.06);
      } else if (kind === "weapon")
        [523, 659, 784, 1047, 1319].forEach((f, i) =>
          tone("square", f, f, 0.12, 0.05, i * 0.05),
        );
      else if (kind === "intel")
        [784, 988, 1175, 1568].forEach((f, i) =>
          tone("sine", f, f, 0.16, 0.06, i * 0.09),
        );
      else tone("square", 880, 1100, 0.08, 0.05);
    },
    autoCheckpoint() {
      tone("square", 880, 1320, 0.07, 0.04, 0, { key: "acp", gap: 0.3 });
    },
    checkpoint() {
      [659, 784, 1047].forEach((f, i) =>
        tone("square", f, f, 0.14, 0.06, i * 0.08),
      );
      tone("sine", 1319, 1319, 0.3, 0.05, 0.25);
    },
    objective() {
      [523, 784, 1047, 1319].forEach((f, i) =>
        tone("square", f, f, 0.15, 0.06, i * 0.09),
      );
    },
    secret() {
      [1047, 1319, 1568, 2093].forEach((f, i) =>
        tone("sine", f, f, 0.12, 0.06, i * 0.06),
      );
    },
    wave() {
      for (let i = 0; i < 2; i += 1) {
        tone("square", 440, 440, 0.12, 0.07, i * 0.2);
        tone("square", 587, 587, 0.12, 0.07, i * 0.2 + 0.1);
      }
    },
    waveClear() {
      [523, 659, 784].forEach((f, i) =>
        tone("square", f, f, 0.12, 0.06, i * 0.07),
      );
    },
    detect() {
      tone("square", 1200, 1500, 0.06, 0.05, 0, { key: "detect", gap: 0.3 });
    },
    telegraph(kind) {
      if (kind === "laser")
        tone("sine", 2000, 2000, 0.4, 0.04, 0, { key: "tele", gap: 0.3 });
      else tone("sawtooth", 200, 400, 0.25, 0.06, 0, { key: "tele", gap: 0.2 });
    },
    bossStart() {
      tone("sawtooth", 80, 40, 1.2, 0.2);
      tone("square", 110, 55, 1.0, 0.1, 0.1);
      noise(0.8, 0.2, 0, 300, 0.4, { freqTo: 60 });
      [220, 233, 220, 233].forEach((f, i) =>
        tone("square", f, f, 0.25, 0.08, 0.3 + i * 0.28),
      );
    },
    bossPhase() {
      tone("sawtooth", 60, 30, 0.8, 0.18);
      [880, 932, 880].forEach((f, i) =>
        tone("square", f, f, 0.18, 0.07, i * 0.2),
      );
    },
    bossDead() {
      for (let i = 0; i < 8; i += 1) {
        noise(0.4, 0.3, i * 0.18, 700, 0.5, { freqTo: 100, type: "lowpass" });
        thump(100, 30, 0.4, 0.3, i * 0.18);
      }
      [523, 659, 784, 1047, 1319, 1568].forEach((f, i) =>
        tone("square", f, f, 0.2, 0.06, 1.4 + i * 0.1),
      );
    },
    enemyDie(big, robot) {
      if (big) return;
      if (robot) {
        tone("sawtooth", 800, 100, 0.25, 0.1, 0, { key: "edie", gap: 0.05 });
        noise(0.15, 0.15, 0, 2000, 0.7);
      } else {
        tone("square", 300, 80, 0.2, 0.08, 0, { key: "edie", gap: 0.05 });
        noise(0.12, 0.12, 0, 1000, 0.6);
      }
    },
    propBreak(big) {
      noise(big ? 0.3 : 0.15, big ? 0.3 : 0.2, 0, 1200, 0.6, {
        key: "prop",
        gap: 0.05,
        freqTo: 300,
      });
      thump(200, 60, 0.1, 0.1);
    },
    tileBreak(glass) {
      if (glass) {
        noise(0.2, 0.2, 0, 5000, 0.8, { key: "glass", gap: 0.05 });
        [2400, 3200, 4100].forEach((f, i) =>
          tone("triangle", f, f * 0.7, 0.12, 0.04, i * 0.03),
        );
      } else {
        noise(0.18, 0.22, 0, 800, 0.6, {
          key: "tile",
          gap: 0.05,
          type: "lowpass",
        });
        thump(150, 50, 0.12, 0.12);
      }
    },
    levelClear() {
      [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) =>
        tone("square", f, f, 0.18, 0.07, i * 0.11),
      );
      tone("sine", 2093, 2093, 0.6, 0.05, 0.8);
    },
    gameOver() {
      [392, 370, 349, 330].forEach((f, i) =>
        tone("square", f, f, 0.32, 0.07, i * 0.3),
      );
      tone("sawtooth", 110, 55, 1.4, 0.1, 1.1);
    },
    dialogue() {
      tone("square", 1200, 1200, 0.03, 0.03, 0, { key: "dlg", gap: 0.04 });
    },
    click() {
      tone("square", 640, 660, 0.05, 0.04);
    },
    confirm() {
      tone("square", 660, 990, 0.08, 0.05);
      tone("square", 990, 1320, 0.1, 0.05, 0.06);
    },
    back() {
      tone("square", 520, 330, 0.08, 0.04);
    },
    buy() {
      [784, 988, 1175, 1568].forEach((f, i) =>
        tone("square", f, f, 0.1, 0.05, i * 0.06),
      );
    },
    denied() {
      tone("square", 220, 180, 0.15, 0.06);
      tone("square", 180, 150, 0.15, 0.06, 0.12);
    },
    countTick(n) {
      tone(
        "square",
        n === 0 ? 880 : 440,
        n === 0 ? 880 : 440,
        n === 0 ? 0.3 : 0.1,
        0.07,
      );
    },
    capture(progress) {
      tone(
        "square",
        600 + progress * 600,
        600 + progress * 600,
        0.05,
        0.04,
        0,
        { key: "cap", gap: 0.25 },
      );
    },
    killFeed() {
      tone("square", 1400, 1600, 0.05, 0.04, 0, { key: "feed", gap: 0.1 });
    },
    creak() {
      tone("sawtooth", 90, 60, 0.4, 0.08, 0, { filter: "lowpass", freq: 300 });
      noise(0.3, 0.08, 0, 400, 0.5, { type: "lowpass" });
    },
    collapse() {
      noise(0.6, 0.3, 0, 500, 0.5, { freqTo: 80, type: "lowpass" });
      thump(90, 30, 0.5, 0.3);
    },
    blink() {
      tone("sine", 1800, 400, 0.15, 0.08, 0, { key: "blink", gap: 0.05 });
      noise(0.1, 0.1, 0, 5000, 0.8);
    },
    spring() {
      tone("square", 300, 900, 0.14, 0.08);
    },
    elevator() {
      tone("sawtooth", 80, 120, 0.6, 0.06, 0, { filter: "lowpass", freq: 400 });
    },
    switchOn() {
      tone("square", 700, 1000, 0.06, 0.06);
      tone("square", 1000, 1400, 0.08, 0.06, 0.07);
    },
  };
}
