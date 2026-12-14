/**
 * Chapter 2 — Iron Territory. Foundries and factories: steam vents,
 * conveyor belts, crushers, moving platforms, ceiling turrets, combat
 * robots and the Iron General.
 */

import { level, gap, climb } from "../level-dsl.js";

const G = 16;

/* --- 6. Industrial Front ----------------------------------------------------- */
export function industrialFront() {
  const L = level({ id: 6, name: "Industrial Front", chapter: 2, theme: "industrial", w: 400, h: 20, startX: 3, intro: "ch2-intro", subtitle: "Be the wrench", parTime: 420 });
  L.ground(0, 60, G).dialogue(4, "l6-open").prop("fence", 10, G).prop("fence", 12, G).enemy("rifle", 18, G).prop("crate", 26, G).prop("barrel", 28, G);
  L.vent(34, 2).enemy("robot", 44, G).prop("sandbag", 52, G).enemy("shotgun", 56, G);
  gap(L, 60, 65, G, { steps: [[62, 14, 2]] });
  L.ground(65, 150, G).conveyor(70, 84, G, -1).enemy("heavy", 92, G, { patrol: false }).platform(88, 12, 5).pickup("scrap", 90, 12, { value: 12 });
  L.vent(100, 3).enemy("turret", 108, 11, { patrol: false, facing: -1, ceiling: true }).block(104, 8, 12, 3).enemy("robot", 116, G).prop("ammo", 122, G);
  L.wave(126, {
    id: "w1", lock: [114, 144],
    waves: [
      [{ type: "rifle", x: 138, y: G }, { type: "robot", x: 142, y: G, delay: 0.5 }, { type: "shotgun", x: 118, y: G, drop: true, delay: 1 }],
      [{ type: "drone", x: 140, y: 8 }, { type: "drone", x: 118, y: 8, delay: 0.4 }, { type: "heavy", x: 140, y: G, delay: 1 }, { type: "rifle", x: 116, y: G, delay: 1.4, facing: 1 }],
    ],
    reward: [{ kind: "hp", x: 128, y: G - 1 }, { kind: "gren", x: 131, y: G - 1 }],
  });
  L.checkpoint(148, G);
  gap(L, 150, 156, G, { steps: [[152, 14, 2]] });
  // Pipe gallery: bg tiles, a secret inside the big pipe.
  L.ground(156, 250, G).bg(160, 8, 40, 5).breakable(176, 12, 1, 4).secret(177, 11, 6, 5, { cover: false }).intel(180, G).pickup("hpBig", 182, G);
  L.conveyor(190, 206, G, 1).crusher(196, G, 44, 2.4).enemy("robot", 214, G).enemy("shield", 222, G).vent(228, 2);
  L.platform(232, 12, 6).enemy("sniper", 236, 12, { patrol: false, facing: -1 }).prop("fuel", 244, G);
  L.checkpoint(248, G);
  gap(L, 250, 256, G, { steps: [[252, 14, 3]] });
  L.ground(256, 400, G).enemy("heavy", 264, G, { patrol: false }).enemy("rifle", 272, G).prop("generator", 280, G).enemy("turret", 288, G, { patrol: false, facing: -1 });
  L.wave(294, {
    id: "w2", lock: [282, 312],
    waves: [
      [{ type: "robot", x: 306, y: G }, { type: "robot", x: 286, y: G, delay: 0.6, facing: 1 }, { type: "drone", x: 300, y: 8, delay: 1 }],
      [{ type: "mech", x: 306, y: G, mini: true }, { type: "rifle", x: 286, y: G, delay: 1, facing: 1 }],
    ],
    reward: [{ kind: "hpBig", x: 296, y: G - 1 }, { kind: "ammo", x: 299, y: G - 1 }],
  });
  L.dialogue(316, "l6-clear", { when: (w) => w.triggers.find((t) => t.id === "w2")?.done });
  L.prop("crate", 330, G).pickup("weapon:hmg", 331, G).exit(370, G);
  L.objective("main", { text: "Breach the industrial front", target: "reach" });
  L.objective("gen", { text: "Destroy the yard generator", target: "generator", need: 1, optional: true, scrap: 40 });
  L.objective("intel", { text: "Find the intel in the pipe gallery", target: "intel", need: 1, optional: true, scrap: 40 });
  L.objective("nodeath", { text: "Lose no lives", target: "nodeath", optional: true, scrap: 60 });
  return L.build();
}

