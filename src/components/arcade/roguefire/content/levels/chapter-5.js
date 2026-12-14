/**
 * Chapter 5 — Enemy Territory. The Concord fortress: sirens that call
 * reinforcements, tanks and APCs, gunships, war-factory generators,
 * anti-air towers, the command bunker and General Dresk.
 */

import { level, gap, climb, trench } from "../level-dsl.js";

const G = 16;

/** A siren: destroy it before the trigger fires, or reinforcements drop in. */
function siren(L, x, y, triggerX, reinforcements) {
  L.prop("siren", x, y, { label: `siren${x}` });
  L.script(triggerX, (w) => {
    const alive = w.props.find((p) => p.type === "siren" && p.label === `siren${x}` && !p.dead);
    if (!alive) return;
    w.emit({ type: "event", title: "ALARM", sub: "reinforcements inbound" });
    for (const r of reinforcements) w.schedule(r.delay ?? 0.5, (ww) => ww.spawnEnemy(r.type, r.x * 16 + 8, Math.max(0, ww.cam.y - 24), { awake: true, alert: true, drop: true }));
  });
}

/* --- 21. Fortress Outskirts -------------------------------------------------- */
export function fortressOutskirts() {
  const L = level({ id: 21, name: "Fortress Outskirts", chapter: 5, theme: "fortress", w: 440, h: 20, startX: 3, intro: "ch5-intro", subtitle: "Shoot the sirens", parTime: 480 });
  L.ground(0, 60, G).dialogue(4, "l21-open").prop("sandbag", 10, G).enemy("rifle", 16, G).enemy("heavy", 26, G, { patrol: false });
  siren(L, 40, G, 46, [{ type: "rifle", x: 50 }, { type: "shotgun", x: 54, delay: 0.8 }, { type: "rifle", x: 44, delay: 1.2 }]);
  L.enemy("shield", 52, G);
  gap(L, 60, 65, G, { steps: [[62, 14, 2]] });
  L.ground(65, 160, G);
  trench(L, 70, 100, G, { every: 8, heavy: 86 });
  L.enemy("grenadier", 96, G, { patrol: false }).prop("cover", 106, G).enemy("flame", 114, G);
  siren(L, 122, G, 128, [{ type: "shield", x: 132 }, { type: "grenadier", x: 136, delay: 0.7 }, { type: "blade", x: 124, delay: 1 }, { type: "blade", x: 140, delay: 1.3 }]);
  L.platform(134, 12, 5).enemy("sniper", 136, 12, { patrol: false, facing: -1 }).enemy("turret", 146, G, { patrol: false, facing: -1 }).checkpoint(154, G);
  gap(L, 160, 166, G, { steps: [[162, 14, 3]] });
  L.ground(166, 260, G).prop("wreck", 174, G).enemy("shield", 184, G).enemy("shield", 190, G).prop("fuel", 198, G);
  L.miniboss(204, "tank", { lock: [192, 224], bx: 218, by: G, id: "tank" });
  L.spawnAt(205, [{ type: "rifle", x: 222, y: G, delay: 1.5 }, { type: "heavy", x: 194, y: G, delay: 3, facing: 1 }]);
  L.checkpoint(228, G).breakable(234, 13, 1, 3).secret(235, 12, 5, 4, { cover: false }).intel(238, G).pickup("hpBig", 240, G);
  L.enemy("flame", 248, G).enemy("robot", 254, G);
  gap(L, 260, 266, G, { steps: [[262, 14, 3]] });
  L.ground(266, 440, G);
  siren(L, 272, G, 280, [{ type: "heavy", x: 284 }, { type: "shotgun", x: 288, delay: 0.6 }, { type: "shotgun", x: 276, delay: 0.9 }, { type: "grenadier", x: 292, delay: 1.3 }]);
  L.enemy("heavy", 290, G, { patrol: false }).prop("cover", 298, G).enemy("turret", 306, 11, { patrol: false, facing: -1, ceiling: true }).block(302, 8, 10, 3);
  L.wave(312, {
    id: "w1", lock: [300, 330],
    waves: [
      [{ type: "shield", x: 324, y: G }, { type: "rifle", x: 326, y: G, delay: 0.3 }, { type: "blade", x: 302, y: G, delay: 0.7, facing: 1 }, { type: "grenadier", x: 314, y: G, drop: true, delay: 1.2 }],
      [{ type: "apc", x: 326, y: G, mini: true }, { type: "flame", x: 302, y: G, delay: 0.8, facing: 1 }],
    ],
    reward: [{ kind: "hpBig", x: 314, y: G - 1 }, { kind: "gren", x: 317, y: G - 1 }, { kind: "weapon:hmg", x: 320, y: G - 1 }],
  });
  L.dialogue(334, "l21-clear", { when: (w) => w.triggers.find((t) => t.id === "w1")?.done });
  L.prop("ammo", 340, G).exit(410, G);
  L.objective("main", { text: "Push through the outskirts", target: "reach" });
  L.objective("sirens", { text: "Silence all three sirens", target: "siren", need: 3, optional: true, scrap: 60 });
  L.objective("intel", { text: "Recover the patrol schedule", target: "intel", need: 1, optional: true, scrap: 40 });
  L.objective("nodeath", { text: "Lose no lives", target: "nodeath", optional: true, scrap: 60 });
  return L.build();
}

