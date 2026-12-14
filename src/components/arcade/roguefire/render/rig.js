/**
 * The humanoid rig. Heads and torsos are authored pixel art per faction;
 * legs and the aiming arm are drawn procedurally so every character
 * gets smooth run cycles, eight aim directions and crouch/slide/jump
 * poses from one set of strings. Everything faces right and is
 * mirrored on the way out.
 */

import { AIM } from "../core/constants.js";
import {
  INK,
  blit,
  blitRot,
  fromStrings,
  makeCanvas,
  outline,
  sprites,
} from "./sprites.js";

/* --- palettes ------------------------------------------------------------ */

const base = (o) => ({ S: "#e8c39e", V: "#1a1a24", ...o });

export const SKINS = {
  riko: base({
    A: "#e0522e",
    B: "#3a2430",
    D: "#8a2e1c",
    L: "#ff9a6a",
    P: "#3d3a4a",
    O: "#241f2b",
    H: "#2a1a1e",
    X: "#ffd23e",
    head: "bandana",
  }),
  nadia: base({
    A: "#2fb8a8",
    B: "#243848",
    D: "#1b6b62",
    L: "#8af0e0",
    P: "#2f2f3f",
    O: "#1c1c26",
    H: "#161020",
    X: "#ff7ad9",
    S: "#a86a44",
    head: "cap",
  }),
  deke: base({
    A: "#7ab648",
    B: "#2e3a24",
    D: "#3f6a28",
    L: "#b8f08a",
    P: "#3a3a2e",
    O: "#22221a",
    H: "#3a2a1a",
    X: "#ffb347",
    S: "#d2a074",
    head: "goggles",
    bulk: true,
  }),
  sable: base({
    A: "#8a5ae0",
    B: "#2a2438",
    D: "#4a2a8a",
    L: "#c8a8ff",
    P: "#2e2a3e",
    O: "#1c1826",
    H: "#efe6ff",
    X: "#7cf5ff",
    S: "#f0d0b8",
    head: "hood",
  }),
  rifle: base({
    A: "#5a6a8a",
    B: "#3a4660",
    D: "#2c3448",
    L: "#8a9ab8",
    P: "#3a4050",
    O: "#22262e",
    H: "#3a4660",
    X: "#ff3a3a",
    V: "#ff3a3a",
    head: "helmet",
  }),
  shotgun: base({
    A: "#8a6a4a",
    B: "#5a4632",
    D: "#4a3624",
    L: "#b09070",
    P: "#4a4036",
    O: "#2a241e",
    H: "#5a4632",
    X: "#ffa030",
    V: "#ffa030",
    head: "helmet",
  }),
  heavy: base({
    A: "#4a4a5a",
    B: "#2e2e3a",
    D: "#222230",
    L: "#7a7a8e",
    P: "#3a3a48",
    O: "#22222c",
    H: "#2e2e3a",
    X: "#ff5a3a",
    V: "#ff5a3a",
    head: "helmet",
    bulk: true,
  }),
  sniper: base({
    A: "#3e5a3e",
    B: "#2a3e2a",
    D: "#1e2e1e",
    L: "#6a8a5a",
    P: "#2e3a2e",
    O: "#1e261e",
    H: "#2a3e2a",
    X: "#c8f0ff",
    V: "#c8f0ff",
    head: "hood",
  }),
  grenadier: base({
    A: "#6a6a3a",
    B: "#4a4a28",
    D: "#3a3a1e",
    L: "#9a9a5a",
    P: "#44442a",
    O: "#28281a",
    H: "#4a4a28",
    X: "#9dbf6b",
    V: "#ffd23e",
    head: "helmet",
    pack: true,
  }),
  shield: base({
    A: "#3a5aa0",
    B: "#28407a",
    D: "#1e3060",
    L: "#6a8ad0",
    P: "#2e3a5a",
    O: "#1e2440",
    H: "#28407a",
    X: "#7cf5ff",
    V: "#7cf5ff",
    head: "helmet",
  }),
  blade: base({
    A: "#2a2a30",
    B: "#1a1a20",
    D: "#111116",
    L: "#5a5a66",
    P: "#26262c",
    O: "#141418",
    H: "#1a1a20",
    X: "#ff3a5a",
    V: "#ff3a5a",
    head: "helmet",
    S: "#c8a080",
  }),
  flame: base({
    A: "#c8a020",
    B: "#4a3a10",
    D: "#8a6a10",
    L: "#ffe070",
    P: "#3a3a3a",
    O: "#222222",
    H: "#4a3a10",
    X: "#ff6b35",
    V: "#ff6b35",
    head: "helmet",
    pack: true,
  }),
  phantom: base({
    A: "#3a2a5a",
    B: "#241a3a",
    D: "#1a1230",
    L: "#7a5aa8",
    P: "#2a1e44",
    O: "#181228",
    H: "#241a3a",
    X: "#c58bff",
    V: "#c58bff",
    head: "hood",
    S: "#b0a0c8",
  }),
  teleporter: base({
    A: "#e8e8f0",
    B: "#a0a8c0",
    D: "#7a80a0",
    L: "#ffffff",
    P: "#8a90a8",
    O: "#5a6078",
    H: "#a0a8c0",
    X: "#7cf5ff",
    V: "#7cf5ff",
    head: "helmet",
  }),
  alpha: base({
    A: "#e0522e",
    B: "#3a2430",
    D: "#8a2e1c",
    L: "#ff9a6a",
    P: "#3d3a4a",
    O: "#241f2b",
    H: "#2a1a1e",
    X: "#ffd23e",
    head: "bandana",
  }),
  bravo: base({
    A: "#3a7aff",
    B: "#1e2a48",
    D: "#1e46a8",
    L: "#8ab8ff",
    P: "#2e3a5a",
    O: "#1c2236",
    H: "#1e2a48",
    X: "#7cf5ff",
    head: "cap",
  }),
  // Story faces.
  tobi: base({
    A: "#2a5a7a",
    B: "#1a2a3a",
    D: "#1a3a4a",
    L: "#6aa8c8",
    P: "#2e3a4a",
    O: "#1c2230",
    H: "#3a2a1a",
    X: "#7cf5ff",
    head: "goggles",
  }),
  mara: base({
    A: "#4a2a6a",
    B: "#2a1a3a",
    D: "#2a1a4a",
    L: "#9a6ad0",
    P: "#2e2a3e",
    O: "#1c1826",
    H: "#e8e0d0",
    X: "#c58bff",
    head: "cap",
    S: "#e0c0a8",
  }),
  teodor: base({
    A: "#4a4a3a",
    B: "#2a2a1e",
    D: "#2e2e22",
    L: "#8a8a6a",
    P: "#3a3a2e",
    O: "#22221a",
    H: "#c8c8c8",
    X: "#9dbf6b",
    head: "cap",
    S: "#c8a888",
  }),
  weir: base({
    A: "#e8e8f0",
    B: "#c8c8d0",
    D: "#a0a0b0",
    L: "#ffffff",
    P: "#5a5a6a",
    O: "#3a3a44",
    H: "#d8d8d8",
    X: "#a8e8ff",
    head: "goggles",
    S: "#e0c8b0",
  }),
  brandt: base({
    A: "#7a2a2a",
    B: "#4a1a1a",
    D: "#4a1414",
    L: "#b05a5a",
    P: "#3a3a44",
    O: "#22222c",
    H: "#3a3a44",
    X: "#ff5a3a",
    V: "#ff5a3a",
    head: "helmet",
    S: "#d0a888",
  }),
  dresk: base({
    A: "#3a3a44",
    B: "#1a1a22",
    D: "#22222c",
    L: "#6a6a7a",
    P: "#2a2a34",
    O: "#1a1a22",
    H: "#8a8a8a",
    X: "#ff2f7a",
    head: "cap",
    S: "#c8a888",
  }),
  machine: base({
    A: "#2a2a3a",
    B: "#1a1a2a",
    D: "#1a1a2e",
    L: "#5a5a8a",
    P: "#22222e",
    O: "#141420",
    H: "#3a3a5a",
    X: "#ff5ad9",
    V: "#ff5ad9",
    head: "helmet",
    S: "#5a5a7a",
  }),
};
export const PLAYER_SKINS = ["riko", "nadia", "deke", "sable"];

