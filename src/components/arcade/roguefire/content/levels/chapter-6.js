/**
 * Chapter 6 — Final Assault. The tether base, the orbital facility in
 * low gravity, the core reactor on a countdown, the last stand, and
 * Mara Sol at the heart of SUNSPEAR.
 */

import { level, gap, trench } from "../level-dsl.js";

const G = 16;

/* --- 26. Final Offensive ------------------------------------------------------ */
export function finalOffensive() {
  const L = level({ id: 26, name: "Final Offensive", chapter: 6, theme: "fortress", w: 460, h: 20, startX: 3, intro: "ch6-intro", subtitle: "Up the tether", parTime: 540 });
  L.ground(0, 70, G).dialogue(4, "l26-open").prop("cover", 12, G).enemy("shield", 20, G).enemy("shield", 26, G).enemy("heavy", 36, G, { patrol: false }).prop("siren", 46, G).enemy("flame", 54, G).enemy("blade", 62, G);
  gap(L, 70, 76, G, { steps: [[72, 14, 3]] });
  L.ground(76, 180, G);
  trench(L, 82, 120, G, { every: 8, heavy: 100 });
  L.enemy("grenadier", 112, G, { patrol: false }).enemy("teleporter", 124, G).enemy("phantom", 134, G).platform(140, 12, 5).enemy("sniper", 142, 12, { patrol: false, facing: -1 });
  L.wave(146, {
    id: "w1", lock: [134, 164],
    waves: [
      [{ type: "shield", x: 158, y: G }, { type: "blade", x: 136, y: G, delay: 0.4, facing: 1 }, { type: "blade", x: 140, y: G, delay: 0.6, facing: 1 }, { type: "heavy", x: 160, y: G, delay: 1 }, { type: "grenadier", x: 148, y: G, drop: true, delay: 1.4 }],
      [{ type: "tank", x: 160, y: G, mini: true }, { type: "flame", x: 136, y: G, delay: 0.8, facing: 1 }, { type: "rocketDrone", x: 148, y: 7, delay: 1.2 }],
    ],
    reward: [{ kind: "hpBig", x: 148, y: G - 1 }, { kind: "gren", x: 151, y: G - 1 }, { kind: "weapon:hmg", x: 154, y: G - 1 }],
  });
  L.checkpoint(168, G).breakable(174, 13, 1, 3).secret(175, 12, 5, 4, { cover: false }).intel(178, G);
  gap(L, 180, 186, G, { steps: [[182, 14, 3]] });
  L.ground(186, 300, G).enemy("mech", 196, G).enemy("robot", 208, G).enemy("robot", 214, G).prop("cover", 222, G).enemy("heavy", 230, G, { patrol: false }).enemy("teleporter", 240, G).enemy("turret", 250, 11, { patrol: false, facing: -1, ceiling: true }).block(246, 8, 10, 3);
  L.wave(256, {
    id: "w2", lock: [244, 274],
    waves: [
      [{ type: "heli", x: 260, y: 4, mini: true }, { type: "shield", x: 246, y: G, delay: 0.5, facing: 1 }, { type: "shield", x: 270, y: G, delay: 0.8 }],
      [{ type: "mech", x: 270, y: G, mini: true }, { type: "phantom", x: 246, y: G, delay: 0.5, facing: 1 }, { type: "teleporter", x: 258, y: G, drop: true, delay: 1 }, { type: "flame", x: 272, y: G, delay: 1.4 }],
    ],
    reward: [{ kind: "hpBig", x: 258, y: G - 1 }, { kind: "ammo", x: 261, y: G - 1 }],
  });
  L.checkpoint(278, G).prop("ammo", 282, G);
  gap(L, 300, 306, G, { steps: [[302, 14, 3]] });
  L.ground(306, 460, G).enemy("heavy", 316, G, { patrol: false }).enemy("heavy", 322, G, { patrol: false }).enemy("blade", 332, G).enemy("blade", 336, G).enemy("phantom", 346, G).enemy("sniper", 356, 12, { patrol: false, facing: -1 }).platform(354, 12, 5);
  L.wave(362, {
    id: "w3", lock: [350, 380],
    waves: [[{ type: "colossus", x: 372, y: G, mini: true }, { type: "teleporter", x: 352, y: G, delay: 1, facing: 1 }, { type: "drone", x: 362, y: 8, delay: 1.4 }]],
    reward: [{ kind: "hpBig", x: 364, y: G - 1 }, { kind: "gren", x: 367, y: G - 1 }],
  });
  L.dialogue(384, "l26-clear", { when: (w) => w.triggers.find((t) => t.id === "w3")?.done });
  L.exit(430, G);
  L.objective("main", { text: "Take the tether base", target: "reach" });
  L.objective("intel", { text: "Recover the tether codes", target: "intel", need: 1, optional: true, scrap: 50 });
  L.objective("nodeath", { text: "Lose no lives", target: "nodeath", optional: true, scrap: 80 });
  return L.build();
}