/* --- 22. War Factory ------------------------------------------------------------ */
export function warFactory() {
  const H = 22;
  const F = 18;
  const L = level({ id: 22, name: "War Factory", chapter: 5, theme: "fortress", w: 420, h: H, startX: 3, subtitle: "Every generator", parTime: 540 });
  L.ground(0, 60, F).dialogue(4, "l22-open").enemy("robot", 14, F).prop("generator", 24, F).enemy("turret", 32, 12, { patrol: false, facing: -1, ceiling: true }).block(28, 9, 10, 3).enemy("mech", 46, F);
  L.conveyor(60, 80, F, -1).crusher(66, F, 46, 2.2, 0).crusher(74, F, 46, 2.2, 1.1);
  L.ground(80, 170, F).enemy("heavy", 90, F, { patrol: false }).prop("generator", 100, F).enemy("shield", 110, F).enemy("flame", 120, F).enemy("drone", 104, 9).enemy("rocketDrone", 130, 8);
  L.wave(134, {
    id: "w1", lock: [122, 152],
    waves: [
      [{ type: "robot", x: 146, y: F }, { type: "mech", x: 148, y: F, delay: 0.6, mini: true }, { type: "drone", x: 126, y: 8, delay: 1 }],
      [{ type: "heavy", x: 146, y: F }, { type: "flame", x: 124, y: F, delay: 0.5, facing: 1 }, { type: "rocketDrone", x: 136, y: 7, delay: 1 }, { type: "shield", x: 148, y: F, delay: 1.4 }],
    ],
    reward: [{ kind: "hpBig", x: 136, y: F - 1 }, { kind: "weapon:rocket", x: 139, y: F - 1 }],
  });
  L.checkpoint(156, F).prop("ammo", 160, F);
  gap(L, 170, 176, F, { steps: [[172, F - 2, 3]] });
  L.ground(176, 270, F).prop("generator", 184, F).enemy("turret", 192, F, { patrol: false, facing: -1 }).breakable(200, F - 3, 1, 3).secret(201, F - 4, 6, 4, { cover: false }).intel(204, F);
  L.enemy("mech", 216, F).enemy("robot", 228, F).enemy("robot", 234, F).platform(240, F - 4, 5).enemy("sniper", 242, F - 4, { patrol: false, facing: -1 }).prop("generator", 252, F).checkpoint(262, F);
  L.conveyor(270, 296, F, 1).crusher(278, F, 46, 2, 0.4).crusher(288, F, 46, 2, 1.4);
  L.ground(296, 420, F).enemy("flame", 306, F).enemy("shield", 316, F).enemy("heavy", 326, F, { patrol: false });
  L.wave(332, {
    id: "w2", lock: [320, 350],
    waves: [[{ type: "mech", x: 344, y: F, mini: true }, { type: "mech", x: 322, y: F, delay: 1, facing: 1, mini: true }, { type: "drone", x: 334, y: 8, delay: 1.4 }]],
    reward: [{ kind: "hpBig", x: 334, y: F - 1 }, { kind: "gren", x: 337, y: F - 1 }],
  });
  L.dialogue(354, "l22-clear", { when: (w) => w.triggers.find((t) => t.id === "w2")?.done });
  L.exit(396, F);
  L.objective("gens", { text: "Destroy all four assembly generators", target: "generator", need: 4, scrap: 80 });
  L.objective("main", { text: "Shut down the war factory", target: "reach" });
  L.objective("intel", { text: "Recover the Ravager blueprints", target: "intel", need: 1, optional: true, scrap: 40 });
  L.objective("nodeath", { text: "Lose no lives", target: "nodeath", optional: true, scrap: 60 });
  return L.build();
}