/* --- 7. Factory District -------------------------------------------------------- */
export function factoryDistrict() {
  const H = 22;
  const F = 18;
  const L = level({ id: 7, name: "Factory District", chapter: 2, theme: "industrial", w: 420, h: H, startX: 3, subtitle: "Timing is everything", parTime: 480 });
  L.ground(0, 40, F).dialogue(4, "l7-open").enemy("rifle", 16, F).prop("crate", 24, F).enemy("robot", 32, F);
  // Conveyor bridge over a steam pit; belts push you forward.
  L.hazard(40, 70, F + 1, 3).conveyor(40, 56, F, 1).conveyor(58, 70, F, 1).clear(56, F, 2, 1);
  L.enemy("drone", 50, 10).enemy("drone", 64, 9);
  L.ground(70, 150, F).crusher(78, F, 46, 2.2, 0).crusher(86, F, 46, 2.2, 1.1).enemy("heavy", 96, F, { patrol: false }).prop("equipment", 104, F, { label: "gen" });
  L.platform(110, 14, 5).platform(118, 11, 5).enemy("sniper", 120, 11, { patrol: false, facing: -1 }).pickup("scrap", 112, 14, { value: 12 });
  L.enemy("turret", 128, 13, { patrol: false, facing: -1, ceiling: true }).block(124, 10, 10, 3).enemy("shield", 136, F).prop("equipment", 144, F, { label: "gen" });
  L.checkpoint(148, F);
  // Moving platforms across a wide vent.
  L.hazard(150, 186, F + 1, 3).prop("platform", 156, F - 1, { mx: 26 * 16, period: 6 }).prop("platform", 172, F - 4, { my: 3 * 16, period: 3 });
  L.enemy("drone", 166, 8).enemy("rocketDrone", 178, 7);
  L.ground(186, 280, F).enemy("robot", 194, F).enemy("robot", 200, F).vent(208, 3, F);
  L.wave(214, {
    id: "w1", lock: [202, 232],
    waves: [
      [{ type: "robot", x: 226, y: F }, { type: "shield", x: 228, y: F, delay: 0.5 }, { type: "drone", x: 208, y: 8, delay: 0.8 }, { type: "rifle", x: 204, y: F, drop: true, delay: 1.2 }],
      [{ type: "heavy", x: 226, y: F }, { type: "grenadier", x: 204, y: F, delay: 0.5, facing: 1 }, { type: "rocketDrone", x: 216, y: 7, delay: 1 }, { type: "robot", x: 210, y: F, drop: true, delay: 1.6 }],
    ],
    reward: [{ kind: "hp", x: 216, y: F - 1 }, { kind: "weapon:plasma", x: 219, y: F - 1 }],
  });
  L.prop("equipment", 240, F, { label: "gen" }).enemy("turret", 248, F, { patrol: false, facing: -1 }).prop("crate", 256, F).intel(258, F).checkpoint(262, F);
  L.crusher(268, F, 46, 2, 0.5).crusher(274, F, 46, 2, 1.5);
  gap(L, 280, 286, F, { steps: [[282, F - 2, 3]] });
  L.ground(286, 420, F).enemy("heavy", 296, F, { patrol: false }).enemy("shield", 306, F).enemy("robot", 314, F).prop("fuel", 322, F).prop("fuel", 325, F);
  L.wave(330, {
    id: "w2", lock: [318, 348],
    waves: [[{ type: "mech", x: 342, y: F, mini: true }, { type: "drone", x: 322, y: 8, delay: 0.5 }, { type: "drone", x: 344, y: 8, delay: 0.8 }, { type: "robot", x: 320, y: F, delay: 1.2, facing: 1 }]],
    reward: [{ kind: "hpBig", x: 332, y: F - 1 }, { kind: "gren", x: 335, y: F - 1 }],
  });
  L.dialogue(352, "l7-clear", { when: (w) => w.triggers.find((t) => t.id === "w2")?.done });
  L.exit(392, F);
  L.objective("main", { text: "Cross the factory district", target: "reach" });
  L.objective("gens", { text: "Destroy the three line generators", target: "equipment", need: 3, optional: true, scrap: 50 });
  L.objective("intel", { text: "Recover the production schematics", target: "intel", need: 1, optional: true, scrap: 40 });
  L.objective("nodeath", { text: "Lose no lives", target: "nodeath", optional: true, scrap: 60 });
  return L.build();
}

