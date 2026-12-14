/**
 * The shaft's viewport math: full-bleed on phones, a framed field with a
 * desktop zoom on big screens. Pure scaling — the game's logical
 * geometry never changes.
 */

import { clampBall, makeStars } from "./world";

/**
 * Fit the world to the window. cbs: { onFramed(bool), onReady() } —
 * onReady re-seeds the idle scene when the menu is up, so it previews
 * against the new dimensions.
 */
export const resizeShaft = (world, canvas, ctx, isReady, cbs) => {
  const rawW = window.innerWidth;
  const rawH = window.innerHeight;
  if (rawW < 80 || rawH < 80) return; // ignore bogus hidden-viewport sizes
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  // Desktop zoom: big monitors render the same field larger instead of
  // stranding a phone-sized strip in empty space.
  const zoom = rawW >= 560 ? Math.min(Math.max(rawH / 900, 1), 1.5) : 1;
  const vw = rawW / zoom;
  const vh = rawH / zoom;
  world.vw = vw;
  world.vh = vh;
  canvas.width = Math.round(rawW * dpr);
  canvas.height = Math.round(rawH * dpr);
  ctx.setTransform(dpr * zoom, 0, 0, dpr * zoom, 0, 0);
  world.framed = rawW >= 560;
  cbs.onFramed(world.framed);
  world.fw = world.framed ? Math.min(440, vw - 96) : vw;
  world.fh = world.framed ? vh - 48 : vh;
  world.fx = (vw - world.fw) / 2;
  world.fy = world.framed ? 24 : 0;
  world.camY = world.ball.y - world.fh * 0.62;
  if (isReady()) {
    cbs.onReady(); // re-seed the idle scene against the new dimensions
  } else {
    clampBall(world);
  }
  makeStars(world);
};
