/**
 * Chapter 4 — The Machine. Laser gates on timers, glass that shatters,
 * drone swarms, low-gravity test halls, teleport pads, blink troopers
 * and phantoms, and the Custodian.
 */

import { level, gap } from "../level-dsl.js";

const G = 16;

/* --- 16. Research Facility ------------------------------------------------------- */
export function researchFacility() {
  const L = level({ id: 16, name: "Research Facility", chapter: 4, theme: "machine", w: 420, h: 20, startX: 3, intro: "ch4-intro", subtitle: "Keep moving", parTime: 420 });
  L.ground(0, 60, G).dialogue(4, "l16-open").enemy("robot", 14, G).glass(22, 12, 1, 4).enemy("teleporter", 30, G).prop("crate", 40, G);
  L.laser(48, G, 4, 1.2, 1.2).enemy("drone", 54, 8);
  gap(L, 60, 65, G, { steps: [[62, 14, 2]] });
  L.ground(65, 150, G).enemy("turret", 72, 11, { patrol: false, facing: -1, ceiling: true }).block(68, 8, 10, 3).enemy("shield", 82, G).prop("terminal", 90, G, { label: "log" });
  L.laser(98, G, 4, 1, 1, 0).laser(104, G, 4, 1, 1, 1).enemy("teleporter", 114, G).enemy("robot", 122, G);
  L.wave(126, {
    id: "w1", lock: [114, 144],
    waves: [
      [{ type: "teleporter", x: 138, y: G }, { type: "drone", x: 120, y: 8, delay: 0.5 }, { type: "drone", x: 136, y: 8, delay: 0.7 }, { type: "robot", x: 116, y: G, delay: 1, facing: 1 }],
      [{ type: "rocketDrone", x: 140, y: 7 }, { type: "teleporter", x: 116, y: G, delay: 0.5, facing: 1 }, { type: "shield", x: 138, y: G, delay: 1 }, { type: "phantom", x: 128, y: G, drop: true, delay: 1.4 }],
    ],
    reward: [{ kind: "hp", x: 128, y: G - 1 }, { kind: "weapon:arc", x: 131, y: G - 1 }],
  });
  L.checkpoint(148, G);
  gap(L, 150, 156, G, { steps: [[152, 14, 3]] });
  L.ground(156, 250, G).glass(162, 12, 1, 4).secret(163, 11, 6, 5, { cover: false }).intel(166, G).pickup("hpBig", 168, G);
  L.enemy("heavy", 180, G, { patrol: false }).laser(188, G, 4, 0.9, 1.3).laser(196, G, 4, 0.9, 1.3, 1.1).enemy("teleporter", 206, G).prop("terminal", 214, G, { label: "log" }).enemy("turret", 222, G, { patrol: false, facing: -1 });
  L.platform(230, 12, 5).enemy("sniper", 232, 12, { patrol: false, facing: -1 }).enemy("robot", 240, G).checkpoint(246, G);
  gap(L, 250, 256, G, { steps: [[252, 14, 3]] });
  L.ground(256, 420, G).enemy("drone", 264, 8).enemy("drone", 270, 9).enemy("rocketDrone", 280, 7).enemy("shield", 290, G).enemy("phantom", 300, G);
  L.wave(306, {
    id: "w2", lock: [294, 324],
    waves: [
      [{ type: "robot", x: 318, y: G }, { type: "teleporter", x: 296, y: G, delay: 0.4, facing: 1 }, { type: "drone", x: 306, y: 8, delay: 0.8 }, { type: "drone", x: 312, y: 8, delay: 1 }],
      [{ type: "mech", x: 318, y: G, mini: true }, { type: "teleporter", x: 296, y: G, delay: 0.6, facing: 1 }, { type: "rocketDrone", x: 308, y: 7, delay: 1.2 }],
    ],
    reward: [{ kind: "hpBig", x: 308, y: G - 1 }, { kind: "gren", x: 311, y: G - 1 }],
  });
  L.dialogue(328, "l16-clear", { when: (w) => w.triggers.find((t) => t.id === "w2")?.done });
  L.exit(396, G);
  L.objective("main", { text: "Cut through the research wing", target: "reach" });
  L.objective("logs", { text: "Pull both research logs", target: "terminal", need: 2, optional: true, scrap: 50 });
  L.objective("intel", { text: "Recover the Custodian's specs", target: "intel", need: 1, optional: true, scrap: 40 });
  L.objective("nodeath", { text: "Lose no lives", target: "nodeath", optional: true, scrap: 60 });
  return L.build();
}

