/**
 * The world around the track: sky, parallax stars, city shoulders with
 * passing girders and lit windows, the segmented rail walls and the road
 * surface itself. Every function paints straight into the pixel buffer.
 */

import { FIELD_W } from "./constants.js";
import { hash, mixRgb, rgba } from "./palette.js";

export const drawSky = (bg, view, theme) => {
  bg.fillStyle = rgba(theme.bottom, 1);
  bg.fillRect(0, 0, view.bufW, view.bufH);
  const grad = bg.createLinearGradient(0, 0, 0, view.bufH);
  grad.addColorStop(0, rgba(theme.top, 0.9));
  grad.addColorStop(1, rgba(theme.bottom, 0));
  bg.fillStyle = grad;
  bg.fillRect(0, 0, view.bufW, view.bufH);
};

export const drawStars = (bg, view, stars, theme, scroll, t) => {
  const H = view.bufH;
  for (const s of stars) {
    const sy = ((s.y - scroll * s.par) % (H + 40)) - 20;
    const y = sy < -20 ? sy + H + 40 : sy;
    const a = 0.14 + 0.16 * (0.5 + 0.5 * Math.sin(t * s.tw + s.ph));
    bg.fillStyle = rgba(mixRgb([230, 236, 255], theme.accent, 0.4), a);
    bg.fillRect(Math.round(s.x), Math.round(y), s.big ? 2 : 1, s.big ? 2 : 1);
  }
};

/** The world beyond the rails: dark shoulders, passing girders and the
 *  occasional lit window — abstract, quiet, and clearly "outside". */
