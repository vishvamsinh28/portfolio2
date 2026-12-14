/**
 * Skies and parallax per theme. The downloaded packs (forest, industrial
 * city, space, Warped City, cave rock — see ASSET_CREDITS.md) draw at
 * 1:1 pixels, each layer scrolling at its own fraction of the camera
 * and standing on the level's ground line. Until an image has loaded,
 * the procedural silhouettes generated here fill in, so the backdrop
 * never goes blank.
 */

import { themeOf } from "../content/themes.js";
import { makeRng } from "../core/rng.js";
import { img } from "./assets.js";
import { makeCanvas, rgba, shade, sprites } from "./sprites.js";

const STRIP_W = 720;

function strip(theme, layer, h) {
  return sprites.get(`px:${theme.id}:${layer}:${h}`, () => {
    const { c, g } = makeCanvas(STRIP_W, h);
    const rng = makeRng(theme.id.length * 977 + layer.length * 31 + h);
    const color =
      layer === "far" ? theme.far : layer === "mid" ? theme.mid : theme.near;
    g.fillStyle = color;
    const id = theme.id;
    if (id === "jungle") {
      const amp = layer === "far" ? 40 : layer === "mid" ? 60 : 30;
      let y = h * (layer === "far" ? 0.55 : layer === "mid" ? 0.6 : 0.8);
      g.beginPath();
      g.moveTo(0, h);
      for (let x = 0; x <= STRIP_W; x += 12) {
        y += rng.float(-amp / 6, amp / 6);
        y = Math.max(h * 0.25, Math.min(h * 0.9, y));
        g.lineTo(x, y);
      }
      g.lineTo(STRIP_W, h);
      g.closePath();
      g.fill();
      const n = layer === "far" ? 24 : layer === "mid" ? 18 : 10;
      for (let i = 0; i < n; i += 1) {
        const x = rng.float(0, STRIP_W);
        const th = rng.float(20, layer === "near" ? 90 : 60);
        g.fillStyle = shade(color, 1.15);
        g.fillRect(x, h - th, 3, th);
        g.beginPath();
        g.ellipse(
          x + 1,
          h - th,
          10 + rng.float(0, 12),
          8 + rng.float(0, 8),
          0,
          0,
          Math.PI * 2,
        );
        g.fill();
      }
    } else if (id === "industrial" || id === "fortress") {
      let x = 0;
      while (x < STRIP_W) {
        const bw = rng.float(30, 90);
        const bh = rng.float(h * 0.2, h * (layer === "near" ? 0.5 : 0.75));
        g.fillStyle = color;
        g.fillRect(x, h - bh, bw, bh);
        if (rng.chance(0.5)) g.fillRect(x + bw * 0.3, h - bh - 30, 6, 30);
        if (layer !== "far") {
          g.fillStyle = rgba(theme.accent, 0.55);
          for (let wy = h - bh + 6; wy < h - 6; wy += 10)
            for (let wx = x + 4; wx < x + bw - 6; wx += 9)
              if (rng.chance(0.35)) g.fillRect(wx, wy, 3, 4);
        }
        x += bw + rng.float(4, 24);
      }
    } else if (id === "underground") {
      for (let x = 0; x < STRIP_W; x += rng.float(10, 26)) {
        const len = rng.float(10, layer === "far" ? 60 : 110);
        g.fillStyle = color;
        g.beginPath();
        g.moveTo(x, 0);
        g.lineTo(x + 10, 0);
        g.lineTo(x + 5, len);
        g.closePath();
        g.fill();
      }
      for (let i = 0; i < 20; i += 1) {
        const x = rng.float(0, STRIP_W);
        const r = rng.float(10, 30);
        g.fillStyle = color;
        g.beginPath();
        g.ellipse(x, h, r, r * 0.7, 0, Math.PI, Math.PI * 2);
        g.fill();
      }
      if (layer === "mid") {
        g.fillStyle = rgba(theme.accent, 0.5);
        for (let i = 0; i < 14; i += 1)
          g.fillRect(
            rng.float(0, STRIP_W),
            rng.float(h * 0.3, h),
            2,
            rng.float(4, 10),
          );
      }
    } else if (id === "machine") {
      let x = 0;
      while (x < STRIP_W) {
        const bw = rng.float(16, 40);
        const bh = rng.float(h * 0.3, h * 0.85);
        g.fillStyle = color;
        g.fillRect(x, h - bh, bw, bh);
        g.fillStyle = rgba(theme.accent, layer === "far" ? 0.25 : 0.6);
        for (let wy = h - bh + 4; wy < h; wy += 6)
          if (rng.chance(0.4)) g.fillRect(x + 3, wy, bw - 6, 1);
        x += bw + rng.float(6, 18);
      }
    } else if (id === "orbital") {
      for (let i = 0; i < 12; i += 1) {
        const x = rng.float(0, STRIP_W);
        const w = rng.float(40, 140);
        const y = h - rng.float(20, h * 0.7);
        g.fillStyle = color;
        g.fillRect(x, y, w, 12);
        g.fillRect(x + w / 2 - 4, y - 30, 8, 30);
        g.fillStyle = rgba(theme.accent, 0.5);
        g.fillRect(x + 6, y + 4, 4, 2);
      }
    }
    return c;
  });
}