/* --- 8. Assembly Line ----------------------------------------------------------- */
export function assemblyLine() {
  const H = 24;
  const F = 20;
  const U = 10; // upper floor
  const L = level({ id: 8, name: "Assembly Line", chapter: 2, theme: "industrial", w: 440, h: H, startX: 3, subtitle: "Look up, aim up", parTime: 480 });
  L.ground(0, 50, F).dialogue(4, "l8-open").enemy("rifle", 14, F).enemy("turret", 22, 12, { patrol: false, facing: -1, ceiling: true }).block(18, 9, 10, 3).prop("crate", 30, F).enemy("robot", 40, F);
  L.conveyor(50, 90, F, 1).crusher(60, F, 50, 2.4, 0).crusher(74, F, 50, 2.4, 1.2).enemy("turret", 84, 12, { patrol: false, facing: -1, ceiling: true }).block(80, 9, 10, 3);
  L.ground(90, 160, F).enemy("shield", 98, F).enemy("heavy", 108, F, { patrol: false }).enemy("drone", 100, 10).enemy("drone", 114, 9);
  L.wave(118, {
    id: "w1", lock: [106, 136],
    waves: [
      [{ type: "robot", x: 130, y: F }, { type: "robot", x: 108, y: F, delay: 0.5, facing: 1 }, { type: "drone", x: 120, y: 8, delay: 0.8 }, { type: "drone", x: 126, y: 8, delay: 1 }],
      [{ type: "rocketDrone", x: 132, y: 7 }, { type: "shield", x: 108, y: F, delay: 0.5, facing: 1 }, { type: "heavy", x: 130, y: F, delay: 1 }, { type: "grenadier", x: 118, y: F, drop: true, delay: 1.5 }],
    ],
    reward: [{ kind: "hp", x: 120, y: F - 1 }, { kind: "ammo", x: 123, y: F - 1 }],
  });
  L.checkpoint(140, F);
  // Elevator to the upper line.
  L.prop("elevator", 150, F, { to: -(F - U) * 16 }).block(152, U, 300, 1).clear(152, U, 2, 1);
  L.mesa(158, U, 100).enemy("robot", 168, U).enemy("turret", 176, U, { patrol: false, facing: -1 }).conveyor(184, 210, U, -1).enemy("heavy", 216, U, { patrol: false }).vent(224, 2, U);
  L.platform(232, U - 4, 5).secret(236, U - 8, 5, 3).intel(238, U - 4).pickup("hpBig", 240, U - 4);
  L.enemy("shield", 244, U).enemy("robot", 252, U).checkpoint(256, U);
  L.hazard(258, 278, U + 1, 12).prop("platform", 262, U - 1, { mx: 10 * 16, period: 4 });
  L.mesa(278, U, 60).enemy("drone", 286, 4).enemy("rocketDrone", 296, 3).enemy("heavy", 304, U, { patrol: false }).prop("fuel", 312, U).prop("ammo", 320, U);
  // Drop back down to the floor: a shaft.
  L.clear(338, U, 6, 10).ground(338, 440, F).prop("crate", 346, F).enemy("robot", 356, F).enemy("robot", 362, F);
  L.wave(368, {
    id: "w2", lock: [356, 386],
    waves: [[{ type: "mech", x: 380, y: F, mini: true }, { type: "robot", x: 358, y: F, delay: 0.6, facing: 1 }, { type: "drone", x: 370, y: 10, delay: 1 }, { type: "drone", x: 376, y: 10, delay: 1.3 }]],
    reward: [{ kind: "hpBig", x: 370, y: F - 1 }, { kind: "gren", x: 373, y: F - 1 }],
  });
  L.dialogue(390, "l8-clear", { when: (w) => w.triggers.find((t) => t.id === "w2")?.done });
  L.exit(416, F);
  L.objective("main", { text: "Ride the line to the far dock", target: "reach" });
  L.objective("intel", { text: "Steal the focusing-ring schematics", target: "intel", need: 1, optional: true, scrap: 50 });
  L.objective("time", { text: "Finish under six minutes", target: "time", need: 360, optional: true, scrap: 60 });
  return L.build();
}

