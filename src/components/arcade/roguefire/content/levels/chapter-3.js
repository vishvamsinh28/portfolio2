/**
 * Chapter 3 — The Underground. Dark tunnels lit by lamps and muzzle
 * flashes, acid pools, mine carts, phantoms, collapsing planks, the
 * old metro's moving trains, and the Excavator.
 */

import { level, gap, climb } from "../level-dsl.js";

const lamp = (L, x, y) => L.prop("lamp", x, y);

/* --- 11. Underground Entrance ----------------------------------------------- */
export function undergroundEntrance() {
  const H = 26;
  const L = level({ id: 11, name: "Underground Entrance", chapter: 3, theme: "underground", w: 400, h: H, startX: 3, startY: 8, intro: "ch3-intro", subtitle: "Fire to see", dark: 0.55, parTime: 480 });
  // A high entrance ledge descending into the dark.
  L.ground(0, 40, 8).ceiling(0, 400, 2).dialogue(4, "l11-open");
  lamp(L, 10, 8).enemy("rifle", 20, 8).prop("rock", 30, 8);
  L.ground(40, 90, 14).platform(40, 11, 4);
  lamp(L, 52, 14).enemy("blade", 58, 14).enemy("phantom", 72, 14).prop("crate", 80, 14).pickup("hp", 82, 14);
  L.hazard(90, 96, 15, 4).platform(92, 12, 2);
  L.ground(96, 160, 14).enemy("heavy", 106, 14, { patrol: false });
  lamp(L, 112, 14).platform(120, 10, 5).secret(124, 6, 5, 3).intel(126, 10).enemy("shotgun", 134, 14).enemy("phantom", 146, 14);
  L.wave(150, {
    id: "w1", lock: [138, 168],
    waves: [
      [{ type: "blade", x: 162, y: 14 }, { type: "blade", x: 140, y: 14, delay: 0.5, facing: 1 }, { type: "phantom", x: 158, y: 14, delay: 1 }],
      [{ type: "heavy", x: 162, y: 14 }, { type: "grenadier", x: 140, y: 14, delay: 0.6, facing: 1 }, { type: "phantom", x: 150, y: 14, delay: 1.2 }],
    ],
    reward: [{ kind: "hp", x: 152, y: 13 }, { kind: "gren", x: 155, y: 13 }],
  });
  L.checkpoint(170, 14);
  lamp(L, 174, 14);
  // Down a shaft: platforms descending to the deep floor.
  L.ground(160, 180, 14).clear(180, 14, 10, 12).platform(182, 17, 3).platform(186, 20, 3).platform(182, 23, 3);
  const D = 24; // deep floor row
  L.ground(180, 300, D).hazard(190, 196, D + 1, 1);
  lamp(L, 200, D).enemy("robot", 206, D).enemy("phantom", 216, D).prop("rock", 224, D).enemy("blade", 232, D).enemy("blade", 236, D);
  L.hazard(244, 252, D, 2).platform(246, D - 3, 2).platform(249, D - 3, 2).clear(244, D, 8, 2).hazard(244, 252, D + 1, 1);
  lamp(L, 256, D).enemy("heavy", 264, D, { patrol: false }).enemy("sniper", 276, D - 4, { patrol: false, facing: -1 }).platform(274, D - 4, 5).prop("ammo", 284, D).checkpoint(292, D);
  L.hazard(300, 306, D + 1, 1).platform(302, D - 2, 2).clear(300, 306, D, 1);
  L.ground(306, 400, D).enemy("phantom", 316, D).enemy("phantom", 326, D);
  lamp(L, 320, D).enemy("robot", 336, D).enemy("grenadier", 348, D, { patrol: false });
  L.wave(352, {
    id: "w2", lock: [340, 370],
    waves: [[{ type: "phantom", x: 364, y: D }, { type: "blade", x: 342, y: D, delay: 0.4, facing: 1 }, { type: "robot", x: 366, y: D, delay: 0.8 }, { type: "phantom", x: 350, y: D, delay: 1.4 }]],
    reward: [{ kind: "hpBig", x: 354, y: D - 1 }],
  });
  L.dialogue(374, "l11-clear", { when: (w) => w.triggers.find((t) => t.id === "w2")?.done });
  L.exit(388, D);
  L.objective("main", { text: "Descend to the mine", target: "reach" });
  L.objective("intel", { text: "Find the survey cache", target: "intel", need: 1, optional: true, scrap: 40 });
  L.objective("nodeath", { text: "Lose no lives", target: "nodeath", optional: true, scrap: 60 });
  return L.build();
}