/* --- authored parts (facing right) --------------------------------------- */

const HEADS = {
  bandana: [
    "....HHHH....",
    "...XXXXXX...",
    "...HHHHHHX..",
    "...SSSVS.X..",
    "...SSSSS....",
    "....SSS.....",
  ],
  helmet: [
    "....HHHH....",
    "...HHHHHH...",
    "...HHHHHH...",
    "...HVVVVH...",
    "...SSSSS....",
    "....SSS.....",
  ],
  cap: [
    "...HHHHH....",
    "...HHHHHHH..",
    "...HHHHHH...",
    "...SSSVS....",
    "...SSSSS....",
    "....SSS.....",
  ],
  hood: [
    "....AAAA....",
    "...AAAAAA...",
    "...AASSAA...",
    "...ASSVSA...",
    "...ASSSSA...",
    "....SSS.....",
  ],
  goggles: [
    "....HHHH....",
    "...HHHHHH...",
    "...XXXXXX...",
    "...SSSVS....",
    "...SSSSS....",
    "....SSS.....",
  ],
};

const TORSO = [
  "...AAAAAA...",
  "..AABBBBAA..",
  "..AABBBBAA..",
  "..AAABBAAA..",
  "..AAAAAAAA..",
  "..DAAAAAAD..",
  "..DDAAAADD..",
  "...PPPPPP...",
  "...PPPPPP...",
];
const TORSO_BULK = [
  ".AAAAAAAAAA.",
  "AAAABBBBAAAA",
  "AAAABBBBAAAA",
  "AAAAABBAAAAA",
  ".AAAAAAAAAA.",
  ".DAAAAAAAAD.",
  "..DDAAAADD..",
  "...PPPPPP...",
  "...PPPPPP...",
];
const PACK = ["DD..", "DDD.", "DDD.", "DD.."];

