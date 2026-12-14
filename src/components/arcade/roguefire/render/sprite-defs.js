/**
 * Everything that isn't a humanoid: drones, robots, turrets, mechs,
 * vehicles, gunships, the giant walker, the bosses, props and pickups.
 * Small things are authored pixel strings; big things are rect lists
 * with the shared outline pass so they sit in the same world.
 */

import { fromRects, fromStrings, sprites } from "./sprites.js";

const M = { G: "#8a8a9a", D: "#4a4a5a", K: "#2c2c38", L: "#c8c8d8", R: "#ff3a3a", O: "#ffa030", C: "#7cf5ff", Y: "#ffd23e", P: "#ff5ad9", V: "#c58bff", W: "#f4f4ff", B: "#3a5aa0", E: "#5a6a8a", N: "#2e3a4a" };

/* --- small machines ------------------------------------------------------- */

const DRONE = ["..KKKKKKKK..", ".KGGGGGGGGK.", "KGGLRRLGGGGK", ".KGGGGGGGGK.", "..KKDDDDKK..", "....K..K...."];
const ROCKET_DRONE = [".KKKKKKKKKKKKKK.", "KGGGGGGGGGGGGGGK", "KGGLRRLGGGDDDGGK", "KGGGGGGGGGOOOGGK", ".KKDDDDDDDDDDKK.", "...KK......KK..."];
const ROBOT = [
  "....KKKKKK....", "...KGGGGGGK...", "...KGRRRRGK...", "...KGGGGGGK...", "..KKKDDDDKKK..", ".KGGGGGGGGGGK.", ".KGDDGGGGDDGK.", ".KGDDGCCGDDGK.", ".KGGGGCCGGGGK.", ".KGGGGGGGGGGK.",
  "..KGGGGGGGGK..", "..KKKKKKKKKK..", "...KDDKKDDK...", "...KDDK.KDDK..", "...KDDK.KDDK..", "...KDDK.KDDK..", "...KDDK.KDDK..", "...KDDK.KDDK..", "..KKKKK.KKKKK.", "..KDDDK.KDDDK.",
];
const TURRET = ["......KKKKKK......", ".....KGGGGGGK.....", "....KGGRRGGGGK....", "...KGGGGGGGGGGK...", "..KKKKKKKKKKKKKK..", ".KDDDDDDDDDDDDDDK.", "KDDDDDDDDDDDDDDDDK", "KKKKKKKKKKKKKKKKKK"];
const TURRET_BARREL = ["KKKKKKKKKK", "GGGGGGGGGL", "KKKKKKKKKK"];

function machine(key, rows, extra = {}) {
  return sprites.get(`m:${key}`, () => fromStrings(rows, { ...M, ...extra }));
}

export const drone = () => machine("drone", DRONE);
export const rocketDrone = () => machine("rocketDrone", ROCKET_DRONE);
export const robot = () => machine("robot", ROBOT);
export const turretBase = () => machine("turret", TURRET);
export const turretBarrel = () => machine("turretBarrel", TURRET_BARREL);

/* --- big machines as rect lists (x, y, w, h, color) ---------------------- */

export function mech() {
  return sprites.get("m:mech", () =>
    fromRects(34, 40, [
      [4, 0, 26, 14, M.D], [8, 2, 18, 10, M.G], [12, 4, 10, 4, M.K], [13, 5, 8, 2, M.R],
      [0, 6, 6, 10, M.G], [28, 6, 6, 10, M.G], [0, 16, 5, 3, M.K], [29, 16, 5, 3, M.K],
      [6, 14, 22, 10, M.G], [10, 16, 14, 6, M.D], [14, 18, 6, 2, M.O],
      [4, 24, 8, 12, M.D], [22, 24, 8, 12, M.D], [2, 34, 12, 6, M.K], [20, 34, 12, 6, M.K],
      [30, 8, 4, 4, M.K], [26, 26, 8, 3, M.G],
    ]),
  );
}

export function tank() {
  return sprites.get("m:tank", () =>
    fromRects(64, 30, [
      [6, 0, 30, 10, M.D], [10, 2, 22, 6, M.G], [24, 0, 4, 4, M.R],
      [34, 3, 30, 4, M.K], [56, 2, 8, 6, M.D],
      [0, 10, 64, 12, M.G], [2, 12, 60, 8, M.D], [4, 14, 56, 4, M.G],
      [0, 20, 64, 10, M.K], [2, 22, 60, 6, M.D],
      [4, 24, 8, 4, M.G], [16, 24, 8, 4, M.G], [28, 24, 8, 4, M.G], [40, 24, 8, 4, M.G], [52, 24, 8, 4, M.G],
      [44, 12, 12, 3, M.O],
    ]),
  );
}