/* --- 9. Heavy Weapons Depot ------------------------------------------------------- */
export function weaponsDepot() {
  const L = level({ id: 9, name: "Heavy Weapons Depot", chapter: 2, theme: "industrial", w: 380, h: 20, startX: 3, subtitle: "Shopping trip", parTime: 420 });
  L.ground(0, 60, G).dialogue(4, "l9-open").prop("sandbag", 12, G).enemy("heavy", 18, G, { patrol: false }).prop("blastdoor", 30, G).enemy("shield", 38, G).enemy("shield", 44, G).prop("crate", 52, G).pickup("weapon:hmg", 53, G);
  gap(L, 60, 65, G, { steps: [[62, 14, 2]] });
  L.ground(65, 150, G).prop("equipment", 72, G, { label: "dump" }).enemy("grenadier", 80, G, { patrol: false }).enemy("turret", 88, 11, { patrol: false, facing: -1, ceiling: true }).block(84, 8, 10, 3);
  L.enemy("heavy", 96, G, { patrol: false }).prop("fuel", 104, G).prop("fuel", 107, G).enemy("robot", 116, G).prop("blastdoor", 124, G);
  L.wave(128, {
    id: "w1", lock: [116, 146],
    waves: [
      [{ type: "shield", x: 140, y: G }, { type: "heavy", x: 144, y: G, delay: 0.5 }, { type: "grenadier", x: 118, y: G, delay: 0.8, facing: 1 }],
      [{ type: "robot", x: 142, y: G }, { type: "robot", x: 118, y: G, delay: 0.5, facing: 1 }, { type: "rocketDrone", x: 130, y: 7, delay: 1 }, { type: "heavy", x: 144, y: G, delay: 1.5 }],
    ],
    reward: [{ kind: "hp", x: 130, y: G - 1 }, { kind: "weapon:rocket", x: 133, y: G - 1 }],
  });
  L.checkpoint(148, G);
  gap(L, 150, 156, G, { steps: [[152, 14, 3]] });
  L.ground(156, 260, G).prop("equipment", 164, G, { label: "dump" }).enemy("turret", 172, G, { patrol: false, facing: -1 }).enemy("turret", 180, 11, { patrol: false, facing: -1, ceiling: true }).block(176, 8, 10, 3);
  L.platform(186, 12, 5).enemy("sniper", 188, 12, { patrol: false, facing: -1 }).breakable(196, 13, 1, 3).secret(197, 12, 5, 4, { cover: false }).intel(200, G).pickup("weapon:sniper", 202, G);
  L.enemy("shield", 212, G).enemy("heavy", 222, G, { patrol: false }).prop("crate", 230, G).prop("ammo", 232, G).enemy("robot", 240, G).enemy("flame", 250, G);
  L.checkpoint(258, G);
  gap(L, 260, 265, G, { steps: [[262, 14, 2]] });
  L.ground(265, 380, G).prop("blastdoor", 272, G).enemy("flame", 282, G).enemy("shield", 290, G).enemy("shield", 296, G);
  L.wave(302, {
    id: "w2", lock: [290, 320],
    waves: [
      [{ type: "heavy", x: 314, y: G }, { type: "flame", x: 292, y: G, delay: 0.5, facing: 1 }, { type: "shield", x: 316, y: G, delay: 1 }],
      [{ type: "mech", x: 314, y: G, mini: true }, { type: "grenadier", x: 292, y: G, delay: 0.8, facing: 1 }, { type: "rocketDrone", x: 304, y: 7, delay: 1.2 }],
    ],
    reward: [{ kind: "hpBig", x: 304, y: G - 1 }, { kind: "gren", x: 307, y: G - 1 }, { kind: "armor", x: 310, y: G - 1 }],
  });
  L.dialogue(324, "l9-clear", { when: (w) => w.triggers.find((t) => t.id === "w2")?.done });
  L.prop("crate", 336, G).pickup("weapon:hmg", 337, G).exit(360, G);
  L.objective("main", { text: "Raid the depot", target: "reach" });
  L.objective("dumps", { text: "Destroy both ammo dumps", target: "equipment", need: 2, optional: true, scrap: 50 });
  L.objective("intel", { text: "Find the depot manifest", target: "intel", need: 1, optional: true, scrap: 40 });
  L.objective("nodeath", { text: "Lose no lives", target: "nodeath", optional: true, scrap: 60 });
  return L.build();
}

