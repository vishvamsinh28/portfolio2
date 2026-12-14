/**
 * Warzone maps: symmetric team arenas with three capture points, two
 * bases, routes above and below, cover, chokepoints, a contested
 * centre where elites drop, and each side's equipment to wreck.
 * `mirror` runs the builder for both sides: x(v) mirrors a point,
 * r(v, w) mirrors the left edge of a w-wide rectangle.
 */

import { level } from "./level-dsl.js";

function mirror(W, fn) {
  fn({ d: 1, x: (v) => v, r: (v) => v, team: "alpha", flag: "A" });
  fn({ d: -1, x: (v) => W - 1 - v, r: (v, w) => W - v - w, team: "bravo", flag: "C" });
}

/** Crossfire Yard — an industrial rail yard, three tiers. */
export function crossfireYard() {
  const W = 96;
  const G = 20;
  const L = level({ id: 9001, name: "Crossfire Yard", chapter: 0, theme: "industrial", w: W, h: 24, startX: 4, subtitle: "Three tiers" });
  L.ground(0, W, G);
  mirror(W, ({ x, r, team, flag }) => {
    L.block(r(0, 12), G - 4, 12, 4).platform(r(12, 3), G - 2, 3);
    L.prop("generator", x(5), G - 4, { label: team });
    L.prop("cover", x(16), G).prop("crate", x(20), G);
    L.platform(r(18, 5), G - 5, 5).platform(r(26, 5), G - 8, 5).prop("cover", x(28), G - 8);
    L.block(r(32, 6), G - 3, 6, 3).prop("flag", x(24), G, { label: flag });
    L.prop("supply", x(35), G - 3);
  });
  L.block(40, G - 6, 16, 1).clear(44, G - 6, 8, 1).platform(44, G - 6, 8);
  L.block(46, G - 2, 4, 2).prop("flag", 48, G - 6, { label: "B" });
  L.hazard(42, 54, G + 1, 2).clear(42, G, 12, 1).platform(42, G, 4).platform(50, G, 4);
  L.laser(48, G, 4, 1.2, 1.4);
  L.platform(36, G - 11, 6).platform(54, G - 11, 6).prop("ammo", 38, G - 11).prop("medbox", 57, G - 11);
  return L.build();
}

/** Skybridge — an orbital span in low gravity, long sightlines, void below. */
export function skybridge() {
  const W = 100;
  const G = 20;
  const L = level({ id: 9002, name: "Skybridge", chapter: 0, theme: "orbital", w: W, h: 24, startX: 4, subtitle: "Mind the void", gravity: 0.7 });
  L.hazard(0, W, G + 2, 2);
  mirror(W, ({ x, r, team, flag }) => {
    L.block(r(0, 14), G - 2, 14, 6).prop("generator", x(5), G - 2, { label: team }).prop("cover", x(11), G - 2);
    L.block(r(16, 8), G, 8, 4).platform(r(20, 4), G - 4, 4).block(r(26, 8), G - 1, 8, 5).prop("flag", x(30), G - 1, { label: flag }).prop("cover", x(28), G - 1);
    L.platform(r(36, 4), G - 5, 4).platform(r(42, 4), G - 8, 4).prop("supply", x(43), G - 8);
    L.platform(r(14, 4), G - 7, 4).prop("ammo", x(15), G - 7);
  });
  L.block(44, G + 1, 12, 3).platform(46, G - 3, 8).prop("flag", 50, G - 3, { label: "B" });
  L.platform(40, G - 12, 20).prop("medbox", 50, G - 12);
  return L.build();
}

/** Reactor Ring — a machine-world loop: upper walkway, lower reactor floor, teleport pads. */
export function reactorRing() {
  const W = 92;
  const G = 21;
  const L = level({ id: 9003, name: "Reactor Ring", chapter: 0, theme: "machine", w: W, h: 25, startX: 4, subtitle: "Two floors" });
  L.ground(0, W, G).ceiling(0, W, 2);
  L.block(0, 10, W, 1).clear(10, 10, 6, 1).clear(W - 16, 10, 6, 1).clear(43, 10, 6, 1);
  mirror(W, ({ x, r, team, flag, d }) => {
    L.platform(r(2, 6), G - 3, 6).prop("generator", x(5), 10, { label: team });
    L.prop("pad", x(7), G, { label: d > 0 ? "L" : "R" }).prop("pad", x(20), 10, { label: d > 0 ? "L" : "R" });
    L.prop("cover", x(14), G).prop("flag", x(24), G, { label: flag }).prop("cover", x(26), 10);
    L.platform(r(30, 5), G - 4, 5).prop("ammo", x(32), G - 4).prop("supply", x(30), 10);
    L.laser(x(36), G, 4, 1.1, 1.3, d > 0 ? 0 : 0.6);
  });
  L.block(42, G - 2, 8, 2).prop("flag", 46, G - 2, { label: "B" }).prop("medbox", 46, 10);
  L.hazard(40, 42, G, 1).hazard(50, 52, G, 1);
  return L.build();
}

export const WARZONE_MAPS = [
  { id: "yard", name: "Crossfire Yard", build: crossfireYard, blurb: "Three tiers of rail yard. Hold the deck." },
  { id: "sky", name: "Skybridge", build: skybridge, blurb: "Low gravity over the void. Long shots, long falls." },
  { id: "ring", name: "Reactor Ring", build: reactorRing, blurb: "Two floors and teleport pads. Nobody holds a flank." },
];
export const mapById = (id) => WARZONE_MAPS.find((m) => m.id === id) ?? WARZONE_MAPS[0];
