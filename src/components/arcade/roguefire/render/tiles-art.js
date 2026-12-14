/**
 * Tiles, painted per theme. Solid tiles pick their look from which
 * neighbours are solid (grass tops, edges, interior rubble), one-way
 * platforms get a lip, hazards animate. Every variant renders once into
 * the cache and blits forever after.
 */

import { T, TILE, isSolidTile } from "../core/constants.js";
import { themeOf } from "../content/themes.js";
import { hashStr } from "../core/rng.js";
import { fromRects, makeCanvas, rgba, shade, sprites } from "./sprites.js";
import { img } from "./assets.js";

// Downloaded tilesets (RottingPixels, CC0): a 3x3 bordered block per
// theme, sliced by which sides of the tile are open. Other themes keep
// their generated tiles so the six worlds stay distinct.
const SLICE = {
  underground: { key: "tiles/cave", x: 0, y: 64, tint: null },
  machine: { key: "tiles/scifi", x: 0, y: 0, tint: ["#2f3a5a", 0.22] },
  orbital: { key: "tiles/scifi", x: 0, y: 0, tint: ["#4a5266", 0.5] },
};
const sheetFor = (theme) => {
  const sl = SLICE[theme.id];
  const im = sl ? img(sl.key) : null;
  return im ? { ...sl, im } : null;
};

const hashXY = (x, y) =>
  (Math.imul(x + 1, 374761393) + Math.imul(y + 1, 668265263)) >>> 0;

function solidTile(theme, mask, variant) {
  const sheet = sheetFor(theme);
  const key = `tile:${theme.id}:${mask}:${variant}:${sheet ? 1 : 0}`;
  return sprites.get(key, () => {
    const t = theme.tile;
    const { c, g } = makeCanvas(TILE, TILE);
    const up = !(mask & 1);
    const right = !(mask & 2);
    const down = !(mask & 4);
    const left = !(mask & 8);
    if (sheet) {
      const col = left ? 0 : right ? 2 : 1;
      const row = up ? 0 : down ? 2 : 1;
      g.drawImage(
        sheet.im,
        sheet.x + col * TILE,
        sheet.y + row * TILE,
        TILE,
        TILE,
        0,
        0,
        TILE,
        TILE,
      );
      if (sheet.tint) {
        g.globalCompositeOperation = "source-atop";
        g.fillStyle = rgba(sheet.tint[0], sheet.tint[1]);
        g.fillRect(0, 0, TILE, TILE);
        g.globalCompositeOperation = "source-over";
      }
      if (up) {
        // A hairline in the theme's top colour keeps walkable edges readable across worlds.
        g.fillStyle = rgba(t.top, 0.75);
        g.fillRect(0, 0, TILE, 1);
      }
      return c;
    }
    g.fillStyle = t.base;
    g.fillRect(0, 0, TILE, TILE);
    // Texture by style.
    const rnd = (n) => (hashXY(variant * 7 + n, mask + 3) % 1000) / 1000;
    if (theme.style === "earth" || theme.style === "rock") {
      for (let i = 0; i < 6; i += 1) {
        g.fillStyle = i % 2 ? t.dark : t.light;
        g.fillRect(
          Math.floor(rnd(i) * 14),
          Math.floor(rnd(i + 9) * 14),
          2 + (i % 3),
          1 + (i % 2),
        );
      }
      g.fillStyle = t.mortar;
      g.fillRect(Math.floor(rnd(20) * 12), Math.floor(rnd(21) * 12), 3, 1);
    } else if (theme.style === "metal" || theme.style === "hull") {
      g.fillStyle = t.dark;
      g.fillRect(0, 7, TILE, 1);
      g.fillRect(7 + (variant % 2) * 4, 0, 1, TILE);
      g.fillStyle = t.light;
      g.fillRect(1, 1, 1, 1);
      g.fillRect(9 + (variant % 2) * 4, 9, 1, 1);
      if (variant % 3 === 0) {
        g.fillStyle = t.mortar;
        g.fillRect(3, 10, 4, 3);
      }
    } else if (theme.style === "tech") {
      g.fillStyle = t.dark;
      g.fillRect(0, 0, TILE, 1);
      g.fillRect(0, 0, 1, TILE);
      g.fillStyle = t.light;
      g.fillRect(3, 3, 10, 1);
      g.fillRect(3, 3, 1, 10);
      if (variant % 4 === 0) {
        g.fillStyle = theme.accent;
        g.fillRect(11, 11, 2, 2);
      }
    } else if (theme.style === "concrete") {
      g.fillStyle = t.dark;
      g.fillRect(0, 8 + (variant % 2) * 3, TILE, 1);
      g.fillRect(4 + (variant % 3) * 3, 0, 1, 8);
      g.fillStyle = t.light;
      g.fillRect(2, 2, 3, 1);
      if (variant % 5 === 0) {
        g.fillStyle = t.mortar;
        g.fillRect(6, 4, 2, 6);
      }
    }
    // Edges.
    if (up) {
      g.fillStyle = t.top;
      g.fillRect(0, 0, TILE, theme.style === "earth" ? 3 : 2);
      if (theme.style === "earth") {
        g.fillStyle = t.light;
        for (let x = variant % 3; x < TILE; x += 4) g.fillRect(x, 3, 2, 1);
        g.fillStyle = t.top;
        g.fillRect((variant * 5) % 12, -1, 1, 2);
      }
      if (
        theme.style === "metal" ||
        theme.style === "hull" ||
        theme.style === "tech"
      ) {
        g.fillStyle = t.trim;
        for (let x = 0; x < TILE; x += 4) g.fillRect(x, 2, 2, 1);
      }
    }
    if (down) {
      g.fillStyle = t.dark;
      g.fillRect(0, TILE - 2, TILE, 2);
    }
    if (left) {
      g.fillStyle = t.light;
      g.fillRect(0, 0, 1, TILE);
    }
    if (right) {
      g.fillStyle = t.dark;
      g.fillRect(TILE - 1, 0, 1, TILE);
    }
    return c;
  });
}