/* --- 12. Mining Facility ------------------------------------------------------- */
export function miningFacility() {
  const H = 22;
  const F = 18;
  const L = level({ id: 12, name: "Mining Facility", chapter: 3, theme: "underground", w: 460, h: H, startX: 3, subtitle: "Ride the rail", dark: 0.5, parTime: 480 });
  L.ground(0, 60, F).ceiling(0, 460, 2).dialogue(4, "l12-open");
  lamp(L, 8, F).enemy("robot", 18, F).prop("crate", 26, F).enemy("blade", 34, F);
  lamp(L, 40, F).enemy("phantom", 48, F).prop("ammo", 56, F);
  // The cart ride: a long acid trench with turrets on the far wall.
  L.hazard(60, 170, F + 1, 3).prop("cart", 62, F, { mx: 106 * 16 });
  L.platform(80, 12, 3).enemy("turret", 82, 12, { patrol: false, facing: -1 }).platform(110, 11, 3).enemy("turret", 112, 11, { patrol: false, facing: -1 }).enemy("drone", 96, 9).enemy("drone", 130, 8).enemy("rocketDrone", 150, 8);
  L.ground(170, 280, F);
  lamp(L, 174, F).checkpoint(176, F).enemy("heavy", 186, F, { patrol: false }).enemy("shield", 196, F).prop("rock", 204, F);
  L.platform(210, 14, 5).platform(218, 11, 5).secret(222, 7, 5, 3).intel(224, 11).enemy("sniper", 212, 14, { patrol: false, facing: 1 });
  L.enemy("blade", 232, F).enemy("blade", 236, F).enemy("phantom", 246, F);
  L.wave(250, {
    id: "w1", lock: [238, 268],
    waves: [
      [{ type: "robot", x: 262, y: F }, { type: "phantom", x: 240, y: F, delay: 0.5, facing: 1 }, { type: "drone", x: 252, y: 8, delay: 0.9 }],
      [{ type: "mech", x: 262, y: F, mini: true }, { type: "blade", x: 240, y: F, delay: 0.5, facing: 1 }, { type: "blade", x: 244, y: F, delay: 0.7, facing: 1 }],
    ],
    reward: [{ kind: "hpBig", x: 252, y: F - 1 }, { kind: "weapon:flame", x: 255, y: F - 1 }],
  });
  L.checkpoint(272, F);
  // Second rail: a shorter cart over a pit with a drop-through into a lower gallery.
  L.hazard(280, 340, F + 1, 3).prop("cart", 282, F, { mx: 56 * 16 }).enemy("drone", 300, 8).enemy("drone", 320, 9).platform(310, 10, 4).enemy("grenadier", 312, 10, { patrol: false, facing: -1 });
  L.ground(340, 460, F);
  lamp(L, 344, F).enemy("flame", 352, F).enemy("shield", 362, F).enemy("robot", 372, F).prop("fuel", 380, F);
  lamp(L, 386, F).enemy("phantom", 392, F).enemy("phantom", 398, F).checkpoint(404, F);
  L.wave(410, {
    id: "w2", lock: [398, 428],
    waves: [[{ type: "heavy", x: 422, y: F }, { type: "phantom", x: 400, y: F, delay: 0.4, facing: 1 }, { type: "rocketDrone", x: 412, y: 7, delay: 0.8 }, { type: "flame", x: 424, y: F, delay: 1.2 }]],
    reward: [{ kind: "hp", x: 412, y: F - 1 }, { kind: "gren", x: 415, y: F - 1 }],
  });
  L.dialogue(432, "l12-clear", { when: (w) => w.triggers.find((t) => t.id === "w2")?.done });
  L.exit(446, F);
  L.objective("main", { text: "Ride the rail to the metro", target: "reach" });
  L.objective("intel", { text: "Recover the foreman's ledger", target: "intel", need: 1, optional: true, scrap: 40 });
  L.objective("time", { text: "Finish under seven minutes", target: "time", need: 420, optional: true, scrap: 50 });
  return L.build();
}

