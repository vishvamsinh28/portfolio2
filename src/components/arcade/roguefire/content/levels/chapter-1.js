/**
 * Chapter 1 — The Fall. Verdance Valley: jungle outposts, the old
 * highway, an ambush in the canopy, the relay station and Colonel
 * Brandt's ridge. Levels are authored left to right in tiles (16px).
 */

import { level, gap, tower, climb, trench, bridge } from "../level-dsl.js";

const G = 16; // valley floor row for most of chapter 1

/* --- 1. Outpost Zero ----------------------------------------------------- */
export function outpostZero() {
  const L = level({ id: 1, name: "Outpost Zero", chapter: 1, theme: "jungle", w: 400, h: 20, startX: 3, intro: "ch1-intro", subtitle: "Break the ear", parTime: 420 });

  // Clearing.
  L.ground(0, 40, G).dialogue(4, "l1-open");
  L.prop("crate", 10, G).prop("crate", 14, G).prop("tree", 7, G).prop("tree", 22, G);
  L.platform(18, 12, 4).pickup("scrap", 19, 12, { value: 8 }).pickup("scrap", 21, 12, { value: 8 });
  L.enemy("rifle", 27, G, { facing: -1 }).prop("fence", 31, G).prop("fence", 33, G).enemy("rifle", 37, G, { facing: -1 });
  gap(L, 40, 46, G, { steps: [[42, 14, 3]] });

  // Watchtower.
  L.ground(46, 90, G).dialogue(48, "l1-tower");
  L.prop("barrel", 55, G).prop("barrel", 57, G).enemy("rifle", 60, G).enemy("rifle", 63, G, { patrol: false });
  tower(L, 70, G, 8, { sniper: true, side: -1 });
  L.pickup("scrap", 67, 13, { value: 6 }).prop("ammo", 66, G);
  L.enemy("shotgun", 82, G).prop("crate", 86, G).pickup("hp", 87, G);
  gap(L, 90, 96, G, { steps: [[92, 14, 2]] });

  // Outpost wall and the first waves.
  L.ground(96, 150, G).dialogue(98, "l1-wall");
  L.prop("sandbag", 100, G).enemy("rifle", 101, G, { patrol: false }).prop("door", 104, G);
  L.prop("turretBase", 108, G);
  L.wave(109, {
    id: "w1", lock: [96, 126],
    waves: [
      [{ type: "rifle", x: 118, y: G }, { type: "rifle", x: 122, y: G, delay: 0.4 }, { type: "shotgun", x: 112, y: G, drop: true, delay: 1.2 }],
      [{ type: "grenadier", x: 124, y: G }, { type: "rifle", x: 107, y: G, delay: 0.6, facing: 1 }, { type: "heavy", x: 120, y: G, delay: 1.4 }],
    ],
    reward: [{ kind: "hp", x: 111, y: G - 1 }, { kind: "gren", x: 113, y: G - 1 }],
  });
  L.dialogue(127, "l1-radars").prop("radar", 131, G).prop("fuel", 135, G).enemy("rifle", 138, G, { patrol: false, facing: -1 }).prop("radar", 141, G);
  L.prop("crate", 144, G).checkpoint(147, G);

  // The condemned bridge.
  L.dialogue(149, "l1-bridge");
  bridge(L, 150, 160, G);
  L.ground(160, 215, G).enemy("grenadier", 166, G, { patrol: false });

  // Trench run.
  trench(L, 170, 200, G, { every: 8, heavy: 186 });
  L.prop("crate", 172, G).pickup("weapon:shotgun", 173, G);
  L.platform(180, 12, 5).enemy("rifle", 182, 12, { patrol: false });
  L.enemy("shotgun", 196, G).enemy("shotgun", 206, G).prop("barrel", 200, G).prop("barrel", 202, G);
  // Secret alcove above the trench's end.
  L.platform(204, 13, 3).platform(208, 10, 3).block(211, 7, 6, 1).block(211, 12, 6, 1).block(216, 8, 1, 4);
  L.secret(211, 8, 5, 4).intel(214, 12);
  gap(L, 215, 222, G, { steps: [[218, 14, 2]] });

  // Comms yard.
  L.ground(222, 290, G).dialogue(224, "l1-yard");
  L.prop("antenna", 240, G).prop("antenna", 262, G).prop("sandbag", 232, G).prop("sandbag", 250, G);
  L.wave(236, {
    id: "w2", lock: [224, 254],
    waves: [
      [{ type: "rifle", x: 246, y: G }, { type: "rifle", x: 250, y: G, drop: true, delay: 0.5 }, { type: "shotgun", x: 240, y: G, delay: 0.9 }],
      [{ type: "grenadier", x: 252, y: G }, { type: "heavy", x: 246, y: G, delay: 0.6 }, { type: "rifle", x: 227, y: G, facing: 1, delay: 1 }],
    ],
    reward: [{ kind: "gren", x: 238, y: G - 1 }, { kind: "hp", x: 241, y: G - 1 }],
  });
  L.prop("ammo", 258, G).prop("crate", 260, G).prop("fuel", 266, G);
  L.platform(270, 10, 5).enemy("sniper", 272, 10, { patrol: false, facing: -1 });
  L.enemy("rifle", 280, G).enemy("rifle", 284, G, { patrol: false }).checkpoint(288, G);

  // Cliff climb.
  L.dialogue(291, "l1-cliff");
  L.ground(290, 296, G).prop("spring", 293, G);
  const top = climb(L, 296, G, 3, { rise: 2, run: 6 });
  L.enemy("rifle", 305, 12, { patrol: false, facing: -1 }).enemy("shotgun", 316, top.y, { patrol: false, facing: -1 });
  L.mesa(top.x, top.y, 330 - top.x).prop("fuel", 322, top.y).prop("crate", 326, top.y).pickup("hp", 327, top.y);
  L.stairs(330, top.y + 1, 4, 1); // down onto the arena plateau
  const A = top.y + 4; // arena floor row (14)

  // The Warden's plateau.
  L.mesa(334, A, 66).dialogue(336, "l1-warden");
  L.prop("sandbag", 342, A).prop("barrel", 350, A).prop("barrel", 352, A);
  L.boss(345, "warden", { lock: [338, 368], bx: 362, by: A, delay: 0.9 });
  L.dialogue(340, "l1-clear", { when: (w) => w.bossDead });
  L.prop("ammo", 372, A).pickup("hpBig", 375, A).exit(384, A);

  L.objective("main", { text: "Reach the extraction point", target: "reach" });
  L.objective("radars", { text: "Destroy both radar dishes", target: "radar", need: 2, optional: true, scrap: 40 });
  L.objective("intel", { text: "Recover the intel cache", target: "intel", need: 1, optional: true, scrap: 40 });
  L.objective("nodeath", { text: "Lose no lives", target: "nodeath", optional: true, scrap: 60 });
  return L.build();
}