export const drawShoulders = (bg, view, world, theme) => {
  const { bufW, bufH, trackX0 } = view;
  const shoulderW = trackX0;
  if (shoulderW < 10) return;
  bg.fillStyle = "rgba(3,4,10,0.52)";
  bg.fillRect(0, 0, shoulderW, bufH);
  bg.fillRect(trackX0 + FIELD_W, 0, bufW - trackX0 - FIELD_W, bufH);

  // Passing cross-girders at half scroll speed — parallax depth for free.
  const gGap = 150;
  const gOff = (world.dist * 0.55) % gGap;
  for (let y = -gGap; y < bufH + gGap; y += gGap) {
    const gy = Math.round(y + gOff);
    bg.fillStyle = "rgba(16,18,43,0.95)";
    bg.fillRect(0, gy, shoulderW - 4, 4);
    bg.fillRect(trackX0 + FIELD_W + 4, gy + 70, bufW - trackX0 - FIELD_W - 4, 4);
    bg.fillStyle = "rgba(80,88,140,0.25)";
    bg.fillRect(0, gy, shoulderW - 4, 1);
    bg.fillRect(trackX0 + FIELD_W + 4, gy + 70, bufW - trackX0 - FIELD_W - 4, 1);
  }
  // The city drifts by underneath: lit windows and the odd antenna.
  const wGap = 34;
  const wOff = (world.dist * 0.3) % wGap;
  for (let y = -wGap; y < bufH + wGap; y += wGap) {
    const row = Math.floor((y - wOff + world.dist * 0.3) / wGap);
    for (let side = 0; side < 2; side += 1) {
      const base = side === 0 ? 0 : trackX0 + FIELD_W + 8;
      const width = side === 0 ? shoulderW - 12 : bufW - base - 4;
      if (width < 12) continue;
      for (let k = 0; k < 3; k += 1) {
        const h1 = hash(row * 7.3 + side * 91.7 + k * 37.1);
        if (h1 < 0.4) continue;
        const wx = base + Math.floor(hash(row * 1.7 + k * 53.3 + side * 11) * width);
        const glow = hash(row * 3.1 + side * 17.9 + k * 5.7);
        bg.fillStyle =
          glow > 0.5 ? "rgba(255,201,62,0.55)" : rgba(theme.accent, 0.45);
        bg.fillRect(wx, Math.round(y + wOff), 2, 2);
      }
      const ant = hash(row * 13.7 + side * 3.3);
      if (ant > 0.82) {
        const ax = base + Math.floor(ant * width);
        bg.fillStyle = "rgba(120,128,190,0.35)";
        bg.fillRect(ax, Math.round(y + wOff) - 8, 1, 10);
        bg.fillStyle = "rgba(255,93,93,0.6)";
        bg.fillRect(ax, Math.round(y + wOff) - 9, 1, 1);
      }
    }
  }
  // Shoulders fall away into darkness at the screen edges.
  for (const side of [0, 1]) {
    const g =
      side === 0
        ? bg.createLinearGradient(0, 0, shoulderW, 0)
        : bg.createLinearGradient(bufW, 0, bufW - shoulderW, 0);
    g.addColorStop(0, "rgba(0,0,0,0.5)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    bg.fillStyle = g;
    bg.fillRect(side === 0 ? 0 : bufW - shoulderW, 0, shoulderW, bufH);
  }
};

/** Chunky segmented rail walls — in-world architecture, not UI chrome.
 *  On phones the shoulders are offscreen, so the walls fold inward and
 *  hug the screen edges instead of vanishing outside them. */
export const drawRails = (bg, view, world, theme) => {
  const { bufH, trackX0 } = view;
  const xR = trackX0 + FIELD_W;
  const slim = trackX0 < 6; // no room outside the track
  // Wall faces.
  bg.fillStyle = "#10122b";
  bg.fillRect(slim ? 0 : trackX0 - 6, 0, slim ? 3 : 6, bufH);
  bg.fillRect(slim ? xR - 3 : xR, 0, slim ? 3 : 6, bufH);
  // Neon inner edge.
  bg.fillStyle = rgba(theme.rail, 0.9);
  bg.fillRect(slim ? 0 : trackX0 - 2, 0, 2, bufH);
  bg.fillRect(slim ? xR - 2 : xR, 0, 2, bufH);
  bg.fillStyle = rgba(theme.rail, 0.16);
  bg.fillRect(slim ? 2 : trackX0, 0, 3, bufH);
  bg.fillRect(xR - (slim ? 5 : 3), 0, 3, bufH);
  // Segment plates scroll with the road so speed reads at the edges.
  const gap = 34;
  const off = world.dist % gap;
  bg.fillStyle = "rgba(139,147,201,0.55)";
  for (let y = -gap; y < bufH + gap; y += gap) {
    bg.fillRect(slim ? 1 : trackX0 - 5, Math.round(y + off), 4, 2);
    bg.fillRect(slim ? xR - 5 : xR + 1, Math.round(y + off), 4, 2);
  }
};

export const drawRoad = (bg, view, world) => {
  const { bufH, trackX0 } = view;
  bg.fillStyle = "rgba(6,7,18,0.5)";
  bg.fillRect(trackX0, 0, FIELD_W, bufH);
  // Faint center guide — quiet on purpose; a bright line becomes the
  // thing your eye locks onto.
  bg.fillStyle = "rgba(255,255,255,0.035)";
  const dashGap = 46;
  const doff = world.dist % dashGap;
  for (let y = -dashGap; y < bufH + dashGap; y += dashGap) {
    bg.fillRect(trackX0 + FIELD_W / 2 - 1, Math.round(y + doff), 2, 12);
  }
  // Speed streaks once the run gets serious.
  const rush = Math.max(0, (world.speed - 250) / 160);
  if (rush > 0) {
    bg.fillStyle = `rgba(255,255,255,${0.05 + rush * 0.05})`;
    const n = Math.round(rush * 9);
    for (let i = 0; i < n; i += 1) {
      const x = trackX0 + ((i * 137) % FIELD_W);
      const len = 18 + ((i * 29) % 26);
      const y =
        (((i * 991 - world.dist * 1.6) % (bufH + len)) + bufH + len) %
          (bufH + len) -
        len;
      bg.fillRect(x, Math.round(y), 1, len);
    }
  }
};