const GUNS = {
  short: ["XGGGGG", "WWGGG.", ".W...."],
  rifle: ["..XGGGGGGG", "WWWGGGG...", "..W......."],
  long: ["..XGGGGGGGGGG", "WWWGGGGG.....", "..W.........."],
  fat: [".XGGGGGGGG", "GGGGGGGGGG", "WWGGG.....", "..W......."],
};
export const GUN_CLASS = {
  rifle: "rifle",
  smg: "short",
  shotgun: "fat",
  sniper: "long",
  hmg: "fat",
  rocket: "fat",
  plasma: "rifle",
  cannon: "long",
  flame: "fat",
  umbra: "fat",
  arc: "rifle",
  ricochet: "short",
};

const AIM_ANGLE = [
  0,
  -Math.PI / 4,
  -Math.PI / 2,
  -Math.PI * 0.75,
  Math.PI,
  Math.PI * 0.75,
  Math.PI / 2,
  Math.PI / 4,
];

function torsoCanvas(skin) {
  const pal = SKINS[skin] ?? SKINS.rifle;
  return sprites.get(`torso:${skin}`, () => {
    const rows = [
      ...HEADS[pal.head ?? "helmet"],
      ...(pal.bulk ? TORSO_BULK : TORSO),
    ];
    return fromStrings(rows, pal);
  });
}

function packCanvas(skin) {
  const pal = SKINS[skin] ?? SKINS.rifle;
  return sprites.get(`pack:${skin}`, () =>
    fromStrings(PACK, { D: pal.B, ...pal }),
  );
}

function gunCanvas(cls, accent) {
  return sprites.get(`gun:${cls}:${accent}`, () =>
    fromStrings(GUNS[cls] ?? GUNS.rifle, {
      G: "#8a8a9a",
      W: "#3a3038",
      X: accent,
    }),
  );
}

