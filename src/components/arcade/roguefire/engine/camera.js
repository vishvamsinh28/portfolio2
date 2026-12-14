/**
 * The shared view. Story, endless and co-op scroll one camera that
 * follows the living players with a look-ahead in their facing, stays
 * inside the level, and can be locked to an arena for waves and bosses
 * — while locked (or in co-op) the players are fenced to the screen.
 * Warzone renders per-client cameras and ignores this one.
 */

import { DT, TILE } from "../core/constants.js";
import { clamp, cx, damp } from "../core/math.js";

export function createCamera(w, h) {
  return { x: 0, y: 0, w, h, lock: null, look: 0, fx: 0, fy: 0, snap: true, yBias: 0 };
}

export function stepCamera(world) {
  const cam = world.cam;
  const map = world.map;
  const levelW = map.w * TILE;
  const levelH = map.h * TILE;
  const alive = world.players.filter((p) => !p.dead);
  const focusList = alive.length ? alive : world.players;
  if (!focusList.length) return;
  let fx = 0;
  let fy = 0;
  let facing = 0;
  let vx = 0;
  for (const p of focusList) {
    fx += cx(p);
    fy += p.y + p.h - 12;
    facing += p.facing;
    vx += p.vx;
  }
  fx /= focusList.length;
  fy /= focusList.length;
  facing = Math.sign(facing) || 1;
  vx /= focusList.length;

  // Look-ahead leans where you face, further when you run.
  const wantLook = facing * (22 + Math.min(30, Math.abs(vx) * 0.18));
  cam.look = damp(cam.look, wantLook, 4, DT);
  let tx = fx + cam.look - cam.w / 2;
  let ty = fy + (world.camYBias ?? 0) - cam.h * 0.62;

  const lock = cam.lock;
  const x0 = lock ? lock.x0 : 0;
  const x1 = lock ? lock.x1 : levelW;
  tx = clamp(tx, x0, Math.max(x0, x1 - cam.w));
  const y0 = lock?.y0 ?? 0;
  const y1 = lock?.y1 ?? levelH;
  // Short levels sit on the bottom of the view; the sky continues above row 0.
  ty = levelH < cam.h ? levelH - cam.h : clamp(ty, y0, Math.max(y0, y1 - cam.h));

  if (cam.snap) {
    cam.x = tx;
    cam.y = ty;
    cam.snap = false;
  } else {
    cam.x = damp(cam.x, tx, 12, DT);
    cam.y = damp(cam.y, ty, 8, DT);
    // Never lag far enough to lose a running player at the edge.
    if (Math.abs(tx - cam.x) > cam.w * 0.3) cam.x = tx - Math.sign(tx - cam.x) * cam.w * 0.3;
  }
  cam.fx = fx;
  cam.fy = fy;
}

/** Fence players to the view (locked arena or co-op leash). */
export function viewBounds(world) {
  const cam = world.cam;
  if (cam.lock) return { x0: Math.max(cam.lock.x0, cam.x + 2), x1: Math.min(cam.lock.x1, cam.x + cam.w - 2) };
  if (world.leash) return { x0: cam.x + 2, x1: cam.x + cam.w - 2 };
  return { x0: 0, x1: world.map.w * TILE };
}