export const CHAPTER_1 = [outpostZero];

/* --- 2. Broken Highway --------------------------------------------------- */
export function brokenHighway() {
  const L = level({ id: 2, name: "Broken Highway", chapter: 1, theme: "jungle", w: 420, h: 20, startX: 3, intro: "ch1-l2-intro", subtitle: "Stop the convoy", parTime: 420 });
  L.ground(0, 52, G).dialogue(4, "l2-open");
  L.prop("wreck", 14, G).prop("barrel", 20, G).enemy("rifle", 24, G).prop("wreck", 34, G).enemy("shotgun", 38, G).prop("equipment", 46, G, { label: "tanker" });
  gap(L, 52, 57, G, { steps: [[54, 14, 2]] });
  L.ground(57, 124, G).prop("sandbag", 62, G).enemy("grenadier", 70, G, { patrol: false });
  // The overpass: a slab with a sniper on it and a breakable wall hiding intel beneath.
  L.block(80, 10, 14, 1).platform(76, 13, 4).enemy("sniper", 88, 10, { patrol: false, facing: -1 });
  L.breakable(96, 13, 1, 3).secret(97, 12, 4, 4, { cover: false }).intel(99, G);
  L.prop("wreck", 106, G).enemy("rifle", 110, G).enemy("rifle", 114, G, { patrol: false }).prop("equipment", 118, G, { label: "tanker" });
  L.checkpoint(122, G);
  gap(L, 124, 130, G, { steps: [[126, 14, 2]] });
  L.ground(130, 210, G).prop("barrel", 136, G).prop("barrel", 138, G).enemy("heavy", 146, G, { patrol: false });
  L.wave(150, {
    id: "w1", lock: [138, 168],
    waves: [
      [{ type: "shotgun", x: 160, y: G }, { type: "rifle", x: 164, y: G, delay: 0.5 }, { type: "rifle", x: 142, y: G, drop: true, delay: 1 }],
      [{ type: "grenadier", x: 165, y: G }, { type: "shotgun", x: 141, y: G, delay: 0.5, facing: 1 }, { type: "heavy", x: 162, y: G, delay: 1.2 }],
    ],
    reward: [{ kind: "hp", x: 152, y: G - 1 }, { kind: "weapon:smg", x: 154, y: G - 1 }],
  });
  L.platform(176, 12, 5).pickup("scrap", 178, 12, { value: 10 }).prop("equipment", 186, G, { label: "tanker" }).enemy("rifle", 192, G).prop("wreck", 200, G).checkpoint(206, G);
  gap(L, 210, 216, G, { steps: [[212, 14, 3]] });
  // The convoy.
  L.ground(216, 300, G).dialogue(218, "l2-convoy");
  L.prop("sandbag", 224, G).prop("sandbag", 262, G);
  L.miniboss(232, "apc", { lock: [220, 250], bx: 246, by: G, id: "convoy" });
  L.spawnAt(233, [{ type: "rifle", x: 240, y: G, delay: 1 }, { type: "shotgun", x: 248, y: G, delay: 2 }]);
  L.prop("equipment", 268, G, { label: "tanker" }).prop("fuel", 276, G).enemy("grenadier", 284, G, { patrol: false }).enemy("rifle", 290, G);
  L.checkpoint(296, G);
  gap(L, 300, 305, G, { steps: [[302, 14, 2]] });
  L.ground(305, 420, G).prop("wreck", 312, G).enemy("heavy", 322, G, { patrol: false }).enemy("shotgun", 332, G).prop("ammo", 340, G).pickup("hp", 342, G);
  L.wave(350, {
    id: "w2", lock: [338, 368],
    waves: [[{ type: "rifle", x: 360, y: G }, { type: "rifle", x: 364, y: G, delay: 0.4 }, { type: "shotgun", x: 342, y: G, drop: true, delay: 1 }, { type: "grenadier", x: 366, y: G, delay: 1.5 }]],
    reward: [{ kind: "gren", x: 352, y: G - 1 }],
  });
  L.dialogue(372, "l2-clear", { when: (w) => w.triggers.find((t) => t.id === "w2")?.done });
  L.prop("crate", 376, G).exit(390, G);
  L.objective("main", { text: "Reach the end of the highway", target: "reach" });
  L.objective("tankers", { text: "Blow up all four tankers", target: "equipment", need: 4, optional: true, scrap: 50 });
  L.objective("intel", { text: "Find the intel under the overpass", target: "intel", need: 1, optional: true, scrap: 40 });
  L.objective("nodeath", { text: "Lose no lives", target: "nodeath", optional: true, scrap: 60 });
  return L.build();
}