/* --- 23. Air Defense ---------------------------------------------------------------- */
export function airDefense() {
  const H = 32;
  const F = 28;
  const L = level({ id: 23, name: "Air Defense", chapter: 5, theme: "fortress", w: 400, h: H, startX: 3, subtitle: "Don't look down", parTime: 540 });
  L.ground(0, 50, F).dialogue(4, "l23-open").enemy("rifle", 14, F).enemy("heavy", 26, F, { patrol: false }).prop("crate", 36, F).pickup("weapon:rocket", 37, F);
  // Tower one: platforms up to an AA battery.
  L.block(50, 8, 6, 20).platform(46, 24, 3).platform(42, 21, 3).platform(46, 18, 3).platform(42, 15, 3).platform(46, 12, 3).platform(42, 9, 3);
  L.enemy("drone", 38, 16).enemy("rocketDrone", 40, 10).prop("equipment", 53, 8, { label: "aa" }).enemy("turret", 58, 8, { patrol: false, facing: -1 });
  L.mesa(56, 8, 40).enemy("shield", 66, 8).enemy("grenadier", 76, 8, { patrol: false }).checkpoint(86, 8);
  gap(L, 96, 102, 8, { steps: [[98, 6, 3]] });
  L.mesa(102, 12, 50).enemy("heavy", 112, 12, { patrol: false }).prop("equipment", 124, 12, { label: "aa" }).enemy("turret", 132, 12, { patrol: false, facing: -1 }).enemy("sniper", 144, 12, { patrol: false, facing: -1 });
  L.wave(118, {
    id: "w1", lock: [104, 150],
    waves: [
      [{ type: "heli", x: 126, y: 2, mini: true }, { type: "drone", x: 110, y: 4, delay: 0.5 }, { type: "drone", x: 140, y: 4, delay: 0.8 }],
      [{ type: "rocketDrone", x: 110, y: 3 }, { type: "rocketDrone", x: 140, y: 3, delay: 0.5 }, { type: "shield", x: 148, y: 12, delay: 1 }, { type: "rifle", x: 106, y: 12, delay: 1.3, facing: 1 }],
    ],
    reward: [{ kind: "hpBig", x: 120, y: 11 }, { kind: "ammo", x: 123, y: 11 }],
  });
  L.checkpoint(148, 12);
  // Down to the yard, then tower two by elevator.
  L.clear(152, 12, 6, 16).ground(152, 240, F).prop("cover", 162, F).enemy("flame", 172, F).enemy("robot", 182, F).breakable(190, F - 3, 1, 3).secret(191, F - 4, 6, 4, { cover: false }).intel(194, F).pickup("hpBig", 196, F);
  L.enemy("mech", 208, F).enemy("heavy", 220, F, { patrol: false }).prop("spring", 230, F).prop("elevator", 236, F, { to: -(F - 10) * 16 });
  L.block(240, 10, 60, 1).clear(240, 10, 4, 1).mesa(244, 10, 60).prop("equipment", 252, 10, { label: "aa" }).enemy("turret", 260, 10, { patrol: false, facing: -1 }).enemy("shield", 272, 10).enemy("grenadier", 284, 10, { patrol: false }).checkpoint(296, 10);
  L.wave(288, {
    id: "w2", lock: [246, 304],
    waves: [[{ type: "heli", x: 270, y: 2, mini: true }, { type: "rocketDrone", x: 252, y: 3, delay: 0.6 }, { type: "rocketDrone", x: 296, y: 3, delay: 0.9 }, { type: "drone", x: 274, y: 3, delay: 1.2 }]],
    reward: [{ kind: "hpBig", x: 288, y: 9 }, { kind: "gren", x: 291, y: 9 }],
  });
  L.dialogue(300, "l23-clear", { when: (w) => w.triggers.find((t) => t.id === "w2")?.done });
  L.clear(304, 10, 6, 18).ground(304, 400, F).enemy("robot", 314, F).enemy("shield", 324, F).exit(370, F);
  L.objective("aa", { text: "Destroy the three AA batteries", target: "equipment", need: 3, scrap: 80 });
  L.objective("main", { text: "Clear the sky", target: "reach" });
  L.objective("intel", { text: "Recover the flight logs", target: "intel", need: 1, optional: true, scrap: 40 });
  L.objective("nodeath", { text: "Lose no lives", target: "nodeath", optional: true, scrap: 60 });
  return L.build();
}

