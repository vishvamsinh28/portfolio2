/**
 * The ledges: spawning as the camera climbs, and the geometry helpers
 * (spans, moving centers, gap centers) that physics and drawing share.
 * Everything takes the world explicitly — no closures, no DOM.
 */

import { barSpacing } from "./config";

export const spawnBars = (world, diff, rng = Math.random) => {
  while (world.nextBarY > world.camY - 160) {
    const prev = world.bars[world.bars.length - 1];
    const score = world.score;
    const d = diff;
    const roll = rng();
    const type =
      score >= d.pairFrom && roll < 0.14
        ? "pair"
        : score >= d.midFrom && roll < 0.36
          ? "mid"
          : "wall";
    if (type === "pair") {
      const gapW = Math.max(120 - (score - d.pairFrom) * 0.4, 102) * d.pairGap;
      const margin = gapW / 2 + 34;
      world.bars.push({
        type,
        y: world.nextBarY,
        gapX: margin + rng() * (world.fw - margin * 2),
        gapW,
        side: prev?.side ?? 1,
        moving: false,
        passed: false,
        flash: 0,
      });
    } else if (type === "mid") {
      // A ledge floating clear of both walls; may drift sideways.
      const frac =
        (0.32 + Math.min(score * 0.003, 0.16) + rng() * 0.08) * d.len;
      const len = Math.min(world.fw * frac, world.fw - 170);
      const cxMin = 80 + len / 2;
      const cxMax = world.fw - 80 - len / 2;
      const cx = cxMin + rng() * Math.max(cxMax - cxMin, 1);
      const moving = score >= d.moveFrom + 8 && rng() < 0.3;
      world.bars.push({
        type,
        y: world.nextBarY,
        cx,
        len,
        side: prev ? -prev.side : 1,
        moving,
        amp: Math.max(Math.min(24 + rng() * 16, cx - cxMin, cxMax - cx), 0),
        speed: 1.4 + rng() * 1.1,
        phase: rng() * Math.PI * 2,
        passed: false,
        flash: 0,
      });
    } else {
      const side =
        prev && rng() < 0.75 ? -prev.side : rng() < 0.5 ? -1 : 1;
      const moving =
        score >= d.moveFrom && rng() < Math.min(0.16 + score * 0.004, 0.34);
      const frac =
        (0.5 + Math.min(score * 0.005, 0.2) + (rng() * 0.1 - 0.02)) * d.len;
      world.bars.push({
        type,
        y: world.nextBarY,
        side,
        len: Math.min(world.fw * frac, world.fw - 96) * (moving ? 0.82 : 1),
        moving,
        amp: 24 + rng() * 20,
        speed: 1.5 + rng() * 1.3 + (score >= 30 ? 0.4 : 0),
        phase: rng() * Math.PI * 2,
        passed: false,
        flash: 0,
      });
    }
    world.nextBarY -= barSpacing(world.score, d);
  }
  world.bars = world.bars.filter(
    (bar) => bar.y < world.camY + world.fh + 120,
  );
};

/** Wall ledges pulse their length; mid ledges drift their centre. */
export const wallLen = (world, bar) => {
  const len = bar.moving
    ? bar.len + Math.sin(world.t * bar.speed + bar.phase) * bar.amp
    : bar.len;
  return Math.min(Math.max(len, 40), world.fw - 90);
};

export const midCx = (world, bar) =>
  bar.cx +
  (bar.moving ? Math.sin(world.t * bar.speed + bar.phase) * bar.amp : 0);

/** Solid spans of a ledge row, as [x0, x1] pairs in field space. */
export const barSpans = (world, bar) => {
  if (bar.type === "pair") {
    return [
      [0, bar.gapX - bar.gapW / 2],
      [bar.gapX + bar.gapW / 2, world.fw],
    ];
  }
  if (bar.type === "mid") {
    const cx = midCx(world, bar);
    return [[cx - bar.len / 2, cx + bar.len / 2]];
  }
  const len = wallLen(world, bar);
  return bar.side < 0 ? [[0, len]] : [[world.fw - len, world.fw]];
};

export const gapCenter = (world, bar) => {
  if (bar.type === "pair") return bar.gapX;
  if (bar.type === "mid") {
    const cx = midCx(world, bar);
    const left = cx - bar.len / 2;
    const right = world.fw - (cx + bar.len / 2);
    return left > right ? left / 2 : world.fw - right / 2;
  }
  const len = wallLen(world, bar);
  return bar.side < 0 ? (len + world.fw) / 2 : (world.fw - len) / 2;
};