/** Legs drawn as thick lines: hip → foot with a boot. Cached per pose/frame. */
function legsCanvas(skin, pose, frame) {
  const pal = SKINS[skin] ?? SKINS.rifle;
  return sprites.get(`legs:${skin}:${pose}:${frame}`, () => {
    const { c, g } = makeCanvas(16, 13);
    const ox = 2;
    const hips = [
      [ox + 4, 1],
      [ox + 7, 1],
    ];
    let feet;
    if (pose === "run") {
      const ph = (frame / 8) * Math.PI * 2;
      feet = hips.map(([hx, hy], k) => {
        const f = ph + k * Math.PI;
        const lift = Math.max(0, -Math.cos(f)) * 4;
        return [hx + Math.sin(f) * 4.5, hy + 10 - lift];
      });
    } else if (pose === "jump")
      feet = [
        [ox + 8, 8],
        [ox + 3, 10],
      ];
    else if (pose === "fall")
      feet = [
        [ox + 6, 11],
        [ox + 4, 11],
      ];
    else if (pose === "crouch")
      feet = [
        [ox + 9, 4],
        [ox + 1, 4],
      ];
    else if (pose === "slide")
      feet = [
        [ox + 12, 4],
        [ox + 9, 5],
      ];
    else if (pose === "dash")
      feet = [
        [ox + 10, 9],
        [ox + 0, 10],
      ];
    else
      feet = [
        [ox + 4, 11],
        [ox + 7, 11],
      ];
    const draw = (color, w, k) => {
      const [hx, hy] = hips[k];
      const [fx, fy] = feet[k];
      g.strokeStyle = color;
      g.lineWidth = w;
      g.lineCap = "butt";
      g.beginPath();
      g.moveTo(hx + 0.5, hy);
      g.lineTo(fx + 0.5, fy);
      g.stroke();
    };
    // Back leg first, then front, each with its own outline.
    for (const k of [1, 0]) {
      draw(INK, 4, k);
      draw(pal.P, 2, k);
      const [fx, fy] = feet[k];
      g.fillStyle = INK;
      g.fillRect(Math.round(fx) - 1, Math.round(fy) - 1, 5, 3);
      g.fillStyle = pal.O;
      g.fillRect(Math.round(fx), Math.round(fy), 3, 1);
      g.fillRect(Math.round(fx) - 1, Math.round(fy) + 1, 4, 1);
    }
    return c;
  });
}

/**
 * Draw a humanoid. (x, y) is the top-left of its collision box (12x26
 * standing, 12x16 crouched). Returns nothing; draws directly.
 */
