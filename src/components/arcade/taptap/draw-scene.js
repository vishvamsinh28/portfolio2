/**
 * Scene composition: the sky, the framed shaft, trail and ball, the
 * particle passes and the vignette — one drawFrame per rAF tick.
 * `state` is the UI state ("ready" | "playing" | "paused" | "over").
 */

import { BALL_R, rgba, themeAt } from "./config";
import { drawLedge, drawStars, roundedRect } from "./draw";

const drawTrail = (ctx, world, theme) => {
  const { fx, fy, camY } = world;
  const n = world.trail.length;
  if (n < 3) return;
  const pts = world.trail.map((p) => ({ x: fx + p.x, y: fy + p.y - camY }));
  for (let pass = 0; pass < 2; pass += 1) {
    const width = pass === 0 ? 7 : 3;
    const color =
      pass === 0 ? rgba(theme.accent, 0.16) : "rgba(255,255,255,0.16)";
    ctx.beginPath();
    const left = [];
    const right = [];
    for (let i = 0; i < n; i += 1) {
      const prev = pts[Math.max(i - 1, 0)];
      const next = pts[Math.min(i + 1, n - 1)];
      let dx = next.x - prev.x;
      let dy = next.y - prev.y;
      const dist = Math.hypot(dx, dy) || 1;
      dx /= dist;
      dy /= dist;
      const w = width * ((i + 1) / n);
      left.push([pts[i].x - dy * w, pts[i].y + dx * w]);
      right.push([pts[i].x + dy * w, pts[i].y - dx * w]);
    }
    ctx.moveTo(left[0][0], left[0][1]);
    for (const [x, y] of left) ctx.lineTo(x, y);
    for (let i = right.length - 1; i >= 0; i -= 1) {
      ctx.lineTo(right[i][0], right[i][1]);
    }
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }
};

