/** Small vector/interval helpers shared by the engine and the renderer. */

export const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const approach = (v, target, step) =>
  v < target ? Math.min(v + step, target) : Math.max(v - step, target);
export const sign = (v) => (v < 0 ? -1 : v > 0 ? 1 : 0);
export const dist = (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay);

/** Axis-aligned overlap of two {x, y, w, h} boxes. */
export const overlaps = (a, b) =>
  a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

export const pointIn = (px, py, b) =>
  px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h;

export const cx = (e) => e.x + e.w / 2;
export const cy = (e) => e.y + e.h / 2;

/** Angle in radians from a to b. */
export const angleTo = (ax, ay, bx, by) => Math.atan2(by - ay, bx - ax);

/** Nearest of the eight aim directions to a vector. */
export function dirIndex(dx, dy) {
  const a = Math.atan2(-dy, dx); // screen y points down
  let i = Math.round(a / (Math.PI / 4));
  i = ((i % 8) + 8) % 8;
  return i;
}

/** Exponential smoothing that is stable across frame rates. */
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