export function apc() {
  return sprites.get("m:apc", () =>
    fromRects(50, 26, [
      [6, 0, 38, 8, M.E], [10, 2, 30, 4, M.N], [36, 1, 6, 4, M.R],
      [0, 8, 50, 12, M.E], [2, 10, 46, 8, M.N], [6, 12, 10, 4, M.C], [34, 12, 10, 4, M.C],
      [0, 20, 50, 6, M.K], [4, 20, 8, 6, M.D], [21, 20, 8, 6, M.D], [38, 20, 8, 6, M.D],
    ]),
  );
}

export function heli(rotorPhase = 0) {
  const ph = Math.floor(rotorPhase) % 3;
  return sprites.get(`m:heli:${ph}`, () =>
    fromRects(72, 28, [
      [30, 0, 4, 4, M.K], [ph === 0 ? 4 : ph === 1 ? 14 : 24, 1, ph === 0 ? 56 : ph === 1 ? 36 : 16, 2, M.L],
      [12, 6, 44, 14, M.E], [16, 8, 36, 10, M.N], [40, 9, 12, 5, M.C], [14, 20, 40, 4, M.K],
      [0, 8, 14, 6, M.E], [0, 4, 4, 14, M.D], [56, 12, 16, 4, M.E], [54, 14, 8, 8, M.D],
      [18, 24, 10, 3, M.K], [40, 24, 10, 3, M.K], [24, 18, 20, 4, M.D], [28, 16, 10, 2, M.O],
    ]),
  );
}

export function colossus() {
  return sprites.get("m:colossus", () =>
    fromRects(56, 72, [
      [16, 0, 24, 12, M.D], [20, 2, 16, 8, M.G], [24, 4, 8, 4, M.R],
      [0, 10, 14, 14, M.G], [42, 10, 14, 14, M.G], [2, 12, 10, 10, M.K], [44, 12, 10, 10, M.K], [4, 14, 6, 6, M.O], [46, 14, 6, 6, M.O],
      [10, 12, 36, 30, M.G], [14, 16, 28, 22, M.D], [20, 30, 16, 16, M.K], [22, 32, 12, 12, M.C], [24, 34, 8, 8, M.W],
      [8, 42, 16, 30, M.D], [32, 42, 16, 30, M.D], [4, 66, 22, 6, M.K], [30, 66, 22, 6, M.K], [10, 46, 12, 4, M.G], [34, 46, 12, 4, M.G],
      [0, 24, 8, 12, M.K], [48, 24, 8, 12, M.K],
    ]),
  );
}

export function warden() {
  return sprites.get("m:warden", () =>
    fromRects(72, 56, [
      [4, 8, 64, 48, M.D], [0, 40, 72, 16, M.K], [8, 12, 56, 40, M.N],
      [26, 8, 20, 22, M.G], [28, 12, 16, 16, M.K], [30, 14, 12, 12, M.C], [33, 17, 6, 6, M.W],
      [2, 20, 20, 16, M.G], [50, 20, 20, 16, M.G], [4, 24, 16, 8, M.K], [52, 24, 16, 8, M.K], [0, 26, 8, 4, M.L], [64, 26, 8, 4, M.L],
      [10, 44, 52, 8, M.D], [14, 46, 44, 4, M.E], [20, 4, 32, 6, M.K], [24, 0, 24, 6, M.D], [30, 2, 12, 2, M.R],
    ]),
  );
}

export function halftrack() {
  return sprites.get("m:halftrack", () =>
    fromRects(84, 42, [
      [30, 0, 24, 6, M.D], [34, 2, 16, 3, M.K], [50, 1, 20, 4, M.G],
      [26, 6, 32, 10, M.E], [30, 8, 24, 6, M.N],
      [0, 14, 84, 16, M.E], [2, 16, 80, 12, M.N], [4, 18, 18, 8, M.K], [6, 20, 14, 4, M.O], [60, 18, 20, 8, M.C],
      [0, 30, 40, 12, M.K], [2, 32, 36, 8, M.D], [6, 34, 8, 4, M.G], [18, 34, 8, 4, M.G], [30, 34, 6, 4, M.G],
      [46, 30, 14, 12, M.K], [48, 32, 10, 8, M.D], [66, 30, 14, 12, M.K], [68, 32, 10, 8, M.D],
      [40, 22, 4, 8, M.Y],
    ]),
  );
}

/* --- props --------------------------------------------------------------- */