/* --- 3. Jungle Ambush ----------------------------------------------------- */
export function jungleAmbush() {
  const H = 24;
  const F = 20; // valley floor
  const L = level({ id: 3, name: "Jungle Ambush", chapter: 1, theme: "jungle", w: 440, h: H, startX: 3, intro: "ch1-l3-intro", subtitle: "Make the trees yours", parTime: 480 });
  L.ground(0, 60, F).dialogue(4, "l3-open").prop("tree", 8, F).prop("tree", 30, F);
  // Canopy: platforms rising through the trees.
  L.platform(14, 16, 4).platform(22, 13, 4).platform(30, 10, 5).platform(40, 13, 4).platform(48, 16, 4);
  L.enemy("rifle", 32, 10, { patrol: false, facing: -1 }).enemy("blade", 44, F).pickup("scrap", 24, 13, { value: 10 }).intel(33, 10);
  L.enemy("shotgun", 54, F);
  gap(L, 60, 66, F, { steps: [[62, 17, 2]] });
  L.ground(66, 150, F).prop("tree", 70, F).enemy("blade", 82, F).enemy("blade", 96, F).prop("rock", 104, F).enemy("grenadier", 112, F, { patrol: false });
  L.platform(90, 15, 5).enemy("sniper", 92, 15, { patrol: false, facing: 1 }).platform(120, 17, 5).pickup("weapon:shotgun", 122, 17);
  L.wave(126, {
    id: "w1", lock: [114, 144],
    waves: [
      [{ type: "blade", x: 140, y: F }, { type: "blade", x: 116, y: F, delay: 0.6, facing: 1 }, { type: "rifle", x: 136, y: F, drop: true, delay: 1 }],
      [{ type: "shotgun", x: 142, y: F }, { type: "grenadier", x: 118, y: F, delay: 0.5, facing: 1 }, { type: "blade", x: 130, y: F, drop: true, delay: 1.4 }],
    ],
    reward: [{ kind: "hp", x: 128, y: F - 1 }],
  });
  L.checkpoint(148, F);
  // River with stepping stones.
  gap(L, 150, 162, F, { steps: [[152, 18, 2], [156, 16, 2], [159, 18, 2]] });
  L.ground(162, 260, F).prop("tree", 168, F).enemy("heavy", 180, F, { patrol: false });
  L.platform(176, 15, 4).platform(184, 12, 4).platform(192, 9, 6).secret(198, 6, 5, 3).pickup("hpBig", 200, 9).intel(202, 9);
  L.enemy("blade", 200, F).enemy("shotgun", 212, F).prop("fuel", 220, F).enemy("rifle", 228, F);
  // The gunship.
  L.dialogue(232, "l3-heli");
  L.miniboss(236, "heli", { lock: [226, 256], bx: 244, by: 8, id: "heli" });
  L.checkpoint(258, F);
  gap(L, 260, 266, F, { steps: [[262, 17, 2]] });
  L.ground(266, 360, F).prop("tree", 272, F).enemy("blade", 284, F).enemy("blade", 288, F).enemy("grenadier", 300, F, { patrol: false }).platform(296, 15, 5).enemy("sniper", 298, 15, { patrol: false, facing: -1 });
  L.wave(306, {
    id: "w2", lock: [296, 326],
    waves: [
      [{ type: "shotgun", x: 322, y: F }, { type: "rifle", x: 300, y: F, delay: 0.5, facing: 1 }, { type: "blade", x: 318, y: F, drop: true, delay: 0.9 }],
      [{ type: "heavy", x: 322, y: F }, { type: "blade", x: 298, y: F, delay: 0.5, facing: 1 }, { type: "grenadier", x: 324, y: F, delay: 1 }],
    ],
    reward: [{ kind: "gren", x: 308, y: F - 1 }, { kind: "hp", x: 311, y: F - 1 }],
  });
  L.checkpoint(330, F).prop("ammo", 334, F);
  const top = climb(L, 340, F, 3, { rise: 2, run: 5 });
  L.mesa(top.x, top.y, 440 - top.x).enemy("shotgun", 362, top.y).enemy("rifle", 372, top.y, { patrol: false }).prop("tree", 380, top.y);
  L.dialogue(376, "l3-clear", { when: (w) => w.kills >= 30 });
  L.exit(400, top.y);
  L.objective("main", { text: "Break the ambush", target: "reach" });
  L.objective("intel", { text: "Find both intel caches", target: "intel", need: 2, optional: true, scrap: 60 });
  L.objective("secrets", { text: "Find the canopy cache", target: "secrets", need: 1, optional: true, scrap: 30 });
  L.objective("nodeath", { text: "Lose no lives", target: "nodeath", optional: true, scrap: 60 });
  return L.build();
}