const drawBall = (ctx, world, theme, state) => {
  const { fx, fy, camY, ball } = world;
  const bob = state === "ready" ? Math.sin(world.t * 2.2) * 7 : 0;
  const speed = Math.hypot(ball.vx, ball.vy);
  const moving = state === "playing" && speed > 40;
  const stretch = moving ? Math.min(speed / 1500, 0.3) : 0;
  const angle = moving ? Math.atan2(ball.vy, ball.vx) : 0;
  const squash = world.squash * 0.2;

  ctx.save();
  ctx.translate(fx + ball.x, fy + ball.y + bob - camY);

  if (state === "ready") {
    // Soft launch rings while the ball idles.
    const pulse = (world.t % 1.6) / 1.6;
    ctx.strokeStyle = rgba(theme.accent, (1 - pulse) * 0.35);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, BALL_R + 4 + pulse * 22, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.rotate(angle);
  ctx.scale(1 + stretch + squash * 0.4, 1 - stretch * 0.6 - squash);
  const glow = ctx.createRadialGradient(0, 0, 1, 0, 0, BALL_R * 2.6);
  glow.addColorStop(0, "rgba(255,255,255,0.9)");
  glow.addColorStop(0.45, rgba(theme.accent, 0.5));
  glow.addColorStop(1, rgba(theme.accent, 0));
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, BALL_R * 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(0, 0, BALL_R, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
};

export const drawFrame = (ctx, world, state) => {
  const { fw, fh, fx, fy, vw, vh, camY } = world;
  const altitude = world.startCamY - camY;
  const theme = themeAt(altitude);
  const boost = 1 + world.milestoneT * 0.25;
  const menuUp = state === "ready" || state === "paused" || state === "over";

  const sky = ctx.createLinearGradient(0, 0, 0, vh);
  sky.addColorStop(0, rgba(theme.top.map((v) => Math.min(255, v * boost)), 1));
  sky.addColorStop(1, rgba(theme.bottom, 1));
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, vw, vh);
  drawStars(ctx, world, theme, false);

  ctx.save();
  if (world.shake > 0) {
    const amp = 9 * world.shake;
    ctx.translate((Math.random() * 2 - 1) * amp, (Math.random() * 2 - 1) * amp);
  }

  // The shaft.
  const radius = world.framed ? 22 : 0;
  if (world.framed) {
    ctx.save();
    ctx.shadowColor = rgba(theme.accent, 0.22);
    ctx.shadowBlur = 60;
    roundedRect(ctx, fx, fy, fw, fh, radius);
    ctx.fillStyle = "rgba(4,5,10,0.55)";
    ctx.fill();
    ctx.restore();
    const edge = ctx.createLinearGradient(0, fy, 0, fy + fh);
    edge.addColorStop(0, "rgba(255,255,255,0.34)");
    edge.addColorStop(0.5, "rgba(255,255,255,0.1)");
    edge.addColorStop(1, "rgba(255,255,255,0.26)");
    roundedRect(ctx, fx, fy, fw, fh, radius);
    ctx.strokeStyle = edge;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  } else {
    ctx.fillStyle = "rgba(4,5,10,0.45)";
    ctx.fillRect(fx, fy, fw, fh);
  }

  roundedRect(ctx, fx, fy, fw, fh, radius);
  ctx.clip();

  drawStars(ctx, world, theme, true);

  // Wall glow on the unframed (phone) layout.
  if (!world.framed) {
    for (const side of [0, 1]) {
      const gx = side === 0 ? fx : fx + fw;
      const glow = ctx.createLinearGradient(
        side === 0 ? gx : gx - 16,
        0,
        side === 0 ? gx + 16 : gx,
        0,
      );
      glow.addColorStop(side === 0 ? 0 : 1, rgba(theme.accent, 0.18));
      glow.addColorStop(side === 0 ? 1 : 0, rgba(theme.accent, 0));
      ctx.fillStyle = glow;
      ctx.fillRect(side === 0 ? gx : gx - 16, fy, 16, fh);
    }
  }

  const paintParticles = () => {
    for (const p of world.particles) {
      const a = (p.life / p.maxLife) * 0.9;
      ctx.fillStyle = p.gold
        ? `rgba(255,214,10,${a})`
        : p.white
          ? `rgba(255,255,255,${a})`
          : rgba(theme.accent, a);
      ctx.beginPath();
      ctx.arc(fx + p.x, fy + p.y - camY, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  // Menus sit on the bare shaft — no ledges or ball smearing through
  // the frosted overlay behind the copy.
  if (!menuUp) {
    // The draft.
    ctx.lineWidth = 1.5;
    for (const streak of world.streaks) {
      const sy = fy + streak.y - camY;
      ctx.strokeStyle = `rgba(255,255,255,${streak.a})`;
      ctx.beginPath();
      ctx.moveTo(fx + streak.x, sy);
      ctx.lineTo(fx + streak.x, sy + streak.len);
      ctx.stroke();
    }

    for (const bar of world.bars) {
      const sy = bar.y - camY;
      if (sy < -40 || sy > fh + 40) continue;
      drawLedge(ctx, world, bar, theme);
    }

    ctx.globalCompositeOperation = "lighter";
    drawTrail(ctx, world, theme);
    paintParticles();

    for (const s of world.shards) {
      const a = s.life / s.maxLife;
      ctx.save();
      ctx.translate(fx + s.x, fy + s.y - camY);
      ctx.rotate(s.rot);
      ctx.fillStyle = `rgba(255,255,255,${a * 0.9})`;
      ctx.fillRect(-s.len / 2, -1.4, s.len, 2.8);
      ctx.restore();
    }

    for (const ring of world.rings) {
      ctx.strokeStyle = rgba(theme.accent, (1 - ring.t) * 0.6);
      ctx.lineWidth = 3 - ring.t * 2;
      ctx.beginPath();
      ctx.arc(fx + ring.x, fy + ring.y - camY, ring.t * ring.max, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalCompositeOperation = "source-over";

    if (!world.dead) drawBall(ctx, world, theme, state);

    // Score popups float up from cleared ledges.
    ctx.font =
      '600 15px -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif';
    ctx.textAlign = "center";
    for (const pop of world.popups) {
      ctx.fillStyle = rgba(theme.accent, (1 - pop.t) * 0.95);
      ctx.fillText("+1", fx + pop.x, fy + pop.y - camY - pop.t * 30);
    }
  } else if (state === "over") {
    // The empty shaft, but the new-best confetti still gets to play.
    ctx.globalCompositeOperation = "lighter";
    paintParticles();
    ctx.globalCompositeOperation = "source-over";
  }

  // Vignette keeps the edges cinematic.
  const vig = ctx.createRadialGradient(
    fx + fw / 2,
    fy + fh / 2,
    Math.min(fw, fh) * 0.35,
    fx + fw / 2,
    fy + fh / 2,
    Math.max(fw, fh) * 0.75,
  );
  vig.addColorStop(0, "rgba(0,0,0,0)");
  vig.addColorStop(1, "rgba(0,0,0,0.34)");
  ctx.fillStyle = vig;
  ctx.fillRect(fx, fy, fw, fh);

  ctx.restore();
};