/* --- 10. Iron General ------------------------------------------------------------- */
export function ironGeneral() {
  const L = level({ id: 10, name: "Iron General", chapter: 2, theme: "industrial", w: 360, h: 20, startX: 3, intro: "ch2-l10-intro", outro: "ch2-outro", subtitle: "Chapels fall", parTime: 480 });
  L.ground(0, 60, G).enemy("robot", 14, G).enemy("robot", 20, G).prop("crate", 28, G).conveyor(32, 48, G, -1).enemy("heavy", 54, G, { patrol: false });
  gap(L, 60, 66, G, { steps: [[62, 14, 3]] });
  L.ground(66, 160, G).crusher(74, G, 44, 2.2, 0).crusher(80, G, 44, 2.2, 1.1).enemy("shield", 90, G).enemy("flame", 100, G).enemy("turret", 108, 11, { patrol: false, facing: -1, ceiling: true }).block(104, 8, 10, 3);
  L.wave(114, {
    id: "w1", lock: [102, 132],
    waves: [
      [{ type: "robot", x: 126, y: G }, { type: "robot", x: 128, y: G, delay: 0.4 }, { type: "drone", x: 110, y: 8, delay: 0.8 }, { type: "shield", x: 104, y: G, delay: 1, facing: 1 }],
      [{ type: "mech", x: 126, y: G, mini: true }, { type: "heavy", x: 104, y: G, delay: 0.6, facing: 1 }, { type: "rocketDrone", x: 118, y: 7, delay: 1.2 }],
    ],
    reward: [{ kind: "hpBig", x: 116, y: G - 1 }, { kind: "weapon:plasma", x: 119, y: G - 1 }],
  });
  L.checkpoint(140, G).prop("ammo", 144, G).prop("crate", 148, G).intel(150, G);
  gap(L, 160, 166, G, { steps: [[162, 14, 3]] });
  L.ground(166, 240, G).enemy("heavy", 174, G, { patrol: false }).enemy("flame", 182, G).enemy("robot", 190, G).platform(196, 12, 5).enemy("sniper", 198, 12, { patrol: false, facing: -1 }).prop("fuel", 206, G).enemy("shield", 214, G).enemy("shield", 220, G);
  L.checkpoint(234, G).prop("ammo", 237, G).pickup("hpBig", 239, G);
  // The rail head: the General's arena.
  L.ground(240, 360, G).prop("sandbag", 250, G);
  L.boss(254, "ironGeneral", { lock: [242, 280], bx: 272, by: G, delay: 1.2 });
  L.dialogue(246, "l10-clear", { when: (w) => w.bossDead });
  L.pickup("hpBig", 286, G).prop("ammo", 290, G).exit(320, G);
  L.objective("main", { text: "Destroy the Iron General", target: "reach" });
  L.objective("intel", { text: "Recover the rail manifests", target: "intel", need: 1, optional: true, scrap: 50 });
  L.objective("nodeath", { text: "Lose no lives", target: "nodeath", optional: true, scrap: 80 });
  return L.build();
}

export const CHAPTER_2 = [industrialFront, factoryDistrict, assemblyLine, weaponsDepot, ironGeneral];