const PROP_ART = {
  barrel: ["..KKKKKKKK..", ".KRRRRRRRRK.", ".KRRRRRRRRK.", ".KKKKKKKKKK.", ".KRRRRRRRRK.", ".KRRRRRRRRK.", ".KRRRYYRRRK.", ".KRRRYYRRRK.", ".KRRRRRRRRK.", ".KKKKKKKKKK.", ".KRRRRRRRRK.", ".KRRRRRRRRK.", "..KKKKKKKK.."],
  fuel: ["....KKKKKKKKKK....", "...KOOOOOOOOOOK...", "..KOOOOOOOOOOOOK..", "..KOOKKKKKKKKOOK..", "..KOOOOOOOOOOOOK..", "..KOOOOOOOOOOOOK..", "..KOOOWWWWWWOOOK..", "..KOOOWKKKKWOOOK..", "..KOOOWWWWWWOOOK..", "..KOOOOOOOOOOOOK..", "..KOOOOOOOOOOOOK..", "..KOOKKKKKKKKOOK..", "..KOOOOOOOOOOOOK..", "...KOOOOOOOOOOK...", "....KKKKKKKKKK....", "..KK..........KK..", "..KK..........KK.."],
  crate: ["KKKKKKKKKKKKKKKK", "KBBBBBBBBBBBBBBK", "KBKBBBBBBBBBBKBK", "KBBKBBBBBBBBKBBK", "KBBBKBBBBBBKBBBK", "KBBBBKKKKKKBBBBK", "KBBBKBBBBBBKBBBK", "KBBKBBBBBBBBKBBK", "KBKBBBBBBBBBBKBK", "KBBBBBBBBBBBBBBK", "KKKKKKKKKKKKKKKK"],
  ammo: ["KKKKKKKKKKKKKKKK", "KDDDDDDDDDDDDDDK", "KDDYYYYYYYYYYDDK", "KDDYKKKKKKKKYDDK", "KDDYYYYYYYYYYDDK", "KDDDDDDDDDDDDDDK", "KDDDDDDDDDDDDDDK", "KKKKKKKKKKKKKKKK"],
  medbox: ["KKKKKKKKKKKKKKKK", "KWWWWWWWWWWWWWWK", "KWWWWWWRRWWWWWWK", "KWWWWWRRRRWWWWWK", "KWWWWWWRRWWWWWWK", "KWWWWWWWWWWWWWWK", "KWWWWWWWWWWWWWWK", "KKKKKKKKKKKKKKKK"],
  sandbag: ["..SSSSSSSSSSSSSSSSSS..", ".SSSSSSSSSSSSSSSSSSSS.", "SSSSSSSSSSSSSSSSSSSSSS", ".SSSKSSSSSSKSSSSSSKSS.", "SSSSSSSSSSSSSSSSSSSSSS", ".SSSSSSSSSSSSSSSSSSSS."],
  fence: ["K..K..K..K..K..K", "KKKKKKKKKKKKKKKK", "K..K..K..K..K..K", "K..K..K..K..K..K", "KKKKKKKKKKKKKKKK", "K..K..K..K..K..K", "K..K..K..K..K..K", "K..K..K..K..K..K"],
  generator: ["..KKKKKKKKKKKKKKKK..", ".KDDDDDDDDDDDDDDDDK.", "KDDGGGGGGGGGGGGGGDDK", "KDDGCCCCCCCCCCCCGDDK", "KDDGCCKKKKKKKKCCGDDK", "KDDGGGGGGGGGGGGGGDDK", "KDDDDDDDDDDDDDDDDDDK", "KDDYYDDDDDDDDDDYYDDK", "KDDYYDDDDDDDDDDYYDDK", "KDDDDDDDDDDDDDDDDDDK", "KDDDDDKKKKKKKKDDDDDK", "KKKKKKKKKKKKKKKKKKKK"],
  switch: ["..KKKKKKKK..", ".KDDDDDDDDK.", ".KDRRRRRRDK.", ".KDRRRRRRDK.", ".KDDDDDDDDK.", ".KDDDKKDDDK.", ".KDDDKKDDDK.", ".KKKKKKKKKK."],
  checkpoint: ["KKKK..........", "KYYYK.........", "KYYYYK........", "KYYYYYK.......", "KYYYYK........", "KYYYK.........", "KKKK..........", ".KK...........", ".KK...........", ".KK...........", ".KK...........", ".KK...........", ".KK...........", "KKKK.........."],
  spring: ["KKKKKKKKKKKKKKKK", "KLLLLLLLLLLLLLLK", "KKKKKKKKKKKKKKKK", "..K.K.K.K.K.K...", ".K.K.K.K.K.K.K..", "KKKKKKKKKKKKKKKK"],
  intel: ["..KKKKKKKK..", ".KCCCCCCCCK.", "KCCWWWWWWCCK", "KCCWKKKKWCCK", "KCCWWWWWWCCK", "KCCCCCCCCCCK", ".KCCCCCCCCK.", "..KKKKKKKK.."],
  flag: ["KK..............", "KYYYYYYYYYYYYY..", "KYYYYYYYYYYYYYY.", "KYYYYYYYYYYYYY..", "KK..............", "KK..............", "KK..............", "KK..............", "KK..............", "KK..............", "KK..............", "KK..............", "KK..............", "KK..............", "KK..............", "KK.............."],
  supply: ["..KKKKKKKKKKKKKK..", ".KYYYYYYYYYYYYYYK.", "KYYYYKKKKKKKKYYYYK", "KYYYYKDDDDDDKYYYYK", "KYYYYKDDDDDDKYYYYK", "KYYYYKKKKKKKKYYYYK", "KYYYYYYYYYYYYYYYYK", ".KKKKKKKKKKKKKKKK."],
  lamp: ["KKKKKK", "KWWWWK", "KYYYYK", "KKKKKK", "..KK..", "..KK..", "..KK..", "..KK..", "..KK..", "..KK..", "..KK..", "..KK..", "..KK..", "..KK..", "KKKKKK"],
};
const PROP_PAL = { K: "#2c2c38", R: "#c8342a", Y: "#ffd23e", O: "#e0a030", W: "#f4f4ff", B: "#9a6a3a", D: "#4a4a5a", G: "#8a8a9a", C: "#7cf5ff", S: "#a8946a", L: "#c8c8d8" };