/* --- 17. Drone City ------------------------------------------------------------- */
export function droneCity() {
  const H = 28;
  const F = 24;
  const L = level({ id: 17, name: "Drone City", chapter: 4, theme: "machine", w: 460, h: H, startX: 3, subtitle: "Look up", parTime: 480 });
  L.ground(0, 50, F).dialogue(4, "l17-open").enemy("drone", 14, 16).enemy("drone", 22, 15).enemy("robot", 30, F).prop("crate", 40, F);
  // A tower to climb on updrafts.
  L.hazard(50, 80, F + 1, 3).prop("fan", 54, F - 2).platform(58, 20, 4).platform(64, 16, 4).platform(70, 12, 4).platform(76, 9, 3);
  L.enemy("drone", 62, 10).enemy("rocketDrone", 72, 6).mesa(80, 8, 60).enemy("turret", 88, 8, { patrol: false, facing: -1 }).enemy("robot", 100, 8).enemy("teleporter", 112, 8).prop("ammo", 120, 8);
  L.wave(126, {
    id: "w1", lock: [114, 144],
    waves: [
      [{ type: "drone", x: 130, y: 2 }, { type: "drone", x: 136, y: 2, delay: 0.3 }, { type: "drone", x: 118, y: 2, delay: 0.6 }, { type: "rocketDrone", x: 140, y: 1, delay: 1 }],
      [{ type: "rocketDrone", x: 118, y: 1 }, { type: "rocketDrone", x: 140, y: 1, delay: 0.5 }, { type: "drone", x: 130, y: 2, delay: 0.8 }, { type: "teleporter", x: 138, y: 8, delay: 1.2 }],
    ],
    reward: [{ kind: "hp", x: 128, y: 7 }, { kind: "weapon:ricochet", x: 131, y: 7 }],
  });
  L.checkpoint(138, 8);
  // Descend across rooftops with gaps.
  gap(L, 140, 146, 8, { steps: [[142, 6, 3]] });
  L.mesa(146, 12, 40).enemy("heavy", 156, 12, { patrol: false }).enemy("drone", 166, 4).enemy("shield", 176, 12);
  gap(L, 186, 192, 12, { steps: [[188, 10, 3]] });
  L.mesa(192, 16, 60).enemy("turret", 200, 16, { patrol: false, facing: -1 }).glass(208, 12, 1, 4).secret(209, 11, 6, 5, { cover: false }).intel(212, 16).enemy("teleporter", 224, 16).enemy("rocketDrone", 236, 8).checkpoint(246, 16);
  gap(L, 252, 258, 16, { steps: [[254, 14, 3]] });
  L.ground(258, 360, F).prop("fan", 262, F - 2).platform(268, 18, 5).enemy("drone", 272, 12).enemy("drone", 280, 12).enemy("robot", 290, F).enemy("robot", 296, F).prop("crate", 304, F).prop("ammo", 306, F);
  L.wave(310, {
    id: "w2", lock: [298, 328],
    waves: [
      [{ type: "drone", x: 322, y: 12 }, { type: "drone", x: 300, y: 12, delay: 0.3 }, { type: "drone", x: 314, y: 10, delay: 0.6 }, { type: "drone", x: 326, y: 10, delay: 0.9 }, { type: "robot", x: 300, y: F, delay: 1.2, facing: 1 }],
      [{ type: "heli", x: 314, y: 6, mini: true }, { type: "teleporter", x: 300, y: F, delay: 0.8, facing: 1 }],
    ],
    reward: [{ kind: "hpBig", x: 312, y: F - 1 }, { kind: "gren", x: 315, y: F - 1 }, { kind: "armor", x: 318, y: F - 1 }],
  });
  L.dialogue(332, "l17-clear", { when: (w) => w.triggers.find((t) => t.id === "w2")?.done });
  gap(L, 360, 366, F, { steps: [[362, F - 2, 3]] });
  L.ground(366, 460, F).enemy("shield", 376, F).enemy("phantom", 386, F).enemy("turret", 396, F, { patrol: false, facing: -1 }).exit(430, F);
  L.objective("main", { text: "Cross Drone City", target: "reach" });
  L.objective("intel", { text: "Find the drone control key", target: "intel", need: 1, optional: true, scrap: 50 });
  L.objective("nodeath", { text: "Lose no lives", target: "nodeath", optional: true, scrap: 60 });
  return L.build();
}