/* --- 13. Abandoned Metro ------------------------------------------------------- */
export function abandonedMetro() {
  const H = 22;
  const F = 18;
  const L = level({ id: 13, name: "Abandoned Metro", chapter: 3, theme: "underground", w: 440, h: H, startX: 3, subtitle: "Someone kept the power on", dark: 0.45, parTime: 480 });
  L.ground(0, 50, F).ceiling(0, 440, 2).dialogue(4, "l13-open");
  lamp(L, 8, F).enemy("rifle", 16, F).enemy("phantom", 28, F).prop("crate", 40, F);
  // Platform edge and the tracks: trains as moving platforms over the third rail.
  L.hazard(50, 120, F + 1, 3).prop("platform", 54, F - 1, { mx: 22 * 16, period: 5 }).prop("platform", 78, F - 1, { mx: 38 * 16, period: 7, phase: 2.5 });
  L.enemy("drone", 70, 9).enemy("drone", 100, 9).enemy("turret", 86, 12, { patrol: false, facing: -1, ceiling: true }).block(82, 9, 10, 3);
  L.ground(120, 210, F);
  lamp(L, 124, F).checkpoint(126, F).enemy("heavy", 134, F, { patrol: false }).enemy("shield", 144, F).glass(150, F - 3, 1, 3).secret(151, F - 4, 6, 4, { cover: false }).intel(154, F).pickup("hpBig", 156, F);
  L.enemy("phantom", 170, F).enemy("blade", 180, F).enemy("blade", 184, F);
  lamp(L, 190, F).enemy("robot", 198, F);
  L.wave(200, {
    id: "w1", lock: [188, 218],
    waves: [
      [{ type: "phantom", x: 212, y: F }, { type: "phantom", x: 190, y: F, delay: 0.5, facing: 1 }, { type: "rifle", x: 204, y: F, drop: true, delay: 1 }],
      [{ type: "heavy", x: 212, y: F }, { type: "blade", x: 190, y: F, delay: 0.5, facing: 1 }, { type: "grenadier", x: 214, y: F, delay: 1 }, { type: "shotgun", x: 202, y: F, drop: true, delay: 1.4 }],
    ],
    reward: [{ kind: "hp", x: 202, y: F - 1 }, { kind: "ammo", x: 205, y: F - 1 }],
  });
  L.hazard(210, 270, F + 1, 3).prop("platform", 214, F - 1, { mx: 22 * 16, period: 4.5 }).prop("platform", 240, F - 3, { mx: 26 * 16, period: 5, phase: 2 });
  L.enemy("rocketDrone", 230, 8).enemy("drone", 256, 9);
  L.ground(270, 360, F);
  lamp(L, 274, F).checkpoint(276, F).enemy("flame", 286, F).enemy("robot", 296, F).prop("rock", 304, F).enemy("phantom", 312, F).enemy("sniper", 322, F - 4, { patrol: false, facing: -1 }).platform(320, F - 4, 5).prop("ammo", 330, F);
  L.wave(336, {
    id: "w2", lock: [324, 354],
    waves: [[{ type: "mech", x: 348, y: F, mini: true }, { type: "phantom", x: 326, y: F, delay: 0.6, facing: 1 }, { type: "phantom", x: 350, y: F, delay: 1 }]],
    reward: [{ kind: "hpBig", x: 338, y: F - 1 }, { kind: "gren", x: 341, y: F - 1 }],
  });
  L.hazard(360, 380, F + 1, 3).platform(363, F - 2, 3).platform(369, F - 3, 3).platform(375, F - 2, 3);
  L.ground(380, 440, F);
  lamp(L, 384, F).enemy("shield", 392, F).enemy("heavy", 402, F, { patrol: false });
  L.dialogue(408, "l13-clear", { when: (w) => w.kills >= 26 });
  L.exit(424, F);
  L.objective("main", { text: "Ride the metro to the reactor line", target: "reach" });
  L.objective("intel", { text: "Recover the sealed-line records", target: "intel", need: 1, optional: true, scrap: 40 });
  L.objective("nodeath", { text: "Lose no lives", target: "nodeath", optional: true, scrap: 60 });
  return L.build();
}