/* --- 4. Enemy Communications -------------------------------------------- */
export function enemyComms() {
  const L = level({ id: 4, name: "Enemy Communications", chapter: 1, theme: "jungle", w: 400, h: 20, startX: 3, intro: "ch1-l4-intro", subtitle: "Blind the station", parTime: 480 });
  L.ground(0, 70, G).dialogue(4, "l4-open").prop("fence", 12, G).prop("fence", 14, G).enemy("rifle", 20, G).prop("sandbag", 30, G).enemy("heavy", 36, G, { patrol: false });
  L.prop("antenna", 46, G).enemy("turret", 54, G, { patrol: false, facing: -1 }).prop("crate", 60, G).enemy("shotgun", 64, G);
  gap(L, 70, 75, G, { steps: [[72, 14, 2]] });
  // Station buildings: doors, ceiling turrets, rooftops with snipers.
  L.ground(75, 170, G).block(84, 10, 20, 1).platform(80, 13, 3).prop("door", 90, G).enemy("sniper", 96, 10, { patrol: false, facing: -1 }).enemy("turret", 100, 11, { patrol: false, facing: -1, ceiling: true });
  L.enemy("rifle", 94, G, { patrol: false }).enemy("shield", 100, G).prop("antenna", 110, G).prop("ammo", 114, G);
  L.wave(118, {
    id: "w1", lock: [106, 136],
    waves: [
      [{ type: "rifle", x: 130, y: G }, { type: "shield", x: 134, y: G, delay: 0.4 }, { type: "rifle", x: 110, y: G, drop: true, delay: 1 }],
      [{ type: "heavy", x: 132, y: G }, { type: "grenadier", x: 108, y: G, delay: 0.6, facing: 1 }, { type: "shotgun", x: 120, y: G, drop: true, delay: 1.2 }],
    ],
    reward: [{ kind: "hp", x: 120, y: G - 1 }, { kind: "weapon:sniper", x: 123, y: G - 1 }],
  });
  L.checkpoint(140, G).prop("generator", 150, G).breakable(146, 13, 1, 3).secret(147, 12, 6, 4, { cover: false }).pickup("scrap", 152, G, { value: 20 });
  L.prop("antenna", 160, G).enemy("turret", 164, G, { patrol: false, facing: -1 });
  gap(L, 170, 176, G, { steps: [[172, 14, 3]] });
  // The courtyard and its tank.
  L.ground(176, 280, G).prop("sandbag", 182, G).enemy("grenadier", 190, G, { patrol: false }).enemy("shield", 198, G);
  L.miniboss(206, "tank", { lock: [194, 226], bx: 220, by: G, id: "tank" });
  L.spawnAt(207, [{ type: "rifle", x: 224, y: G, delay: 1.5 }, { type: "rifle", x: 196, y: G, delay: 3, facing: 1 }]);
  L.checkpoint(230, G).prop("antenna", 238, G).enemy("heavy", 246, G, { patrol: false }).prop("crate", 254, G).intel(256, G);
  L.platform(262, 12, 5).enemy("sniper", 264, 12, { patrol: false, facing: -1 }).enemy("shotgun", 272, G);
  gap(L, 280, 285, G, { steps: [[282, 14, 2]] });
  L.ground(285, 400, G).enemy("rifle", 292, G).enemy("rifle", 296, G, { patrol: false }).enemy("turret", 304, G, { patrol: false, facing: -1 });
  L.wave(310, {
    id: "w2", lock: [298, 328],
    waves: [
      [{ type: "shield", x: 324, y: G }, { type: "rifle", x: 326, y: G, delay: 0.3 }, { type: "grenadier", x: 300, y: G, delay: 0.8, facing: 1 }, { type: "rifle", x: 314, y: G, drop: true, delay: 1.2 }],
      [{ type: "heavy", x: 324, y: G }, { type: "shotgun", x: 300, y: G, delay: 0.4, facing: 1 }, { type: "shotgun", x: 322, y: G, delay: 0.9 }, { type: "sniper", x: 312, y: G, drop: true, delay: 1.5 }],
    ],
    reward: [{ kind: "hpBig", x: 312, y: G - 1 }, { kind: "gren", x: 315, y: G - 1 }],
  });
  L.dialogue(332, "l4-clear", { when: (w) => w.triggers.find((t) => t.id === "w2")?.done });
  L.prop("ammo", 340, G).exit(372, G);
  L.objective("antennas", { text: "Destroy three antennas", target: "antenna", need: 3, scrap: 40 });
  L.objective("main", { text: "Reach the relay's far gate", target: "reach" });
  L.objective("gen", { text: "Destroy the backup generator", target: "generator", need: 1, optional: true, scrap: 40 });
  L.objective("intel", { text: "Recover the courtyard intel", target: "intel", need: 1, optional: true, scrap: 40 });
  return L.build();
}