/* --- 18. Cybernetic Lab ---------------------------------------------------------- */
export function cyberneticLab() {
  const H = 24;
  const F = 20;
  const L = level({ id: 18, name: "Cybernetic Lab", chapter: 4, theme: "machine", w: 440, h: H, startX: 3, subtitle: "Weir", outro: "l18-weir", parTime: 480 });
  L.ground(0, 50, F).dialogue(4, "l18-open").enemy("teleporter", 16, F).enemy("robot", 28, F).prop("crate", 40, F);
  // Low-gravity void hall: long floating jumps over laser floors.
  L.gravity(50, 120, 0.42).hazard(50, 170, F + 1, 3).platform(58, F - 2, 3).platform(70, F - 6, 3).platform(84, F - 9, 3).platform(98, F - 6, 3).platform(112, F - 2, 3).platform(126, F - 5, 3).platform(140, F - 8, 3).platform(154, F - 3, 3);
  L.enemy("drone", 76, 8).enemy("drone", 104, 7).enemy("rocketDrone", 132, 6).gravity(120, 50, 0.42);
  L.ground(170, 280, F).checkpoint(174, F).enemy("phantom", 184, F).enemy("teleporter", 196, F).prop("pad", 206, F, { label: "A" }).glass(212, F - 4, 1, 4);
  L.mesa(214, F - 8, 30).prop("pad", 220, F - 8, { label: "A" }).secret(228, F - 12, 5, 3).intel(230, F - 8).pickup("hpBig", 234, F - 8).enemy("sniper", 240, F - 8, { patrol: false, facing: -1 });
  L.enemy("heavy", 248, F, { patrol: false }).prop("terminal", 254, F, { label: "weir" });
  L.wave(256, {
    id: "w1", lock: [244, 274],
    waves: [
      [{ type: "teleporter", x: 268, y: F }, { type: "phantom", x: 246, y: F, delay: 0.5, facing: 1 }, { type: "drone", x: 258, y: 8, delay: 0.8 }, { type: "robot", x: 270, y: F, delay: 1.2 }],
      [{ type: "phantom", x: 268, y: F }, { type: "teleporter", x: 246, y: F, delay: 0.4, facing: 1 }, { type: "rocketDrone", x: 258, y: 7, delay: 0.9 }, { type: "shield", x: 270, y: F, delay: 1.3 }],
    ],
    reward: [{ kind: "hp", x: 258, y: F - 1 }, { kind: "weapon:umbra", x: 261, y: F - 1 }],
  });
  L.checkpoint(278, F);
  L.gravity(280, 60, 0.42).hazard(280, 340, F + 1, 3).platform(288, F - 3, 3).platform(302, F - 8, 3).platform(316, F - 4, 3).platform(330, F - 7, 3).enemy("drone", 296, 6).enemy("drone", 322, 5);
  L.ground(340, 440, F).enemy("robot", 350, F).enemy("robot", 356, F).enemy("teleporter", 366, F).laser(374, F, 4, 1, 1).enemy("heavy", 384, F, { patrol: false });
  L.dialogue(390, "l18-clear", { when: (w) => w.kills >= 24 });
  L.exit(420, F);
  L.objective("main", { text: "Reach Dr. Weir", target: "reach" });
  L.objective("intel", { text: "Recover the keystone file", target: "intel", need: 1, optional: true, scrap: 60 });
  L.objective("nodeath", { text: "Lose no lives", target: "nodeath", optional: true, scrap: 60 });
  return L.build();
}

/* --- 19. Defense Grid ---------------------------------------------------------------- */
export function defenseGrid() {
  const L = level({ id: 19, name: "Defense Grid", chapter: 4, theme: "machine", w: 420, h: 20, startX: 3, subtitle: "Hold the link", parTime: 540 });
  L.ground(0, 70, G).dialogue(4, "l19-open").enemy("turret", 12, G, { patrol: false, facing: -1 }).laser(20, G, 4, 1, 1).laser(26, G, 4, 1, 1, 1).enemy("robot", 36, G).enemy("turret", 44, 11, { patrol: false, facing: -1, ceiling: true }).block(40, 8, 10, 3).enemy("teleporter", 56, G);
  gap(L, 70, 75, G, { steps: [[72, 14, 2]] });
  L.ground(75, 170, G).laser(82, G, 4, 0.8, 1.4).laser(88, G, 4, 0.8, 1.4, 0.7).laser(94, G, 4, 0.8, 1.4, 1.4).enemy("heavy", 104, G, { patrol: false }).enemy("shield", 114, G).enemy("robot", 124, G);
  L.platform(130, 12, 5).enemy("sniper", 132, 12, { patrol: false, facing: -1 }).glass(140, 12, 1, 4).secret(141, 11, 6, 5, { cover: false }).intel(144, G).prop("ammo", 152, G).checkpoint(160, G);
  gap(L, 170, 176, G, { steps: [[172, 14, 3]] });
  // The uplink: hold three waves at the terminal.
  L.ground(176, 280, G).prop("terminal", 226, G, { label: "uplink" }).dialogue(200, "l19-uplink");
  L.wave(212, {
    id: "w1", lock: [200, 240],
    waves: [
      [{ type: "robot", x: 232, y: G }, { type: "teleporter", x: 202, y: G, delay: 0.4, facing: 1 }, { type: "drone", x: 214, y: 8, delay: 0.8 }, { type: "drone", x: 228, y: 8, delay: 1 }],
      [{ type: "shield", x: 232, y: G }, { type: "phantom", x: 202, y: G, delay: 0.4, facing: 1 }, { type: "rocketDrone", x: 220, y: 7, delay: 0.8 }, { type: "heavy", x: 234, y: G, delay: 1.2 }, { type: "teleporter", x: 212, y: G, drop: true, delay: 1.6 }],
      [{ type: "mech", x: 232, y: G, mini: true }, { type: "teleporter", x: 202, y: G, delay: 0.6, facing: 1 }, { type: "drone", x: 216, y: 8, delay: 1 }, { type: "drone", x: 224, y: 8, delay: 1.2 }],
    ],
    reward: [{ kind: "hpBig", x: 214, y: G - 1 }, { kind: "gren", x: 217, y: G - 1 }, { kind: "ammo", x: 220, y: G - 1 }],
  });
  L.checkpoint(250, G).enemy("turret", 258, G, { patrol: false, facing: -1 }).laser(266, G, 4, 1, 1).enemy("robot", 274, G);
  gap(L, 280, 286, G, { steps: [[282, 14, 3]] });
  L.ground(286, 420, G).enemy("heavy", 296, G, { patrol: false }).enemy("teleporter", 306, G).enemy("phantom", 316, G);
  L.miniboss(322, "colossus", { lock: [310, 344], bx: 336, by: G, id: "colossus" });
  L.dialogue(312, "l19-clear", { when: (w) => w.triggers.find((t) => t.id === "colossus")?.done });
  L.pickup("hpBig", 350, G).exit(396, G);
  L.objective("uplink", { text: "Hold the uplink terminal", target: "terminal", need: 1, scrap: 40 });
  L.objective("main", { text: "Break the defense grid", target: "reach" });
  L.objective("intel", { text: "Recover the grid schematics", target: "intel", need: 1, optional: true, scrap: 40 });
  L.objective("nodeath", { text: "Lose no lives", target: "nodeath", optional: true, scrap: 60 });
  return L.build();
}

