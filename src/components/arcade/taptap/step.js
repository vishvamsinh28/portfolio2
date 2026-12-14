/**
 * The physics substep: hop gravity with apex hang-time, wall bounces,
 * the easing camera and the rising draft, ledge scoring and the
 * collision that ends a run. Called at 120Hz from the game loop.
 */

import {
  BALL_R,
  BAR_T,
  FORGIVE,
  G_APEX,
  G_FALL,
  G_RISE,
  MAX_FALL,
  targetRise,
} from "./config";
import { barSpans, gapCenter, spawnBars } from "./bars";
import { sparks } from "./world";

const gravityFor = (vy) => (vy < -150 ? G_RISE : vy < 150 ? G_APEX : G_FALL);

/**
 * One substep. deps: { diff, sfx, onScore(score), onDie() }.
 * onDie owns the drama (shatter visuals, sound, vibration).
 */
export const step = (world, dt, { diff, sfx, onScore, onDie }) => {
  const { ball } = world;
  ball.vy = Math.min(ball.vy + gravityFor(ball.vy) * dt, MAX_FALL);
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;

  if (ball.x < BALL_R) {
    ball.x = BALL_R;
    ball.vx = Math.abs(ball.vx) * 0.58;
    sparks(world, ball.x - BALL_R + 2, ball.y, 1);
    sfx.bounce();
  } else if (ball.x > world.fw - BALL_R) {
    ball.x = world.fw - BALL_R;
    ball.vx = -Math.abs(ball.vx) * 0.58;
    sparks(world, ball.x + BALL_R - 2, ball.y, -1);
    sfx.bounce();
  }

  // Camera: eases up toward the ball, never down; the draft adds on top.
  const camTarget = ball.y - world.fh * 0.42;
  if (camTarget < world.camY) {
    world.camY += (camTarget - world.camY) * Math.min(1, dt * 12);
  }
  world.rise +=
    (targetRise(world.score, diff) - world.rise) * Math.min(1, dt * 2);
  world.camY -= world.rise * dt;
  spawnBars(world, diff);

  for (const bar of world.bars) {
    if (!bar.passed && ball.y < bar.y - BAR_T) {
      bar.passed = true;
      bar.flash = 1;
      world.score += 1;
      onScore(world.score);
      world.popups.push({ x: gapCenter(world, bar), y: bar.y - 14, t: 0 });
      if (world.score % 10 === 0) {
        world.milestoneT = 1;
        sfx.milestone();
      } else {
        sfx.score(world.score);
      }
    }
    if (Math.abs(bar.y - ball.y) > BAR_T + BALL_R + 4) continue;
    for (const [x0, x1] of barSpans(world, bar)) {
      const nearX = Math.min(Math.max(ball.x, x0 + FORGIVE), x1 - FORGIVE);
      const nearY = Math.min(
        Math.max(ball.y, bar.y - BAR_T / 2 + FORGIVE),
        bar.y + BAR_T / 2 - FORGIVE,
      );
      const dx = ball.x - nearX;
      const dy = ball.y - nearY;
      if (dx * dx + dy * dy < BALL_R * BALL_R) {
        onDie();
        return;
      }
    }
  }

  if (ball.y - world.camY > world.fh + 70) onDie();
};