/* --- 14. Reactor Tunnels -------------------------------------------------------- */
export function reactorTunnels() {
  const H = 26;
  const F = 22;
  const U = 12;
  const L = level({ id: 14, name: "Reactor Tunnels", chapter: 3, theme: "underground", w: 420, h: H, startX: 3, subtitle: "Three charges", dark: 0.4, parTime: 540 });
  L.ground(0, 70, F).ceiling(0, 420, 2).dialogue(4, "l14-open");
  lamp(L, 8, F).enemy("robot", 16, F).enemy("flame", 28, F).prop("terminal", 40, F, { label: "charge" }).enemy("shield", 50, F).enemy("shield", 56, F);
  lamp(L, 62, F);
  L.vent(66, 3, F);
  L.ground(70, 150, F).enemy("heavy", 80, F, { patrol: false }).enemy("turret", 90, 16, { patrol: false, facing: -1, ceiling: true }).block(86, 13, 10, 3).enemy("phantom", 100, F);
  L.wave(106, {
    id: "w1", lock: [94, 124],
    waves: [
      [{ type: "flame", x: 118, y: F }, { type: "shield", x: 96, y: F, delay: 0.5, facing: 1 }, { type: "phantom", x: 112, y: F, delay: 1 }],
      [{ type: "heavy", x: 118, y: F }, { type: "robot", x: 96, y: F, delay: 0.5, facing: 1 }, { type: "rocketDrone", x: 108, y: 10, delay: 1 }],
    ],
    reward: [{ kind: "hp", x: 108, y: F - 1 }, { kind: "weapon:cannon", x: 111, y: F - 1 }],
  });
  L.checkpoint(128, F).prop("terminal", 136, F, { label: "charge" });
  lamp(L, 140, F);
  // Elevator up to the reactor gallery.
  L.prop("elevator", 146, F, { to: -(F - U) * 16 }).block(149, U, 200, 1).clear(149, U, 2, 1);
  L.mesa(154, U, 120).enemy("flame", 164, U).enemy("robot", 176, U).enemy("phantom", 188, U).prop("rock", 196, U).enemy("heavy", 206, U, { patrol: false });
  lamp(L, 214, U).platform(220, U - 4, 5).secret(224, U - 8, 5, 3).intel(226, U - 4).enemy("sniper", 236, U, { patrol: false, facing: -1 }).enemy("shield", 246, U).prop("terminal", 258, U, { label: "charge" }).checkpoint(264, U);
  L.hazard(274, 300, U + 1, 12).prop("platform", 278, U - 1, { mx: 12 * 16, period: 4 }).enemy("drone", 286, 4).enemy("drone", 294, 5);
  L.mesa(300, U, 50).enemy("flame", 308, U).enemy("robot", 318, U).enemy("heavy", 328, U, { patrol: false });
  lamp(L, 336, U);
  // Drop shaft to the exit gate, which opens once the three charges are set.
  L.clear(350, U, 6, 10).ground(350, 420, F).prop("gate", 380, F, { flag: "charges" });
  lamp(L, 362, F).enemy("phantom", 366, F).enemy("phantom", 372, F);
  L.flagAt(352, "charges", { when: (w) => w.objectives.find((o) => o.id === "charges")?.done });
  L.dialogue(354, "l14-clear", { when: (w) => w.objectives.find((o) => o.id === "charges")?.done });
  L.exit(404, F);
  L.objective("charges", { text: "Set charges at three terminals", target: "terminal", need: 3, scrap: 60 });
  L.objective("main", { text: "Escape through the reactor gate", target: "reach" });
  L.objective("intel", { text: "Recover the reactor blueprints", target: "intel", need: 1, optional: true, scrap: 40 });
  L.objective("nodeath", { text: "Lose no lives", target: "nodeath", optional: true, scrap: 60 });
  return L.build();
}