export function propSprite(type, pal = {}) {
  const rows = PROP_ART[type];
  if (!rows) return null;
  return sprites.get(`prop:${type}:${pal.S ?? ""}`, () => fromStrings(rows, { ...PROP_PAL, ...pal }));
}

/** Rect-built props that vary by size. */
export function boxProp(type, w, h, colors) {
  return sprites.get(`box:${type}:${w}x${h}`, () => {
    const [a, b, c] = colors;
    const rects = [[0, 0, w, h, a], [2, 2, w - 4, h - 4, b]];
    if (type === "door") {
      for (let y = 4; y < h - 4; y += 8) rects.push([3, y, w - 6, 3, c]);
      rects.push([w - 5, h / 2 - 2, 2, 4, "#ffd23e"]);
    } else if (type === "cover") {
      rects.push([4, 4, w - 8, 3, c], [4, h - 7, w - 8, 3, c]);
    } else if (type === "radar") {
      rects.push([w / 2 - 2, 8, 4, h - 8, c], [2, 0, w - 4, 8, "#c8c8d8"], [w / 2 - 1, 0, 2, 4, "#ff3a3a"]);
    } else if (type === "antenna") {
      rects.length = 0;
      rects.push([w / 2 - 2, 0, 4, h, a], [0, 0, w, 3, c], [0, 8, w, 3, c], [2, 16, w - 4, 3, c], [w / 2 - 1, -0, 2, 2, "#ff3a3a"]);
    } else if (type === "wreck") {
      rects.push([4, 4, w - 8, h / 2 - 2, c], [6, h - 8, 8, 6, "#1c1c22"], [w - 14, h - 8, 8, 6, "#1c1c22"], [w / 2 - 6, 2, 12, 4, "#ff5a3a"]);
    } else if (type === "platform" || type === "elevator" || type === "bridge") {
      rects.length = 0;
      rects.push([0, 0, w, h, a], [1, 1, w - 2, 2, c]);
      for (let x = 2; x < w - 2; x += 6) rects.push([x, 4, 2, h - 5, b]);
    } else if (type === "crusher") {
      rects.push([2, h - 6, w - 4, 4, "#ff5a3a"], [w / 2 - 3, 0, 6, h - 8, c]);
    } else if (type === "terminal") {
      rects.push([3, 3, w - 6, 8, "#7cf5ff"], [4, 14, w - 8, 2, c], [4, 18, w - 8, 2, c]);
    } else if (type === "equipment" || type === "turretBase") {
      rects.push([4, 3, w - 8, 4, c], [3, h - 8, w - 6, 5, "#1c1c22"], [w - 8, 2, 4, 4, "#ff3a3a"]);
    } else if (type === "rock") {
      rects.length = 0;
      rects.push([2, 4, w - 4, h - 4, a], [6, 0, w - 12, 6, a], [4, 6, 8, 4, b], [w - 12, 8, 6, 3, b]);
    } else if (type === "tree") {
      rects.length = 0;
      rects.push([w / 2 - 2, 10, 4, h - 10, a], [-6, 0, w + 12, 14, b], [-2, -6, w + 4, 10, b], [0, 4, 6, 4, c]);
    }
    return fromRects(w, h, rects);
  });
}