/* --- 5. The First Commander ----------------------------------------------- */
export function firstCommander() {
  const L = level({ id: 5, name: "The First Commander", chapter: 1, theme: "jungle", w: 380, h: 20, startX: 3, intro: "ch1-l5-intro", outro: "ch1-outro", subtitle: "Ironhoof", parTime: 480 });
  L.ground(0, 60, G).dialogue(4, "l5-open").prop("wreck", 12, G).enemy("rifle", 18, G).enemy("shotgun", 26, G).prop("barrel", 34, G).prop("barrel", 36, G).enemy("grenadier", 42, G, { patrol: false }).enemy("shield", 52, G);
  gap(L, 60, 65, G, { steps: [[62, 14, 2]] });
  L.ground(65, 150, G).prop("sandbag", 70, G).enemy("heavy", 76, G, { patrol: false }).platform(84, 12, 5).enemy("sniper", 86, 12, { patrol: false, facing: -1 });
  L.prop("fuel", 94, G).prop("fuel", 97, G).enemy("rifle", 104, G).enemy("blade", 112, G);
  L.wave(118, {
    id: "w1", lock: [106, 136],
    waves: [
      [{ type: "shield", x: 130, y: G }, { type: "rifle", x: 134, y: G, delay: 0.4 }, { type: "blade", x: 108, y: G, delay: 0.8, facing: 1 }],
      [{ type: "heavy", x: 132, y: G }, { type: "grenadier", x: 110, y: G, delay: 0.6, facing: 1 }, { type: "shotgun", x: 120, y: G, drop: true, delay: 1.2 }, { type: "sniper", x: 134, y: G, delay: 1.6 }],
    ],
    reward: [{ kind: "hp", x: 120, y: G - 1 }, { kind: "weapon:shotgun", x: 123, y: G - 1 }],
  });
  L.checkpoint(140, G).prop("ammo", 144, G);
  const t1 = climb(L, 150, G, 2, { rise: 2, run: 6 });
  L.mesa(t1.x, t1.y, 40).enemy("turret", 166, t1.y, { patrol: false, facing: -1 }).enemy("rifle", 176, t1.y, { patrol: false }).enemy("shield", 188, t1.y).prop("crate", 196, t1.y).intel(198, t1.y);
  L.secret(184, t1.y - 6, 5, 3).platform(182, t1.y - 3, 4).pickup("hpBig", 186, t1.y - 3);
  gap(L, 202, 207, t1.y, { steps: [[204, t1.y - 2, 2]] });
  L.mesa(207, t1.y, 60).enemy("grenadier", 214, t1.y, { patrol: false }).enemy("heavy", 226, t1.y, { patrol: false }).prop("fuel", 236, t1.y).enemy("blade", 244, t1.y).enemy("blade", 248, t1.y).checkpoint(262, t1.y);
  const t2 = climb(L, 267, t1.y, 2, { rise: 2, run: 6 });
  const A = t2.y;
  L.mesa(t2.x, A, 380 - t2.x);
  L.wave(284, {
    id: "w2", lock: [278, 308],
    waves: [[{ type: "shield", x: 300, y: A }, { type: "shotgun", x: 304, y: A, delay: 0.4 }, { type: "rifle", x: 282, y: A, drop: true, delay: 0.8 }, { type: "heavy", x: 302, y: A, delay: 1.4 }]],
    reward: [{ kind: "hp", x: 286, y: A - 1 }, { kind: "gren", x: 289, y: A - 1 }, { kind: "ammo", x: 292, y: A - 1 }],
  });
  L.prop("sandbag", 314, A).prop("barrel", 322, A).prop("barrel", 324, A);
  L.boss(326, "commander", { lock: [312, 348], bx: 342, by: A, delay: 1 });
  L.dialogue(316, "l5-clear", { when: (w) => w.bossDead });
  L.pickup("hpBig", 352, A).prop("ammo", 355, A).exit(366, A);
  L.objective("main", { text: "Bring down Colonel Brandt", target: "reach" });
  L.objective("intel", { text: "Recover the ridge intel", target: "intel", need: 1, optional: true, scrap: 40 });
  L.objective("secrets", { text: "Find the medical cache", target: "secrets", need: 1, optional: true, scrap: 30 });
  L.objective("nodeath", { text: "Lose no lives", target: "nodeath", optional: true, scrap: 80 });
  return L.build();
}

CHAPTER_1.push(brokenHighway, jungleAmbush, enemyComms, firstCommander);
