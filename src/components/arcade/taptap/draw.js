/**
 * Drawing primitives and the pieces of the shaft: path helpers, the
 * parallax stars and the ledges with their hazard lights. The scene
 * composition lives in draw-scene.js.
 */

import { BAR_T, mixRgb, rgba } from "./config";
import { barSpans, gapCenter } from "./bars";

/** A bar rounded only on the ends that face a gap — wall ends stay flat. */
export const ledgePath = (ctx, x, y, w, h, roundL, roundR) => {
  const r = h / 2;
  ctx.beginPath();
  ctx.moveTo(x + (roundL ? r : 0), y);
  if (roundR) {
    ctx.lineTo(x + w - r, y);
    ctx.arc(x + w - r, y + r, r, -Math.PI / 2, Math.PI / 2);
  } else {
    ctx.lineTo(x + w, y);
    ctx.lineTo(x + w, y + h);
  }
  if (roundL) {
    ctx.lineTo(x + r, y + h);
    ctx.arc(x + r, y + r, r, Math.PI / 2, (3 * Math.PI) / 2);
  } else {
    ctx.lineTo(x, y + h);
  }
  ctx.closePath();
};

export const roundedRect = (ctx, x, y, w, h, r) => {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
};

export const drawStars = (ctx, world, theme, clipped) => {
  const { vw, vh, camY } = world;
  for (const star of world.stars) {
    if (clipped !== star.par > 0.2) continue; // near stars inside, far outside
    const sy =
      (((star.y - camY * star.par) % (vh + 60)) + vh + 60) % (vh + 60) - 30;
    const alpha =
      (0.16 + 0.2 * (0.5 + 0.5 * Math.sin(world.t * star.tw + star.ph))) *
      (star.par > 0.2 ? 1.4 : 1);
    ctx.fillStyle = rgba(mixRgb([255, 255, 255], theme.accent, 0.45), alpha);
    ctx.beginPath();
    ctx.arc(star.x, sy, star.r, 0, Math.PI * 2);
    ctx.fill();
  }
};

export const drawLedge = (ctx, world, bar, theme) => {
  const { fx, fy, camY, fw } = world;
  const sy = fy + bar.y - camY;
  const alpha = bar.passed ? 0.34 : 1;
  for (const [x0, x1] of barSpans(world, bar)) {
    if (x1 - x0 <= 2) continue;
    const roundL = x0 > 2;
    const roundR = x1 < fw - 2;
    // Flat ends sink a few px into the wall so ledges read as built-in.
    const sx = fx + x0 - (roundL ? 0 : 3);
    const w = x1 - x0 + (roundL ? 0 : 3) + (roundR ? 0 : 3);

    const grad = ctx.createLinearGradient(0, sy - BAR_T / 2, 0, sy + BAR_T / 2);
    if (bar.moving) {
      grad.addColorStop(
        0,
        rgba(mixRgb(theme.accent, [255, 255, 255], 0.55), alpha),
      );
      grad.addColorStop(1, rgba(theme.accent, alpha * 0.75));
    } else {
      grad.addColorStop(0, `rgba(250,251,255,${alpha})`);
      grad.addColorStop(1, `rgba(190,200,224,${alpha * 0.92})`);
    }
    ctx.save();
    if (!bar.passed) {
      ctx.shadowColor = "rgba(0,0,0,0.5)";
      ctx.shadowBlur = 10;
      ctx.shadowOffsetY = 5;
    }
    ledgePath(ctx, sx, sy - BAR_T / 2, w, BAR_T, roundL, roundR);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.restore();

    if (!bar.passed) {
      // Crisp highlight along the top edge.
      ctx.strokeStyle = "rgba(255,255,255,0.5)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(sx + (roundL ? 5 : 1), sy - BAR_T / 2 + 0.75);
      ctx.lineTo(sx + w - (roundR ? 5 : 1), sy - BAR_T / 2 + 0.75);
      ctx.stroke();
    }

    // Hazard lights on the tips facing a gap.
    ctx.save();
    ctx.shadowColor = rgba(theme.accent, 0.9);
    ctx.shadowBlur = bar.passed ? 0 : 8;
    ctx.fillStyle = rgba(theme.accent, bar.passed ? 0.35 : 0.95);
    if (roundL) {
      ctx.beginPath();
      ctx.arc(fx + x0 + BAR_T / 2, sy, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
    if (roundR) {
      ctx.beginPath();
      ctx.arc(fx + x1 - BAR_T / 2, sy, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  if (bar.flash > 0) {
    const r = 10 + (1 - bar.flash) * 26;
    ctx.strokeStyle = rgba(theme.accent, bar.flash * 0.7);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(fx + gapCenter(world, bar), sy, r, 0, Math.PI * 2);
    ctx.stroke();
  }
};
