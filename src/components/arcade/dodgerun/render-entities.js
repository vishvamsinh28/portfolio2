/**
 * Everything that lives ON the track: hazards, loot, power-ups, the
 * runners themselves, and the particle/popup layer. All functions take
 * the pixel-buffer context plus a toY(world, p) mapper from the camera.
 */

import { laserPhase, sliderX } from "./chunks.js";

export const drawObstacle = (bg, sprites, view, world, ob, toY) => {
  const y = toY(world, ob.p);
  if (y < -40 || y > view.bufH + 40) return;
  if (ob.kind === "crate") {
    bg.drawImage(sprites.crate(ob.w), Math.round(ob.x - ob.w / 2), y - 11);
  } else if (ob.kind === "spike") {
    bg.drawImage(sprites.spikes(ob.w), Math.round(ob.x - ob.w / 2), y - 7);
  } else if (ob.kind === "slider") {
    const x = sliderX(ob, world.t);
    bg.fillStyle = "rgba(120,128,190,0.28)";
    bg.fillRect(
      Math.round(ob.x0 - ob.amp - 27),
      y - 1,
      Math.round((ob.amp + 27) * 2),
      2,
    );
    bg.drawImage(sprites.slider(), Math.round(x - 27), y - 9);
    const lit = Math.sin(world.t * 9) > 0;
    bg.fillStyle = lit ? "#ff5d5d" : "#5b1620";
    bg.fillRect(Math.round(x - 2), y - 3, 4, 4);
    if (lit) {
      bg.fillStyle = "rgba(255,93,93,0.35)";
      bg.fillRect(Math.round(x - 4), y - 5, 8, 8);
    }
  } else if (ob.kind === "laser") {
    const ph = laserPhase(ob, world.t);
    const x0 = Math.round(ob.x - ob.w / 2);
    const x1 = Math.round(ob.x + ob.w / 2);
    bg.drawImage(sprites.emitter(), x0 - 4, y - 6);
    bg.drawImage(sprites.emitter(), x1 - 6, y - 6);
    if (ph.state === "warn") {
      const blink = Math.sin(ph.frac * 40) > 0 ? 0.42 : 0.16;
      bg.fillStyle = `rgba(255,93,93,${blink * (0.4 + ph.frac * 0.6)})`;
      bg.fillRect(x0 + 4, y - 1, x1 - x0 - 8, 2);
      bg.fillStyle = `rgba(255,150,120,${0.5 + ph.frac * 0.5})`;
      bg.fillRect(x0 - 2, y - 4, 6, 8); // emitters charge up
      bg.fillRect(x1 - 4, y - 4, 6, 8);
    } else if (ph.state === "on") {
      const flick = 0.82 + Math.sin(world.t * 60) * 0.18;
      bg.fillStyle = `rgba(255,93,93,${0.35 * flick})`;
      bg.fillRect(x0 + 2, y - 4, x1 - x0 - 4, 8);
      bg.fillStyle = `rgba(255,150,120,${0.85 * flick})`;
      bg.fillRect(x0 + 2, y - 2, x1 - x0 - 4, 4);
      bg.fillStyle = "#fff3ee";
      bg.fillRect(x0 + 2, y - 1, x1 - x0 - 4, 2);
    } else {
      // Idle: the lens glints so the trap reads before it arms.
      bg.fillStyle = "rgba(255,93,93,0.5)";
      bg.fillRect(x0 - 1, y - 1, 2, 2);
      bg.fillRect(x1 - 1, y - 1, 2, 2);
    }
  }
};

export const drawCoin = (bg, sprites, view, world, coin, toY) => {
  const y = toY(world, coin.p);
  if (y < -20 || y > view.bufH + 20) return;
  const frame = Math.floor(world.t * 8 + coin.id * 0.7) % 4;
  let img;
  if (coin.kind === "coin") img = sprites.coin(frame);
  else if (coin.kind === "gold") img = sprites.gold(frame);
  else if (coin.kind === "diamond") img = sprites.diamond();
  else img = sprites.star();
  const bob =
    coin.kind === "star" ? Math.round(Math.sin(world.t * 3 + coin.id) * 2) : 0;
  bg.drawImage(
    img,
    Math.round(coin.x - img.width / 2),
    y - Math.round(img.height / 2) + bob,
  );
  if (coin.kind === "star" && Math.floor(world.t * 5 + coin.id) % 3 === 0) {
    bg.fillStyle = "#fff";
    bg.fillRect(Math.round(coin.x + 5), y - 7, 1, 1);
  }
};

export const drawPower = (bg, sprites, view, world, pow, toY) => {
  const y = toY(world, pow.p);
  if (y < -24 || y > view.bufH + 24) return;
  const bob = Math.round(Math.sin(world.t * 2.6 + pow.id) * 2);
  const img = sprites.powerChip(pow.kind);
  const x = Math.round(pow.x - 8);
  const pulse = 0.5 + 0.5 * Math.sin(world.t * 4 + pow.id);
  bg.fillStyle = `rgba(255,255,255,${0.08 + pulse * 0.1})`;
  bg.fillRect(x - 2, y - 10 + bob, 20, 20);
  bg.drawImage(img, x, y - 8 + bob);
};

