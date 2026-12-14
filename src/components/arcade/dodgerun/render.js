/**
 * Dodgerun's renderer, assembled. The world is drawn onto an offscreen
 * buffer covering the whole viewport at logical pixels — track centered
 * between rail walls, environment on the shoulders — then blitted with
 * smoothing off. No frames, no letterboxing: the game IS the screen.
 *
 * The camera never parks: three incommensurate waves wander the anchor
 * through a wide band of the screen, and the gameplay offsets (surge,
 * hits, combos) ride on top. Drawing lives in render-env / entities /
 * menu; presentation state in render-fx. This module owns the view, the
 * camera and the composition.
 */

import { BASE_SPEED, FIELD_W, MAX_SPEED } from "./constants.js";
import { rgba, themeAt } from "./palette.js";
import {
  celebrateFx,
  createFx,
  ingestEvents,
  resetFx,
  updateFx,
} from "./render-fx.js";
import {
  drawRails,
  drawRoad,
  drawShoulders,
  drawSky,
  drawStars,
} from "./render-env.js";
import {
  drawCoin,
  drawFxLayer,
  drawObstacle,
  drawPower,
  drawRunner,
} from "./render-entities.js";
import { drawMenuScene } from "./render-menu.js";

export function createRenderer(canvas, sprites) {
  const ctx = canvas.getContext("2d");
  const buf = document.createElement("canvas");
  const bg = buf.getContext("2d");

  // Sane defaults so a bogus early viewport (hidden panes can report ~0)
  // never leaves a zero-height buffer feeding the loop or the spawner.
  const view = {
    vw: 0,
    vh: 0,
    scale: 1,
    bufW: FIELD_W,
    bufH: 560,
    trackX0: 0,
  };

  const fx = createFx();

  const stars = [];
  const seedStars = () => {
    stars.length = 0;
    const n = Math.max(60, Math.round(view.bufW * 0.16));
    for (let i = 0; i < n; i += 1) {
      stars.push({
        x: Math.random() * view.bufW,
        y: Math.random() * 1200,
        par: Math.random() < 0.55 ? 0.12 : 0.3,
        tw: 1 + Math.random() * 2.2,
        ph: Math.random() * 7,
        big: Math.random() < 0.16,
      });
    }
  };

  const resize = () => {
    const rawW = window.innerWidth;
    const rawH = window.innerHeight;
    if (rawW < 80 || rawH < 80) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(rawW * dpr);
    canvas.height = Math.round(rawH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    view.vw = rawW;
    view.vh = rawH;
    // Phones: the track spans the screen. Wide screens: size pixels off
    // the viewport height and let the environment own the shoulders.
    view.scale =
      rawW < 560 ? rawW / FIELD_W : Math.min(Math.max(rawH / 560, 1.2), 2.2);
    view.bufW = Math.ceil(rawW / view.scale);
    view.bufH = Math.ceil(rawH / view.scale);
    view.trackX0 = Math.round((view.bufW - FIELD_W) / 2);
    buf.width = view.bufW;
    buf.height = view.bufH;
    ctx.imageSmoothingEnabled = false;
    seedStars();
  };

  /* --- the living camera ------------------------------------------- */

  /** Three incommensurate waves wander the anchor through a wide band of
   *  the screen; the band's ceiling drops as the world speeds up so
   *  there's always road in view. */
  const anchorY = (world) => {
    const heat = Math.min(
      Math.max((world.speed - BASE_SPEED) / (MAX_SPEED - BASE_SPEED), 0),
      1,
    );
    const top = 0.26 + heat * 0.18;
    const bottom = 0.87;
    const n =
      0.5 +
      0.3 * Math.sin(world.t * 0.16 + 1.7) +
      0.14 * Math.sin(world.t * 0.37 + 0.4) +
      0.06 * Math.sin(world.t * 0.09 + 3.1);
    const frac = top + (bottom - top) * Math.min(Math.max(n, 0), 1);
    return Math.round(view.bufH * frac);
  };
  /** Track position → buffer y. */
  const toY = (world, p) => Math.round(anchorY(world) - (p - world.dist));

  /* --- blit + screen-space fx --------------------------------------- */

  const present = () => {
    const { vw, vh, scale, bufW, bufH } = view;
    let sx = 0;
    let sy = 0;
    if (fx.shake > 0) {
      const amp = fx.shake * 3;
      sx = Math.round((Math.random() * 2 - 1) * amp) * scale;
      sy = Math.round((Math.random() * 2 - 1) * amp) * scale;
    }
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, vw, vh);
    ctx.drawImage(buf, 0, 0, bufW, bufH, sx, sy, bufW * scale, bufH * scale);

    if (fx.flash > 0) {
      ctx.fillStyle = `rgba(255,60,60,${fx.flash * 0.18})`;
      ctx.fillRect(0, 0, vw, vh);
    }
    if (fx.goldFlash > 0) {
      ctx.fillStyle = `rgba(255,210,90,${fx.goldFlash * 0.1})`;
      ctx.fillRect(0, 0, vw, vh);
    }

    for (const c of fx.confetti) {
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(c.rot);
      ctx.globalAlpha = Math.min(c.life, 1);
      ctx.fillStyle = c.color;
      ctx.fillRect(-2, -1, 4, 2);
      ctx.restore();
    }

    const vig = ctx.createRadialGradient(
      vw / 2,
      vh / 2,
      Math.min(vw, vh) * 0.42,
      vw / 2,
      vh / 2,
      Math.max(vw, vh) * 0.74,
    );
    vig.addColorStop(0, "rgba(0,0,0,0)");
    vig.addColorStop(1, "rgba(0,0,0,0.4)");
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, vw, vh);
  };

  /* --- frames --------------------------------------------------------- */

  /** One full gameplay frame. */
  const draw = (world, humanId, uiState) => {
    const theme = themeAt(world.dist, world.danger ? 0.8 : 0);

    drawSky(bg, view, theme);
    drawStars(bg, view, stars, theme, world.dist, world.t);
    drawShoulders(bg, view, world, theme);

    bg.save();
    bg.translate(view.trackX0, 0);
    drawRoad(bg, { ...view, trackX0: 0 }, world);

    const entities = [];
    for (const ob of world.obstacles) entities.push([ob.p, 0, ob]);
    for (const c of world.coins) if (!c.taken) entities.push([c.p, 1, c]);
    for (const pw of world.powers) if (!pw.taken) entities.push([pw.p, 2, pw]);
    entities.sort((a, b) => b[0] - a[0]); // far (small y) first
    for (const [, kind, e] of entities) {
      if (kind === 0) drawObstacle(bg, sprites, view, world, e, toY);
      else if (kind === 1) drawCoin(bg, sprites, view, world, e, toY);
      else drawPower(bg, sprites, view, world, e, toY);
    }
    const runners = [...world.players]
      .filter((p) => p.alive)
      .sort((a, b) => b.off + b.surge - (a.off + a.surge));
    for (const pl of runners) {
      drawRunner(bg, sprites, fx, world, pl, humanId, uiState, toY);
    }
    drawFxLayer(bg, sprites, view, fx, world, toY);
    bg.restore();

    drawRails(bg, view, world, theme);

    if (world.danger) {
      const pulse = 0.1 + 0.08 * Math.sin(world.t * 6) + fx.dangerPulse * 0.16;
      const dg = bg.createLinearGradient(0, 0, 0, view.bufH);
      dg.addColorStop(0, `rgba(255,50,50,${pulse})`);
      dg.addColorStop(0.3, "rgba(255,50,50,0)");
      dg.addColorStop(0.7, "rgba(255,50,50,0)");
      dg.addColorStop(1, `rgba(255,50,50,${pulse})`);
      bg.fillStyle = dg;
      bg.fillRect(0, 0, view.bufW, view.bufH);
    }

    present();
  };

  /** The menu backdrop frame. */
  const drawMenu = (t) => {
    drawMenuScene(bg, view, stars, t);
    present();
  };

  return {
    view,
    fx,
    resize,
    ingest: (events, world, humanId) =>
      ingestEvents(fx, sprites, events, world, humanId),
    update: (dt) => updateFx(fx, view, dt),
    draw,
    drawMenu,
    celebrate: () => celebrateFx(fx, view),
    resetRun: () => resetFx(fx),
    seedStars,
  };
}