/* --- 24. Command Center --------------------------------------------------------------- */
export function commandCenter() {
  const L = level({ id: 24, name: "Command Center", chapter: 5, theme: "fortress", w: 440, h: 20, startX: 3, subtitle: "Like soldiers", parTime: 540 });
  L.ground(0, 60, G).dialogue(4, "l24-open").prop("cover", 12, G).enemy("heavy", 20, G, { patrol: false }).enemy("shield", 30, G).prop("blastdoor", 40, G).enemy("turret", 48, 11, { patrol: false, facing: -1, ceiling: true }).block(44, 8, 10, 3);
  // Outside: the air-strike yard.
  L.region(60, 40, {
    enter: (w) => {
      w.airstrike = true;
      w.emit({ type: "event", title: "AIR STRIKE", sub: "keep moving" });
      const loop = (ww) => {
        if (!ww.airstrike) return;
        const x = ww.cam.x + ww.rng.next() * ww.cam.w;
        ww.emit({ type: "telegraph", x, y: ww.cam.y + 20, eid: 0, kind: "strike" });
        ww.schedule(0.7, (w3) => {
          if (!w3.airstrike) return;
          w3.explode(x, w3.groundY ?? w3.map.h * 16 - 64, 44, 30, { team: 1, big: false });
        });
        ww.schedule(1.4, loop);
      };
      loop(w);
    },
    exit: (w) => {
      w.airstrike = false;
    },
  });
  gap(L, 60, 65, G, { steps: [[62, 14, 2]] });
  L.ground(65, 160, G).prop("wreck", 72, G).enemy("flame", 80, G).enemy("robot", 90, G).prop("cover", 98, G).enemy("grenadier", 104, G, { patrol: false }).enemy("mech", 116, G).prop("blastdoor", 128, G).checkpoint(134, G);
  L.enemy("teleporter", 142, G).enemy("shield", 150, G);
  gap(L, 160, 166, G, { steps: [[162, 14, 3]] });
  // Inside the bunker.
  L.ground(166, 280, G).ceiling(166, 280, 6).enemy("turret", 172, 8, { patrol: false, facing: -1, ceiling: true }).enemy("heavy", 180, G, { patrol: false }).enemy("flame", 190, G).glass(198, 12, 1, 4).secret(199, 11, 6, 5, { cover: false }).intel(202, G).pickup("hpBig", 204, G);
  L.wave(212, {
    id: "w1", lock: [200, 230],
    waves: [
      [{ type: "shield", x: 224, y: G }, { type: "teleporter", x: 202, y: G, delay: 0.4, facing: 1 }, { type: "heavy", x: 226, y: G, delay: 0.8 }, { type: "blade", x: 214, y: G, drop: true, delay: 1.2 }],
      [{ type: "flame", x: 224, y: G }, { type: "flame", x: 202, y: G, delay: 0.4, facing: 1 }, { type: "grenadier", x: 226, y: G, delay: 0.9 }, { type: "robot", x: 212, y: G, drop: true, delay: 1.3 }],
      [{ type: "mech", x: 224, y: G, mini: true }, { type: "shield", x: 202, y: G, delay: 0.6, facing: 1 }, { type: "sniper", x: 226, y: G, delay: 1.2 }],
    ],
    reward: [{ kind: "hpBig", x: 214, y: G - 1 }, { kind: "gren", x: 217, y: G - 1 }, { kind: "weapon:cannon", x: 220, y: G - 1 }],
  });
  L.checkpoint(236, G).prop("terminal", 244, G, { label: "command" }).prop("blastdoor", 256, G).enemy("turret", 264, 8, { patrol: false, facing: -1, ceiling: true }).enemy("heavy", 272, G, { patrol: false });
  gap(L, 280, 286, G, { steps: [[282, 14, 3]] });
  L.ground(286, 440, G).prop("cover", 294, G).enemy("robot", 302, G).enemy("robot", 308, G);
  L.miniboss(316, "apc", { lock: [304, 336], bx: 330, by: G, id: "apc" });
  L.spawnAt(317, [{ type: "heli", x: 320, y: 4, delay: 2 }]);
  L.dialogue(340, "l24-clear", { when: (w) => w.triggers.find((t) => t.id === "apc")?.done });
  L.pickup("hpBig", 346, G).prop("ammo", 350, G).exit(412, G);
  L.objective("main", { text: "Take the command center", target: "reach" });
  L.objective("cmd", { text: "Pull the command logs", target: "terminal", need: 1, optional: true, scrap: 50 });
  L.objective("intel", { text: "Recover Dresk's orders", target: "intel", need: 1, optional: true, scrap: 40 });
  L.objective("nodeath", { text: "Lose no lives", target: "nodeath", optional: true, scrap: 60 });
  return L.build();
}