function onewayTile(theme, variant) {
  return sprites.get(`oneway:${theme.id}:${variant}`, () => {
    const t = theme.tile;
    const { c, g } = makeCanvas(TILE, TILE);
    g.fillStyle = t.dark;
    g.fillRect(0, 0, TILE, 6);
    g.fillStyle = t.top;
    g.fillRect(0, 0, TILE, 2);
    g.fillStyle = t.light;
    g.fillRect(2, 2, 12, 1);
    g.fillStyle = t.mortar;
    g.fillRect(3 + (variant % 2) * 6, 3, 2, 3);
    return c;
  });
}

function breakTile(theme, glass) {
  return sprites.get(`break:${theme.id}:${glass}`, () => {
    const t = theme.tile;
    if (glass)
      return fromRects(
        TILE,
        TILE,
        [
          [0, 0, TILE, TILE, "rgba(124,245,255,0.35)"],
          [1, 1, 14, 14, "rgba(160,240,255,0.25)"],
          [2, 2, 5, 1, "#ffffff"],
          [3, 3, 1, 6, "#ffffff"],
        ],
        { outline: false },
      );
    return fromRects(
      TILE,
      TILE,
      [
        [0, 0, TILE, TILE, shade(t.base, 0.85)],
        [1, 1, 14, 14, t.base],
        [2, 7, 12, 1, t.dark],
        [7, 2, 1, 12, t.dark],
        [3, 3, 3, 3, t.light],
        [10, 10, 3, 3, t.light],
      ],
      { outline: false },
    );
  });
}

function bgTile(theme, variant) {
  const sheet = sheetFor(theme);
  return sprites.get(`bg:${theme.id}:${variant}:${sheet ? 1 : 0}`, () => {
    const t = theme.tile;
    const { c, g } = makeCanvas(TILE, TILE);
    if (sheet) {
      g.drawImage(
        sheet.im,
        sheet.x + TILE,
        sheet.y + TILE,
        TILE,
        TILE,
        0,
        0,
        TILE,
        TILE,
      );
      g.fillStyle = "rgba(4,4,12,0.62)";
      g.fillRect(0, 0, TILE, TILE);
      return c;
    }
    g.fillStyle = shade(t.dark, 0.7);
    g.fillRect(0, 0, TILE, TILE);
    g.fillStyle = shade(t.dark, 0.85);
    if (theme.style === "earth" || theme.style === "rock") {
      g.fillRect(variant % 5, 4 + (variant % 3), 6, 3);
      g.fillRect(8, 10 + (variant % 2), 5, 2);
    } else {
      g.fillRect(0, 7, TILE, 1);
      g.fillRect(3 + (variant % 4) * 3, 0, 1, TILE);
      if (variant % 3 === 0) {
        g.fillStyle = shade(theme.accent, 0.5);
        g.fillRect(12, 3, 2, 2);
      }
    }
    return c;
  });
}

function fgTile(theme, variant) {
  return sprites.get(`fg:${theme.id}:${variant}`, () => {
    const t = theme.tile;
    const { c, g } = makeCanvas(TILE, TILE);
    g.fillStyle = shade(t.base, 0.6);
    g.fillRect(0, 0, TILE, TILE);
    g.fillStyle = shade(t.dark, 0.6);
    g.fillRect(variant % 4, 2, 5, 4);
    g.fillRect(8, 9 + (variant % 3), 6, 3);
    g.fillStyle = shade(t.light, 0.5);
    g.fillRect(2 + (variant % 6), 11, 3, 1);
    return c;
  });
}