/* --- pickups --------------------------------------------------------------- */

const PICKUP_ART = {
  hp: ["..KKKKKK..", ".KWWWWWWK.", "KWWWRRWWWK", "KWWRRRRWWK", "KWWWRRWWWK", ".KWWWWWWK.", "..KKKKKK.."],
  hpBig: ["..KKKKKK..", ".KRRRRRRK.", "KRRWWWWRRK", "KRRWWWWRRK", "KRRWWWWRRK", ".KRRRRRRK.", "..KKKKKK.."],
  armor: ["..KKKKKK..", ".KBBBBBBK.", "KBBLLLLBBK", "KBBLLLLBBK", ".KBBLLBBK.", "..KBBBBK..", "...KKKK..."],
  scrap: ["..KKKK..", ".KYYYYK.", "KYYWWYYK", "KYYWWYYK", ".KYYYYK.", "..KKKK.."],
  ammo: ["KKKKKKKKKK", "KDDYYYYDDK", "KDDYKKYDDK", "KDDYYYYDDK", "KDDDDDDDDK", "KKKKKKKKKK"],
  gren: ["...KKKK...", "..KLLLLK..", ".KGGGGGGK.", "KGGGGGGGGK", "KGGKKKGGGK", "KGGGGGGGGK", ".KGGGGGGK.", "..KKKKKK.."],
  weapon: [".KKKKKKKKKKKKK.", "KGGGGGGGGGGGGGK", "KGGXXXXXXXXXGGK", "KGGGGGGGGGGGGGK", "KKKGGGGKKKKKKKK", "..KGGGK........", "..KKKKK........"],
  intel: ["..KKKKKKKK..", ".KCCCCCCCCK.", "KCCWWWWWWCCK", "KCCWKKKKWCCK", "KCCWWWWWWCCK", "KCCCCCCCCCCK", ".KCCCCCCCCK.", "..KKKKKKKK.."],
  boon: ["...KKKK...", "..KVVVVK..", ".KVVWWVVK.", "KVVWWWWVVK", "KVVWWWWVVK", ".KVVWWVVK.", "..KVVVVK..", "...KKKK..."],
  key: ["KKKK......", "KYYK......", "KYYKKKKKKK", "KYYYYYYYYK", "KYYKKKYKYK", "KKKK..KKKK"],
};
const PICKUP_PAL = { K: "#2c2c38", W: "#f4f4ff", R: "#ff3a5a", B: "#3a5aa0", L: "#8ab8ff", Y: "#ffd23e", D: "#4a4a5a", G: "#8a8a9a", C: "#7cf5ff", V: "#c58bff", X: "#ffe38a" };

export function pickupSprite(kind, accent) {
  const rows = PICKUP_ART[kind] ?? PICKUP_ART.scrap;
  return sprites.get(`pk:${kind}:${accent ?? ""}`, () => fromStrings(rows, { ...PICKUP_PAL, X: accent ?? PICKUP_PAL.X }));
}

/* --- projectiles --------------------------------------------------------- */

export function bulletSprite(kind, color, size) {
  return sprites.get(`b:${kind}:${color}:${size}`, () => {
    if (kind === "rocket") return fromRects(10, 4, [[0, 0, 10, 4, "#8a8a9a"], [7, 0, 3, 4, color], [0, 1, 2, 2, "#ffd23e"]]);
    if (kind === "orb") return fromRects(size + 2, size + 2, [[0, 0, size + 2, size + 2, color], [2, 2, size - 2, size - 2, "#1a0a2a"]]);
    if (kind === "plasma") return fromRects(size + 4, size, [[0, 0, size + 4, size, color], [1, 1, size + 2, size - 2, "#ffffff"]]);
    if (kind === "flame") return fromRects(size, size, [[0, 0, size, size, color]], { outline: false });
    const len = kind === "beam" ? 12 : Math.max(4, size + 3);
    return fromRects(len, Math.max(2, size - 1), [[0, 0, len, Math.max(2, size - 1), color], [len - 3, 0, 3, Math.max(2, size - 1), "#ffffff"]], { outline: size >= 3 });
  });
}

export function grenadeSprite(color) {
  return sprites.get(`gren:${color}`, () => fromStrings(["..KK..", ".KLLK.", "KGGGGK", "KGGGGK", "KGGGGK", ".KKKK."], { K: "#2c2c38", L: "#c8c8d8", G: color }));
}