/* --- 27. Orbital Facility ------------------------------------------------------- */
export function orbitalFacility() {
  const H = 26;
  const F = 22;
  const L = level({ id: 27, name: "Orbital Facility", chapter: 6, theme: "orbital", w: 440, h: H, startX: 3, subtitle: "Gravity is a suggestion", gravity: 0.6, parTime: 540 });
  L.ground(0, 50, F).ceiling(0, 440, 2).dialogue(4, "l27-open").enemy("teleporter", 14, F).enemy("robot", 26, F).prop("crate", 38, F);
  // Void crossing: floating hull plates.
  L.hazard(50, 130, F + 1, 3).platform(56, F - 2, 3).platform(66, F - 5, 3).platform(76, F - 8, 3).platform(86, F - 5, 3).platform(96, F - 3, 3).platform(106, F - 7, 3).platform(116, F - 4, 3).platform(126, F - 6, 3);
  L.enemy("drone", 64, 8).enemy("rocketDrone", 90, 6).enemy("drone", 116, 8);
  L.ground(130, 220, F).checkpoint(134, F).enemy("phantom", 142, F).laser(150, F, 4, 1, 1).laser(156, F, 4, 1, 1, 1).enemy("turret", 166, 6, { patrol: false, facing: -1, ceiling: true }).enemy("shield", 176, F).prop("pad", 186, F, { label: "X" });
  L.mesa(190, F - 9, 30).prop("pad", 196, F - 9, { label: "X" }).secret(204, F - 13, 5, 3).intel(206, F - 9).pickup("hpBig", 210, F - 9).enemy("sniper", 216, F - 9, { patrol: false, facing: -1 });
  L.wave(200, {
    id: "w1", lock: [188, 218],
    waves: [
      [{ type: "teleporter", x: 212, y: F }, { type: "phantom", x: 190, y: F, delay: 0.4, facing: 1 }, { type: "drone", x: 200, y: 8, delay: 0.8 }, { type: "rocketDrone", x: 214, y: 7, delay: 1.1 }],
      [{ type: "mech", x: 212, y: F, mini: true }, { type: "teleporter", x: 190, y: F, delay: 0.6, facing: 1 }, { type: "phantom", x: 204, y: F, drop: true, delay: 1.2 }],
    ],
    reward: [{ kind: "hpBig", x: 200, y: F - 1 }, { kind: "weapon:plasma", x: 203, y: F - 1 }],
  });
  L.hazard(220, 300, F + 1, 3).platform(226, F - 3, 3).platform(236, F - 7, 3).platform(246, F - 10, 3).platform(256, F - 7, 3).platform(266, F - 4, 3).platform(276, F - 8, 3).platform(286, F - 5, 3).platform(296, F - 2, 3);
  L.enemy("drone", 234, 7).enemy("drone", 260, 6).enemy("rocketDrone", 286, 6);
  L.ground(300, 440, F).checkpoint(304, F).enemy("robot", 314, F).enemy("robot", 320, F).glass(328, F - 4, 1, 4).enemy("flame", 338, F).enemy("heavy", 348, F, { patrol: false }).laser(356, F, 4, 0.9, 1.2);
  L.wave(364, {
    id: "w2", lock: [352, 382],
    waves: [[{ type: "colossus", x: 374, y: F, mini: true }, { type: "phantom", x: 354, y: F, delay: 0.8, facing: 1 }, { type: "drone", x: 364, y: 8, delay: 1.2 }]],
    reward: [{ kind: "hpBig", x: 366, y: F - 1 }, { kind: "gren", x: 369, y: F - 1 }],
  });
  L.dialogue(386, "l27-clear", { when: (w) => w.triggers.find((t) => t.id === "w2")?.done });
  L.exit(420, F);
  L.objective("main", { text: "Cross the orbital facility", target: "reach" });
  L.objective("intel", { text: "Recover the station schematics", target: "intel", need: 1, optional: true, scrap: 50 });
  L.objective("nodeath", { text: "Lose no lives", target: "nodeath", optional: true, scrap: 60 });
  return L.build();
}