function hazardTile(theme, variant, frame) {
  return sprites.get(`hz:${theme.id}:${variant}:${frame}`, () => {
    const [a, b] = theme.hazardColor;
    const { c, g } = makeCanvas(TILE, TILE);
    const kind = theme.hazard;
    if (kind === "water" || kind === "acid" || kind === "void") {
      g.fillStyle = a;
      g.fillRect(0, 2, TILE, TILE - 2);
      g.fillStyle = b;
      for (let x = 0; x < TILE; x += 4)
        g.fillRect(
          (x + frame * 2 + variant) % TILE,
          2 + ((x / 4 + frame) % 2),
          3,
          1,
        );
      g.fillStyle = shade(a, 0.7);
      g.fillRect(0, 12, TILE, 4);
      if (kind === "void") {
        g.fillStyle = "#ffffff";
        g.fillRect((variant * 3 + frame) % TILE, 6 + (variant % 7), 1, 1);
      }
    } else if (kind === "steam") {
      g.fillStyle = "rgba(200,200,220,0.35)";
      for (let i = 0; i < 4; i += 1)
        g.fillRect(
          (i * 4 + frame * 3 + variant) % TILE,
          (i * 5 + frame * 4) % TILE,
          3,
          3,
        );
      g.fillStyle = "#6a6a7a";
      g.fillRect(0, 13, TILE, 3);
      g.fillStyle = "#ff8a3a";
      g.fillRect(3, 13, 2, 1);
      g.fillRect(11, 13, 2, 1);
    } else if (kind === "laser") {
      g.fillStyle = frame % 2 ? a : b;
      g.fillRect(0, 6, TILE, 4);
      g.fillStyle = "#ffffff";
      g.fillRect(0, 7, TILE, 1);
    } else if (kind === "flame") {
      g.fillStyle = a;
      g.fillRect(0, 6, TILE, 10);
      g.fillStyle = b;
      for (let x = 0; x < TILE; x += 3)
        g.fillRect(x, 2 + ((x + frame * 3 + variant) % 6), 2, 6);
    }
    return c;
  });
}

function conveyorTile(theme, dir, frame) {
  return sprites.get(`conv:${theme.id}:${dir}:${frame}`, () => {
    const { c, g } = makeCanvas(TILE, TILE);
    g.fillStyle = "#3a3a44";
    g.fillRect(0, 0, TILE, TILE);
    g.fillStyle = "#1c1c22";
    g.fillRect(0, 0, TILE, 5);
    g.fillStyle = "#8a8a9a";
    for (let x = 0; x < TILE; x += 4)
      g.fillRect((x + dir * frame * 2 + TILE * 2) % TILE, 1, 2, 3);
    g.fillStyle = theme.tile.trim;
    g.fillRect(0, 5, TILE, 1);
    return c;
  });
}

export function drawTiles(g, world, cam, time, layer) {
  const map = world.map;
  const theme = themeOf(world.theme);
  const x0 = Math.max(0, Math.floor(cam.x / TILE) - 1);
  const x1 = Math.min(map.w - 1, Math.floor((cam.x + cam.w) / TILE) + 1);
  const y0 = Math.max(0, Math.floor(cam.y / TILE) - 1);
  const y1 = Math.min(map.h - 1, Math.floor((cam.y + cam.h) / TILE) + 1);
  const frame = Math.floor(time * 6) % 4;
  const data = map.data;
  const w = map.w;
  for (let ty = y0; ty <= y1; ty += 1) {
    for (let tx = x0; tx <= x1; tx += 1) {
      const t = data[ty * w + tx];
      if (t === T.EMPTY) continue;
      const px = tx * TILE;
      const py = ty * TILE;
      const variant = hashXY(tx, ty) % 8;
      if (layer === "fg") {
        if (t === T.FG) g.drawImage(fgTile(theme, variant), px, py);
        continue;
      }
      if (layer === "bg") {
        if (t === T.BG) g.drawImage(bgTile(theme, variant), px, py);
        else if (t === T.HAZARD)
          g.drawImage(hazardTile(theme, variant, frame), px, py);
        continue;
      }
      if (t === T.SOLID) {
        const mask =
          (isSolidTile(tileSafe(map, tx, ty - 1)) ? 1 : 0) |
          (isSolidTile(tileSafe(map, tx + 1, ty)) ? 2 : 0) |
          (isSolidTile(tileSafe(map, tx, ty + 1)) ? 4 : 0) |
          (isSolidTile(tileSafe(map, tx - 1, ty)) ? 8 : 0);
        g.drawImage(solidTile(theme, mask, variant), px, py);
      } else if (t === T.ONEWAY)
        g.drawImage(onewayTile(theme, variant), px, py);
      else if (t === T.BREAK) g.drawImage(breakTile(theme, false), px, py);
      else if (t === T.GLASS) g.drawImage(breakTile(theme, true), px, py);
      else if (t === T.CONV_L || t === T.CONV_R)
        g.drawImage(
          conveyorTile(
            theme,
            t === T.CONV_L ? -1 : 1,
            Math.floor(time * 12) % 4,
          ),
          px,
          py,
        );
    }
  }
}

const tileSafe = (map, tx, ty) => {
  if (tx < 0 || tx >= map.w) return T.SOLID;
  if (ty < 0 || ty >= map.h) return ty >= map.h ? T.EMPTY : T.EMPTY;
  return map.data[ty * map.w + tx];
};

export { hashStr };