/* --- 20. The Machine ------------------------------------------------------------ */
export function theMachine() {
  const L = level({ id: 20, name: "The Machine", chapter: 4, theme: "machine", w: 340, h: 20, startX: 3, intro: "ch4-l20-intro", outro: "ch4-outro", subtitle: "Custodian", parTime: 480 });
  L.ground(0, 60, G).enemy("robot", 12, G).enemy("teleporter", 24, G).laser(34, G, 4, 1, 1).enemy("drone", 44, 8).enemy("drone", 50, 8).prop("ammo", 56, G);
  gap(L, 60, 66, G, { steps: [[62, 14, 3]] });
  L.ground(66, 150, G).enemy("turret", 74, 11, { patrol: false, facing: -1, ceiling: true }).block(70, 8, 10, 3).enemy("phantom", 84, G).enemy("shield", 94, G).enemy("heavy", 104, G, { patrol: false });
  L.wave(110, {
    id: "w1", lock: [98, 128],
    waves: [
      [{ type: "teleporter", x: 122, y: G }, { type: "teleporter", x: 100, y: G, delay: 0.5, facing: 1 }, { type: "drone", x: 110, y: 8, delay: 0.8 }, { type: "rocketDrone", x: 120, y: 7, delay: 1.1 }],
      [{ type: "robot", x: 122, y: G }, { type: "phantom", x: 100, y: G, delay: 0.5, facing: 1 }, { type: "mech", x: 124, y: G, delay: 1, mini: true }],
    ],
    reward: [{ kind: "hpBig", x: 112, y: G - 1 }, { kind: "weapon:cannon", x: 115, y: G - 1 }],
  });
  L.checkpoint(132, G).prop("crate", 136, G).intel(138, G).prop("ammo", 142, G);
  gap(L, 150, 156, G, { steps: [[152, 14, 3]] });
  L.ground(156, 220, G).enemy("robot", 164, G).enemy("robot", 170, G).laser(178, G, 4, 0.9, 1.2).laser(184, G, 4, 0.9, 1.2, 1).enemy("teleporter", 196, G).enemy("phantom", 206, G).checkpoint(214, G).pickup("hpBig", 217, G);
  L.ground(220, 340, G);
  L.boss(232, "machine", { lock: [222, 258], bx: 240, by: 8, delay: 1.2 });
  L.dialogue(224, "l20-clear", { when: (w) => w.bossDead });
  L.pickup("hpBig", 264, G).prop("ammo", 268, G).exit(300, G);
  L.objective("main", { text: "Destroy the Custodian", target: "reach" });
  L.objective("intel", { text: "Recover the Custodian's core dump", target: "intel", need: 1, optional: true, scrap: 50 });
  L.objective("nodeath", { text: "Lose no lives", target: "nodeath", optional: true, scrap: 80 });
  return L.build();
}

export const CHAPTER_4 = [researchFacility, droneCity, cyberneticLab, defenseGrid, theMachine];