/* --- 28. Core Reactor ------------------------------------------------------------- */
export function coreReactor() {
  const H = 22;
  const F = 18;
  const L = level({ id: 28, name: "Core Reactor", chapter: 6, theme: "orbital", w: 420, h: H, startX: 3, subtitle: "Kill the pumps", gravity: 0.8, parTime: 420 });
  L.ground(0, 60, F).ceiling(0, 420, 2).dialogue(4, "l28-open");
  L.script(6, (w) => {
    w.countdown = 330;
    w.emit({ type: "event", title: "REACTOR SPIN-UP", sub: "5:30 to shutdown" });
  });
  L.enemy("robot", 16, F).prop("pump", 26, F).enemy("turret", 34, 6, { patrol: false, facing: -1, ceiling: true }).enemy("flame", 44, F).enemy("shield", 52, F);
  L.vent(58, 2, F);
  L.ground(60, 150, F).enemy("heavy", 70, F, { patrol: false }).prop("pump", 82, F).laser(90, F, 4, 1, 1).laser(96, F, 4, 1, 1, 1).enemy("teleporter", 106, F).enemy("robot", 116, F).enemy("robot", 122, F);
  L.wave(126, {
    id: "w1", lock: [114, 144],
    waves: [[{ type: "flame", x: 138, y: F }, { type: "teleporter", x: 116, y: F, delay: 0.4, facing: 1 }, { type: "rocketDrone", x: 128, y: 7, delay: 0.8 }, { type: "shield", x: 140, y: F, delay: 1.2 }]],
    reward: [{ kind: "hpBig", x: 128, y: F - 1 }, { kind: "ammo", x: 131, y: F - 1 }],
  });
  L.checkpoint(146, F);
  L.hazard(150, 176, F + 1, 3).platform(154, F - 2, 3).platform(162, F - 5, 3).platform(170, F - 2, 3).enemy("drone", 160, 8).enemy("drone", 168, 8);
  L.ground(176, 280, F).prop("pump", 186, F).enemy("turret", 194, F, { patrol: false, facing: -1 }).enemy("mech", 208, F).breakable(218, F - 3, 1, 3).secret(219, F - 4, 5, 4, { cover: false }).intel(222, F).enemy("phantom", 232, F).enemy("heavy", 244, F, { patrol: false }).prop("pump", 256, F).checkpoint(266, F).prop("ammo", 270, F);
  L.vent(274, 3, F);
  L.ground(280, 420, F).prop("gate", 300, F, { flag: "pumps" }).flagAt(282, "pumps", { when: (w) => w.objectives.find((o) => o.id === "pumps")?.done });
  L.dialogue(284, "l28-clear", { when: (w) => w.objectives.find((o) => o.id === "pumps")?.done });
  L.enemy("robot", 310, F).enemy("robot", 316, F).enemy("teleporter", 326, F).laser(336, F, 4, 0.9, 1.2).enemy("flame", 346, F);
  L.script(360, (w) => {
    w.countdown = null;
    w.emit({ type: "event", title: "COUNTDOWN STALLED", sub: "pumps are dead" });
  });
  L.exit(392, F);
  L.objective("pumps", { text: "Destroy the four coolant pumps", target: "pump", need: 4, scrap: 80 });
  L.objective("main", { text: "Escape before the reactor spins up", target: "reach" });
  L.objective("intel", { text: "Recover the reactor logs", target: "intel", need: 1, optional: true, scrap: 50 });
  L.objective("nodeath", { text: "Lose no lives", target: "nodeath", optional: true, scrap: 60 });
  return L.build();
}