function skyCanvas(theme, w, h) {
  return sprites.get(`sky:${theme.id}:${w}x${h}`, () => {
    const { c, g } = makeCanvas(w, h);
    const grad = g.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, theme.sky[0]);
    grad.addColorStop(0.55, theme.sky[1]);
    grad.addColorStop(1, theme.sky[2]);
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
    const rng = makeRng(hashOf(theme.id) + w);
    if (
      theme.id === "orbital" ||
      theme.id === "underground" ||
      theme.id === "machine" ||
      theme.sun === null
    ) {
      g.fillStyle = "#ffffff";
      for (let i = 0; i < (theme.id === "orbital" ? 120 : 40); i += 1) {
        g.globalAlpha = rng.float(0.3, 1);
        g.fillRect(rng.float(0, w), rng.float(0, h * 0.8), 1, 1);
      }
      g.globalAlpha = 1;
    }
    if (theme.sun) {
      const sx = theme.sun.x * w;
      const sy = theme.sun.y * h;
      const r = theme.sun.r;
      g.fillStyle = rgba(theme.sun.color, 0.18);
      g.beginPath();
      g.arc(sx, sy, r * 2.6, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = theme.sun.color;
      g.beginPath();
      g.arc(sx, sy, r, 0, Math.PI * 2);
      g.fill();
      if (theme.sun.planet) {
        g.fillStyle = "#3a6a9a";
        g.beginPath();
        g.arc(w * 0.75, h * 1.1, h * 0.5, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = "#6a9ad0";
        g.beginPath();
        g.arc(w * 0.75, h * 1.1, h * 0.5, Math.PI * 1.1, Math.PI * 1.9);
        g.fill();
      }
    }
    return c;
  });
}

const hashOf = (s) => {
  let h = 7;
  for (let i = 0; i < s.length; i += 1) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
};

/* --- image helpers ---------------------------------------------------------- */

/** Repeat an image across the buffer, its left edge phase-shifted by x0. */
const tileX = (g, im, x0, y, bufW, s = 1) => {
  const w = im.width * s;
  let x = x0 % w;
  if (x > 0) x -= w;
  const yy = Math.round(y);
  for (; x < bufW; x += w) g.drawImage(im, Math.round(x), yy, w, im.height * s);
};

/** Repeat an image in both directions (starfields, rock walls). */
const tileXY = (g, im, x0, y0, bufW, bufH, s = 1, pickVariant) => {
  const w = im.width * s;
  const h = im.height * s;
  let y = y0 % h;
  if (y > 0) y -= h;
  let row = Math.floor(-y0 / h);
  for (; y < bufH; y += h, row += 1) {
    let x = x0 % w;
    if (x > 0) x -= w;
    let col = Math.floor(-x0 / w);
    for (; x < bufW; x += w, col += 1) {
      const src = pickVariant ? pickVariant(col, row) : im;
      g.drawImage(src, Math.round(x), Math.round(y), w, h);
    }
  }
};

/** Scale an image to fill the buffer (skies), smoothed so gradients stay smooth. */
const cover = (g, im, bufW, bufH) => {
  const s = Math.max(bufW / im.width, bufH / im.height);
  const w = Math.ceil(im.width * s);
  const h = Math.ceil(im.height * s);
  g.imageSmoothingEnabled = true;
  g.drawImage(im, Math.round((bufW - w) / 2), Math.round((bufH - h) / 2), w, h);
  g.imageSmoothingEnabled = false;
};

/** A layer standing on the ground line: bottom edge at groundY + sink, moving at `par` of the camera. */
const groundLayer = (
  g,
  key,
  cam,
  bufW,
  groundY,
  par,
  parY,
  sink,
  drift = 0,
) => {
  const im = img(key);
  if (!im) return false;
  const oy = groundY + sink - im.height + cam.y * (1 - parY);
  tileX(g, im, -(cam.x * par + drift), oy, bufW);
  return true;
};

/** A layer hanging from the top of the view (clouds, planets). */
const skyLayer = (g, key, cam, bufW, par, parY, top, drift = 0) => {
  const im = img(key);
  if (!im) return false;
  tileX(g, im, -(cam.x * par + drift), top - cam.y * parY, bufW);
  return true;
};

const proceduralLayers = (
  g,
  theme,
  cam,
  bufW,
  groundY,
  names = ["far", "mid", "near"],
) => {
  const layers = {
    far: [0.12, 0.4, 150, 12],
    mid: [0.3, 0.55, 120, 20],
    near: [0.55, 0.7, 80, 30],
  };
  for (const name of names) {
    const [par, parY, h, sink] = layers[name];
    const s = strip(theme, name, h);
    const ox = -((cam.x * par) % STRIP_W);
    const oy = Math.round(groundY + sink - h + cam.y * (1 - parY));
    for (let x = ox - STRIP_W; x < bufW + STRIP_W; x += STRIP_W)
      g.drawImage(s, Math.round(x), oy);
  }
};

/** Draw the theme's downloaded layers; false when the pack has not loaded yet. */
function imageBackdrop(g, theme, cam, bufW, bufH, time, groundY) {
  const id = theme.id;
  if (id === "jungle") {
    const sky = img("forest/sky");
    if (!sky) return false;
    cover(g, sky, bufW, bufH);
    skyLayer(g, "forest/sun", cam, bufW, 0.01, 0.02, -60);
    skyLayer(g, "forest/clouds", cam, bufW, 0.04, 0.05, -70, time * 5);
    groundLayer(g, "forest/mountains1", cam, bufW, groundY, 0.1, 0.3, 46);
    groundLayer(g, "forest/mountains2", cam, bufW, groundY, 0.18, 0.4, 36);
    groundLayer(g, "forest/mountains3", cam, bufW, groundY, 0.28, 0.5, 26);
    groundLayer(g, "forest/trees", cam, bufW, groundY, 0.45, 0.65, 14);
    groundLayer(g, "forest/rocks", cam, bufW, groundY, 0.65, 0.8, 8);
    return true;
  }
  if (id === "industrial") {
    const sky = img("industrial/bg");
    if (!sky) return false;
    cover(g, sky, bufW, bufH);
    groundLayer(g, "industrial/far", cam, bufW, groundY, 0.08, 0.3, 34);
    groundLayer(g, "industrial/buildings", cam, bufW, groundY, 0.2, 0.45, 18);
    groundLayer(g, "industrial/foreground", cam, bufW, groundY, 0.45, 0.7, 6);
    return true;
  }
  if (id === "orbital") {
    const sky = img("space/bg");
    const stars = img("space/stars");
    if (!sky || !stars) return false;
    cover(g, sky, bufW, bufH);
    tileXY(g, stars, -cam.x * 0.03, -cam.y * 0.03, bufW, bufH);
    skyLayer(g, "space/far-planets", cam, bufW, 0.06, 0.06, 0);
    const big = img("space/big-planet");
    if (big)
      g.drawImage(
        big,
        Math.round(bufW * 0.68 - cam.x * 0.08),
        Math.round(24 - cam.y * 0.1),
      );
    const ring = img("space/ring-planet");
    if (ring)
      g.drawImage(
        ring,
        Math.round(bufW * 0.18 - cam.x * 0.1),
        Math.round(40 - cam.y * 0.12),
      );
    proceduralLayers(g, theme, cam, bufW, groundY, ["mid", "near"]);
    return true;
  }
  if (id === "machine" || id === "fortress") {
    if (!img("warped/near")) return false;
    g.drawImage(skyCanvas(theme, bufW, bufH), 0, 0);
    groundLayer(g, "warped/skyline-a", cam, bufW, groundY, 0.06, 0.25, 64);
    groundLayer(g, "warped/skyline-b", cam, bufW, groundY, 0.12, 0.35, 54);
    groundLayer(g, "warped/buildings", cam, bufW, groundY, 0.25, 0.5, 26);
    groundLayer(g, "warped/near", cam, bufW, groundY, 0.5, 0.7, 10);
    if (id === "fortress") {
      // Enemy territory burns: the neon city under a furnace sky.
      g.globalCompositeOperation = "multiply";
      g.fillStyle = "rgba(255,120,70,0.6)";
      g.fillRect(0, 0, bufW, bufH);
      g.globalCompositeOperation = "source-over";
      g.fillStyle = "rgba(140,40,20,0.22)";
      g.fillRect(0, 0, bufW, bufH);
    }
    return true;
  }
  if (id === "underground") {
    const rocks = [
      img("cave/rocks1"),
      img("cave/rocks2"),
      img("cave/rocks3"),
      img("cave/rocks4"),
    ].filter(Boolean);
    if (!rocks.length) return false;
    g.drawImage(skyCanvas(theme, bufW, bufH), 0, 0);
    g.globalAlpha = 0.5;
    tileXY(
      g,
      rocks[0],
      -cam.x * 0.25,
      -cam.y * 0.25 + 20,
      bufW,
      bufH,
      1,
      (col, row) => rocks[Math.abs(col * 7 + row * 13) % rocks.length],
    );
    g.globalAlpha = 1;
    proceduralLayers(g, theme, cam, bufW, groundY, ["far", "near"]);
    return true;
  }
  return false;
}

export function drawBackground(g, themeId, cam, bufW, bufH, time, horizon) {
  const theme = themeOf(themeId);
  // Layers stand on the level's ground line (a little below it, so they
  // tuck behind the tiles), each scrolling at its own fraction of the camera.
  const groundY = (horizon ?? bufH) - cam.y;
  if (!imageBackdrop(g, theme, cam, bufW, bufH, time, groundY)) {
    g.drawImage(skyCanvas(theme, bufW, bufH), 0, 0);
    proceduralLayers(g, theme, cam, bufW, groundY);
  }
  // Fog band at the horizon.
  const fog = g.createLinearGradient(0, bufH * 0.45, 0, bufH);
  fog.addColorStop(0, "rgba(0,0,0,0)");
  fog.addColorStop(1, theme.fog);
  g.fillStyle = fog;
  g.fillRect(0, 0, bufW, bufH);
}

/** The menu backdrop: the theme's sky and layers drifting slowly. */
export function drawMenuBackdrop(g, themeId, bufW, bufH, t) {
  drawBackground(
    g,
    themeId,
    { x: t * 18, y: 0, w: bufW, h: bufH },
    bufW,
    bufH,
    t,
    bufH - 24,
  );
}