export const drawRunner = (bg, sprites, fx, world, pl, humanId, uiState, toY) => {
  const dipY = Math.round(fx.dips.get(pl.id)?.y ?? 0);
  // The engine's surge jumps on a hit; the sprite takes a violent but
  // continuous slide down the screen instead of teleporting.
  const shown = fx.surges.get(pl.id) ?? pl.surge;
  const eased = shown + (pl.surge - shown) * Math.min(1, fx.dt * 9);
  fx.surges.set(pl.id, eased);
  // Stride bob keeps the sprite alive even when x holds still.
  const stride = world.t * (8 + world.speed * 0.016);
  const frame = Math.floor(stride) % 4;
  const bob = frame % 2 === 0 ? 1 : 0;
  const y = toY(world, world.dist + pl.off + eased) + dipY + bob;
  const speedFrac = Math.min(Math.abs(pl.vx) / 250, 1);
  const img = sprites.runner(pl.color, frame);
  const x = Math.round(pl.x - 6);
  const ghost = pl.ghostT > 0;
  const blink = pl.inv > 0 && Math.floor(world.t * 14) % 2 === 0;

  bg.fillStyle = "rgba(0,0,0,0.4)";
  bg.fillRect(Math.round(pl.x - 4), y + 6 - dipY, 8, 2);

  bg.save();
  if (ghost) bg.globalAlpha = 0.45 + Math.sin(world.t * 6) * 0.1;
  else if (blink) bg.globalAlpha = 0.35;

  const lean = Math.round(speedFrac * 2) * Math.sign(pl.vx);
  if (lean !== 0) {
    bg.drawImage(img, 0, 0, 12, 8, x + lean, y - 8, 12, 8);
    bg.drawImage(img, 0, 8, 12, 7, x, y, 12, 7);
  } else {
    bg.drawImage(img, x, y - 8);
  }
  bg.restore();

  if (uiState === "game" && speedFrac > 0.55 && Math.floor(world.t * 30) % 2 === 0) {
    bg.fillStyle = "rgba(255,255,255,0.35)";
    bg.fillRect(Math.round(pl.x - Math.sign(pl.vx) * 8), y + 5, 2, 2);
  }

  if (pl.shield) {
    bg.strokeStyle = `rgba(79,215,255,${0.55 + Math.sin(world.t * 5) * 0.2})`;
    bg.lineWidth = 1;
    bg.strokeRect(x - 3.5, y - 11.5, 19, 19);
    bg.fillStyle = "rgba(79,215,255,0.4)";
    bg.fillRect(x - 3, y - 11, 4, 1);
  }
  if (pl.magnetT > 0 && pl.id === humanId) {
    const r = 26 + Math.sin(world.t * 3) * 2;
    bg.strokeStyle = "rgba(255,122,108,0.22)";
    bg.lineWidth = 1;
    bg.beginPath();
    bg.arc(pl.x, y - 1, r, 0, Math.PI * 2);
    bg.stroke();
  }
  // Rival marker: a chevron in their livery over each bot.
  if (pl.id !== humanId) {
    bg.fillStyle = pl.color.body;
    bg.fillRect(Math.round(pl.x - 2), y - 15, 4, 1);
    bg.fillRect(Math.round(pl.x - 1), y - 14, 2, 1);
  }
};

export const drawFxLayer = (bg, sprites, view, fx, world, toY) => {
  for (const pt of fx.particles) {
    const y = toY(world, pt.p);
    if (y < -10 || y > view.bufH + 10) continue;
    bg.globalAlpha = Math.min(pt.life / pt.maxLife, 1) * 0.95;
    bg.fillStyle = pt.color;
    bg.fillRect(Math.round(pt.x), y, pt.size, pt.size);
  }
  bg.globalAlpha = 1;
  for (const r of fx.rings) {
    const y = toY(world, r.p);
    bg.strokeStyle = r.color;
    bg.globalAlpha = (1 - r.t) * 0.8;
    bg.lineWidth = r.t < 0.3 ? 2 : 1;
    bg.beginPath();
    bg.arc(r.x, y, 4 + r.t * r.r1, 0, Math.PI * 2);
    bg.stroke();
  }
  bg.globalAlpha = 1;
  for (const pop of fx.popups) {
    const y = toY(world, pop.p) - Math.round(pop.t * 22);
    const scale = pop.big ? 2 : 1;
    const w = sprites.textWidth(pop.text) * scale;
    bg.save();
    bg.globalAlpha = pop.t > 0.7 ? (1 - pop.t) / 0.3 : 1;
    if (pop.big) {
      bg.translate(Math.round(pop.x - w / 2), y);
      bg.scale(2, 2);
      sprites.text(bg, pop.text, 0, 0, pop.color);
    } else {
      sprites.text(bg, pop.text, Math.round(pop.x - w / 2), y, pop.color);
    }
    bg.restore();
  }
};