export function drawHumanoid(g, x, y, o) {
  const skin = o.skin ?? "rifle";
  const pal = SKINS[skin] ?? SKINS.rifle;
  const facing = o.facing ?? 1;
  const anim = o.anim ?? "idle";
  const t = o.t ?? 0;
  const gunCls = o.gun ?? "rifle";
  const accent = o.gunColor ?? "#ffe38a";
  const crouched = anim === "crouch" || anim === "slide" || anim === "downed";
  const W = 32;
  const H = 30;
  const tmp = scratch(W, H);
  const tg = tmp.g;
  tg.clearRect(0, 0, W, H);
  const bx = 10; // body's left edge inside the scratch
  const by = 2;
  // Head + torso.
  const torso = torsoCanvas(skin);
  const pack = pal.pack ? packCanvas(skin) : null;
  let legsPose = "idle";
  let frame = 0;
  if (anim === "run") {
    legsPose = "run";
    frame = Math.floor((t * 11) % 8);
  } else if (anim === "jump") legsPose = "jump";
  else if (anim === "fall") legsPose = "fall";
  else if (anim === "dash") legsPose = "dash";
  else if (anim === "crouch" || anim === "downed") legsPose = "crouch";
  else if (anim === "slide") legsPose = "slide";
  const bob =
    anim === "run"
      ? Math.floor(t * 11) % 4 < 2
        ? 0
        : -1
      : anim === "idle"
        ? Math.sin(t * 2.5) > 0.6
          ? 1
          : 0
        : 0;
  const lean =
    anim === "dash" ? 3 : anim === "run" ? 1 : anim === "slide" ? 4 : 0;
  const torsoY = crouched ? by + 10 : by + bob;
  const legsY = crouched ? by + 14 : by + 13;
  const legs = legsCanvas(skin, legsPose, frame);
  const flashing = o.flash > 0;
  const cloak = o.cloak ?? 0;
  if (cloak > 0.02) tg.globalAlpha = Math.max(0.06, 1 - cloak);
  // Legs behind, then torso, pack behind torso.
  tg.drawImage(legs, bx - 3 + lean, legsY);
  if (pack) tg.drawImage(pack, bx - 3 + lean, torsoY + 7);
  tg.drawImage(torso, bx - 1 + lean, torsoY - 1);
  // The aiming arm and gun.
  if (anim !== "downed" && anim !== "dead") {
    // No aim yet (patrolling, alerted, spawned): carry the gun the way
    // the body faces, never the octant-0 default — that mirrors into a
    // backwards gun on anyone facing left.
    const aim = o.aim ?? (facing > 0 ? AIM.R : AIM.L);
    const local = facing > 0 ? aim : mirrorAim(aim);
    const ang = AIM_ANGLE[local] + (o.kick ? -0.25 * o.kick : 0);
    const sx = bx + 6 + lean;
    const sy = torsoY + 8;
    const len = 6;
    const ex = sx + Math.cos(ang) * len;
    const ey = sy + Math.sin(ang) * len;
    tg.strokeStyle = INK;
    tg.lineWidth = 4;
    tg.beginPath();
    tg.moveTo(sx, sy);
    tg.lineTo(ex, ey);
    tg.stroke();
    tg.strokeStyle = pal.A;
    tg.lineWidth = 2;
    tg.beginPath();
    tg.moveTo(sx, sy);
    tg.lineTo(ex, ey);
    tg.stroke();
    tg.fillStyle = pal.S;
    tg.fillRect(Math.round(ex) - 1, Math.round(ey) - 1, 2, 2);
    const gun = gunCanvas(gunCls, accent);
    const recoil = o.kick ? o.kick * 2 : 0;
    blitRot(
      tg,
      gun,
      ex - Math.cos(ang) * recoil,
      ey - Math.sin(ang) * recoil,
      ang,
      1,
      2,
      local > 2 && local < 6,
    );
  }
  if (o.shield && anim !== "dead") {
    const sh = sprites.get(`shield:${skin}`, () =>
      fromStrings(
        [
          "LLL",
          "LBL",
          "LBL",
          "LBL",
          "LBL",
          "LBL",
          "LBL",
          "LBL",
          "LBL",
          "LBL",
          "LLL",
        ],
        { L: pal.L, B: pal.B },
      ),
    );
    tg.drawImage(sh, bx + 12 + lean, torsoY + 4);
  }
  tg.globalAlpha = 1;
  // Compose: mirror for left-facing, flash to white when hit.
  // The scratch canvas is shared by every humanoid drawn this frame, so
  // nothing derived from it may be cached by identity: the hit-flash
  // silhouette is painted fresh and the mirror is a draw-time transform.
  let out = tmp.c;
  if (flashing) out = flashSilhouette(out, o.flashColor ?? "#ffffff");
  const dx = x - bx;
  const dy = y - by - (crouched ? 0 : 0);
  if (anim === "dead") {
    blitRot(
      g,
      out,
      x + 6,
      y + 22,
      facing > 0 ? Math.PI / 2 : -Math.PI / 2,
      W / 2,
      H - 4,
      false,
      facing < 0,
    );
    return;
  }
  if (facing > 0) g.drawImage(out, Math.round(dx), Math.round(dy));
  else {
    // Mirror around the body box centre.
    g.save();
    g.translate(Math.round(x + 12 - (W - bx)) + W, Math.round(dy));
    g.scale(-1, 1);
    g.drawImage(out, 0, 0);
    g.restore();
  }
}

let flashC = null;
/** A white (or coloured) copy of the scratch pose, repainted every call. */
function flashSilhouette(src, color) {
  if (!flashC) flashC = makeCanvas(src.width, src.height);
  const { c, g } = flashC;
  g.globalCompositeOperation = "source-over";
  g.clearRect(0, 0, c.width, c.height);
  g.drawImage(src, 0, 0);
  g.globalCompositeOperation = "source-in";
  g.fillStyle = color;
  g.fillRect(0, 0, c.width, c.height);
  g.globalCompositeOperation = "source-over";
  return c;
}

const mirrorAim = (a) => [4, 3, 2, 1, 0, 7, 6, 5][a];

let scratchC = null;
function scratch(w, h) {
  if (!scratchC) scratchC = makeCanvas(w, h);
  return scratchC;
}

/** Portrait for dialogue boxes: head + shoulders, big. */
export function portraitCanvas(skin) {
  return sprites.get(`portrait:${skin}`, () => {
    const pal = SKINS[skin] ?? SKINS.rifle;
    const rows = [...HEADS[pal.head ?? "helmet"], ...TORSO.slice(0, 4)];
    const src = fromStrings(rows, pal);
    const { c, g } = makeCanvas(src.width * 4, src.height * 4);
    g.imageSmoothingEnabled = false;
    g.drawImage(src, 0, 0, c.width, c.height);
    return c;
  });
}

export { outline, blit };