/* --- 29. The Last Stand ----------------------------------------------------------- */
export function theLastStand() {
  const L = level({ id: 29, name: "The Last Stand", chapter: 6, theme: "orbital", w: 400, h: 20, startX: 3, subtitle: "Everything she has left", gravity: 0.8, parTime: 600 });
  L.ground(0, 60, G).dialogue(4, "l29-open").enemy("shield", 14, G).enemy("heavy", 24, G, { patrol: false }).enemy("phantom", 34, G).enemy("teleporter", 44, G).prop("ammo", 54, G);
  gap(L, 60, 66, G, { steps: [[62, 14, 3]] });
  L.ground(66, 150, G).enemy("mech", 76, G).enemy("robot", 88, G).enemy("flame", 98, G).enemy("turret", 106, 11, { patrol: false, facing: -1, ceiling: true }).block(102, 8, 10, 3).prop("cover", 114, G);
  L.wave(120, {
    id: "w1", lock: [108, 138],
    waves: [
      [{ type: "shield", x: 132, y: G }, { type: "blade", x: 110, y: G, delay: 0.4, facing: 1 }, { type: "blade", x: 134, y: G, delay: 0.6 }, { type: "heavy", x: 130, y: G, delay: 1 }, { type: "drone", x: 122, y: 8, delay: 1.3 }],
      [{ type: "teleporter", x: 132, y: G }, { type: "phantom", x: 110, y: G, delay: 0.4, facing: 1 }, { type: "flame", x: 134, y: G, delay: 0.8 }, { type: "rocketDrone", x: 122, y: 7, delay: 1.1 }, { type: "grenadier", x: 128, y: G, drop: true, delay: 1.5 }],
      [{ type: "mech", x: 132, y: G, mini: true }, { type: "robot", x: 110, y: G, delay: 0.5, facing: 1 }, { type: "robot", x: 134, y: G, delay: 0.8 }, { type: "sniper", x: 120, y: G, drop: true, delay: 1.4 }],
      [{ type: "tank", x: 134, y: G, mini: true }, { type: "heli", x: 120, y: 4, delay: 1, mini: true }],
    ],
    reward: [{ kind: "hpBig", x: 122, y: G - 1 }, { kind: "gren", x: 125, y: G - 1 }, { kind: "ammo", x: 128, y: G - 1 }, { kind: "armor", x: 131, y: G - 1 }],
  });
  L.checkpoint(142, G).breakable(144, 13, 1, 3).secret(145, 12, 4, 4, { cover: false }).intel(147, G);
  gap(L, 150, 156, G, { steps: [[152, 14, 3]] });
  L.ground(156, 260, G).enemy("heavy", 166, G, { patrol: false }).enemy("heavy", 172, G, { patrol: false }).prop("cover", 180, G).enemy("phantom", 190, G).enemy("phantom", 196, G).platform(204, 12, 5).enemy("sniper", 206, 12, { patrol: false, facing: -1 }).enemy("flame", 216, G).enemy("teleporter", 226, G).checkpoint(240, G).prop("ammo", 244, G).pickup("hpBig", 246, G);
  gap(L, 260, 266, G, { steps: [[262, 14, 3]] });
  L.ground(266, 400, G).prop("cover", 274, G);
  L.wave(280, {
    id: "w2", lock: [268, 298],
    waves: [
      [{ type: "colossus", x: 290, y: G, mini: true }, { type: "teleporter", x: 270, y: G, delay: 0.8, facing: 1 }, { type: "drone", x: 282, y: 8, delay: 1.2 }],
      [{ type: "mech", x: 292, y: G, mini: true }, { type: "mech", x: 270, y: G, delay: 0.6, facing: 1, mini: true }, { type: "rocketDrone", x: 282, y: 7, delay: 1 }],
    ],
    reward: [{ kind: "hpBig", x: 282, y: G - 1 }, { kind: "gren", x: 285, y: G - 1 }],
  });
  L.dialogue(302, "l29-clear", { when: (w) => w.triggers.find((t) => t.id === "w2")?.done });
  L.exit(360, G);
  L.objective("main", { text: "Hold the last stand", target: "reach" });
  L.objective("intel", { text: "Recover Nadia's orders", target: "intel", need: 1, optional: true, scrap: 50 });
  L.objective("nodeath", { text: "Lose no lives", target: "nodeath", optional: true, scrap: 100 });
  return L.build();
}

/* --- 30. Final Boss ------------------------------------------------------------------ */
export function finalBoss() {
  const L = level({ id: 30, name: "Final Boss", chapter: 6, theme: "orbital", w: 300, h: 20, startX: 3, intro: "ch6-l30-intro", outro: "ch6-outro", subtitle: "Sunspear", gravity: 0.85, parTime: 600 });
  L.ground(0, 60, G).enemy("phantom", 14, G).enemy("teleporter", 26, G).enemy("shield", 38, G).enemy("heavy", 48, G, { patrol: false }).prop("ammo", 56, G);
  gap(L, 60, 66, G, { steps: [[62, 14, 3]] });
  L.ground(66, 140, G).laser(74, G, 4, 1, 1).enemy("robot", 84, G).enemy("robot", 90, G).enemy("flame", 100, G).enemy("turret", 110, 11, { patrol: false, facing: -1, ceiling: true }).block(106, 8, 10, 3).checkpoint(126, G).pickup("hpBig", 130, G).prop("ammo", 133, G).pickup("armor", 136, G);
  // The lens chamber.
  L.ground(140, 300, G);
  L.boss(150, "sunspear", { lock: [142, 178], bx: 160, by: 9, delay: 1.5 });
  L.script(144, (w) => w.emit({ type: "music", intensity: 5 }));
  L.pickup("hpBig", 184, G).exit(220, G);
  L.objective("main", { text: "Fracture the lens", target: "reach" });
  L.objective("nodeath", { text: "Lose no lives", target: "nodeath", optional: true, scrap: 200 });
  return L.build();
}

export const CHAPTER_6 = [finalOffensive, orbitalFacility, coreReactor, theLastStand, finalBoss];