/* --- 15. The Excavator ----------------------------------------------------------- */
export function theExcavator() {
  const H = 22;
  const F = 18;
  const L = level({ id: 15, name: "The Excavator", chapter: 3, theme: "underground", w: 340, h: H, startX: 3, intro: "ch3-l15-intro", outro: "ch3-outro", subtitle: "Teodor", dark: 0.35, parTime: 480 });
  L.ground(0, 60, F).ceiling(0, 340, 2);
  lamp(L, 8, F).enemy("robot", 16, F).enemy("phantom", 28, F).enemy("blade", 40, F).enemy("blade", 44, F).prop("ammo", 52, F);
  gap(L, 60, 66, F, { steps: [[62, F - 2, 3]] });
  L.ground(66, 150, F);
  lamp(L, 70, F).enemy("heavy", 78, F, { patrol: false }).enemy("flame", 90, F).enemy("turret", 100, 12, { patrol: false, facing: -1, ceiling: true }).block(96, 9, 10, 3).enemy("shield", 110, F);
  L.wave(116, {
    id: "w1", lock: [104, 134],
    waves: [
      [{ type: "phantom", x: 128, y: F }, { type: "robot", x: 106, y: F, delay: 0.5, facing: 1 }, { type: "drone", x: 118, y: 8, delay: 0.9 }, { type: "blade", x: 130, y: F, delay: 1.2 }],
      [{ type: "mech", x: 128, y: F, mini: true }, { type: "phantom", x: 106, y: F, delay: 0.6, facing: 1 }, { type: "flame", x: 130, y: F, delay: 1.2 }],
    ],
    reward: [{ kind: "hpBig", x: 118, y: F - 1 }, { kind: "weapon:rocket", x: 121, y: F - 1 }],
  });
  L.checkpoint(140, F).prop("crate", 144, F).intel(146, F);
  gap(L, 150, 156, F, { steps: [[152, F - 2, 3]] });
  L.ground(156, 220, F);
  lamp(L, 160, F).enemy("robot", 168, F).enemy("robot", 174, F).enemy("sniper", 186, F - 4, { patrol: false, facing: -1 }).platform(184, F - 4, 5).enemy("heavy", 196, F, { patrol: false }).prop("ammo", 206, F).pickup("hpBig", 208, F).checkpoint(214, F);
  // The shaft floor: the Excavator's arena.
  L.ground(220, 340, F);
  lamp(L, 226, F);
  lamp(L, 262, F);
  L.boss(232, "excavator", { lock: [222, 262], bx: 252, by: F, delay: 1.2 });
  L.dialogue(224, "l15-clear", { when: (w) => w.bossDead });
  L.pickup("hpBig", 268, F).prop("ammo", 272, F).exit(300, F);
  L.objective("main", { text: "Destroy the Excavator", target: "reach" });
  L.objective("intel", { text: "Recover the shaft survey", target: "intel", need: 1, optional: true, scrap: 50 });
  L.objective("nodeath", { text: "Lose no lives", target: "nodeath", optional: true, scrap: 80 });
  return L.build();
}

export const CHAPTER_3 = [undergroundEntrance, miningFacility, abandonedMetro, reactorTunnels, theExcavator];