/* --- 25. The General ---------------------------------------------------------------- */
export function theGeneral() {
  const L = level({ id: 25, name: "The General", chapter: 5, theme: "fortress", w: 360, h: 20, startX: 3, intro: "ch5-l25-intro", outro: "ch5-outro", subtitle: "Bastion", parTime: 540 });
  L.ground(0, 60, G).enemy("shield", 14, G).enemy("shield", 20, G).enemy("heavy", 30, G, { patrol: false }).prop("cover", 38, G).enemy("flame", 46, G).prop("ammo", 54, G);
  gap(L, 60, 66, G, { steps: [[62, 14, 3]] });
  L.ground(66, 160, G).enemy("turret", 74, 11, { patrol: false, facing: -1, ceiling: true }).block(70, 8, 10, 3).enemy("mech", 86, G).enemy("robot", 98, G).enemy("grenadier", 108, G, { patrol: false });
  L.wave(114, {
    id: "w1", lock: [102, 132],
    waves: [
      [{ type: "shield", x: 126, y: G }, { type: "flame", x: 104, y: G, delay: 0.5, facing: 1 }, { type: "heavy", x: 128, y: G, delay: 0.9 }, { type: "blade", x: 116, y: G, drop: true, delay: 1.3 }],
      [{ type: "tank", x: 128, y: G, mini: true }, { type: "teleporter", x: 104, y: G, delay: 1, facing: 1 }],
    ],
    reward: [{ kind: "hpBig", x: 116, y: G - 1 }, { kind: "weapon:rocket", x: 119, y: G - 1 }, { kind: "armor", x: 122, y: G - 1 }],
  });
  L.checkpoint(136, G).prop("crate", 140, G).intel(142, G).prop("ammo", 146, G);
  gap(L, 160, 166, G, { steps: [[162, 14, 3]] });
  L.ground(166, 240, G).enemy("heavy", 176, G, { patrol: false }).enemy("shield", 186, G).enemy("flame", 196, G).platform(204, 12, 5).enemy("sniper", 206, 12, { patrol: false, facing: -1 }).enemy("robot", 216, G).checkpoint(226, G).pickup("hpBig", 229, G).prop("ammo", 232, G);
  // The inner keep.
  L.ground(240, 360, G).prop("cover", 250, G);
  L.boss(252, "general", { lock: [242, 278], bx: 268, by: G, delay: 1.2 });
  L.dialogue(244, "l25-clear", { when: (w) => w.bossDead });
  L.pickup("hpBig", 284, G).prop("ammo", 288, G).exit(320, G);
  L.objective("main", { text: "Defeat General Dresk", target: "reach" });
  L.objective("intel", { text: "Recover the keep's dispatches", target: "intel", need: 1, optional: true, scrap: 50 });
  L.objective("nodeath", { text: "Lose no lives", target: "nodeath", optional: true, scrap: 80 });
  return L.build();
}

export const CHAPTER_5 = [fortressOutskirts, warFactory, airDefense, commandCenter, theGeneral];
