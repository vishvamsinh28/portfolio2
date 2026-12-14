/**
 * The renderer: an internal pixel buffer sized to the window at an
 * integer (or, on small screens, fractional) scale, drawn back to front
 * — sky and parallax, tiles, props, pickups, enemies, players, shots,
 * effects, foreground, lighting, then the canvas HUD (boss bars,
 * banners, combo) — and blitted to the screen with smoothing off.
 */

import { TILE, VIEW_H } from "../core/constants.js";
import { clamp, damp } from "../core/math.js";
import { themeOf } from "../content/themes.js";
import { drawBackground, drawMenuBackdrop } from "./parallax.js";
import { drawTiles } from "./tiles-art.js";
import { createFx } from "./fx.js";
import {
  drawEnemy,
  drawGrenades,
  drawPickup,
  drawPlayer,
  drawProjectiles,
  drawProp,
  drawZones,
} from "./draw-entities.js";
import { FONT, makeCanvas, rgba } from "./sprites.js";
import { PLAYER_SKINS, drawHumanoid } from "./rig.js";

export function createRenderer(canvas) {
  const ctx = canvas.getContext("2d");
  const { c: buf, g: bg } = makeCanvas(480, 270);
  const { c: light } = makeCanvas(480, 270);
  const view = {
    vw: 0,
    vh: 0,
    scale: 1,
    bufW: 480,
    bufH: 270,
    offX: 0,
    offY: 0,
    dpr: 1,
    // Touch: the world draws this many game px higher so the player
    // rides above the thumb zone; below the level a dark bezel fills in.
    padY: 0,
  };
  const fx = createFx();
  const banners = [];
  const trails = new Map();
  const rcam = { x: 0, y: 0, w: 480, h: 270, snap: true };
  let time = 0;
  let menuT = 0;
  let viewport = null; // () => ({ w, h }): the surface's size (rotated on phones)

  const resize = () => {
    const vp = viewport?.() ?? { w: window.innerWidth, h: window.innerHeight };
    const rawW = vp.w;
    const rawH = vp.h;
    if (rawW < 80 || rawH < 80) return false;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(rawW * dpr);
    canvas.height = Math.round(rawH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    view.vw = rawW;
    view.vh = rawH;
    view.dpr = dpr;
    const s = rawH / VIEW_H;
    view.scale = s >= 2.5 ? Math.round(s) : Math.max(1, s);
    view.bufH = Math.ceil(rawH / view.scale);
    view.bufW = Math.min(720, Math.ceil(rawW / view.scale));
    view.offX = Math.round((rawW - view.bufW * view.scale) / 2);
    view.offY = 0;
    buf.width = view.bufW;
    buf.height = view.bufH;
    light.width = view.bufW;
    light.height = view.bufH;
    bg.imageSmoothingEnabled = false;
    rcam.w = view.bufW;
    rcam.h = view.bufH;
    return true;
  };

  /** Which camera to draw from: the shared one, or a per-client follow in warzone. */
  const cameraFor = (world, localId, dt) => {
    if (world.mode !== "warzone") {
      world.cam.w = view.bufW;
      world.cam.h = view.bufH;
      return world.cam;
    }
    const p = world.players.find((x) => x.id === localId) ?? world.players[0];
    if (!p) return rcam;
    const levelW = world.map.w * TILE;
    const levelH = world.map.h * TILE;
    const tx = clamp(
      p.x + p.w / 2 + p.facing * 30 - rcam.w / 2,
      0,
      Math.max(0, levelW - rcam.w),
    );
    const ty =
      levelH < rcam.h
        ? levelH - rcam.h
        : clamp(p.y + p.h - 12 - rcam.h * 0.6, 0, Math.max(0, levelH - rcam.h));
    if (rcam.snap) {
      rcam.x = tx;
      rcam.y = ty;
      rcam.snap = false;
    } else {
      rcam.x = damp(rcam.x, tx, 8, dt);
      rcam.y = damp(rcam.y, ty, 6, dt);
    }
    return rcam;
  };

  const ingest = (events, world, localId) => {
    fx.ingest(events, world, localId);
    for (const ev of events) {
      if (ev.type === "wave")
        banner(
          ev.more === false
            ? ""
            : `WAVE ${ev.n}${ev.of > 1 ? ` / ${ev.of}` : ""}`,
          "#ff6b6b",
          1.6,
          "INCOMING",
        );
      else if (ev.type === "waveClear" && !ev.more)
        banner("AREA CLEAR", "#43dd85", 1.4);
      else if (ev.type === "checkpoint")
        banner(
          "CHECKPOINT",
          ev.auto ? "#c8c8d8" : "#ffd23e",
          ev.auto ? 0.9 : 1.2,
          ev.auto ? "PROGRESS SAVED" : undefined,
        );
      else if (ev.type === "resumed")
        banner("RESUMED", "#7cf5ff", 1.8, "FROM YOUR LAST CHECKPOINT");
      else if (ev.type === "objective")
        banner(
          ev.optional ? "BONUS OBJECTIVE" : "OBJECTIVE",
          "#7cf5ff",
          1.8,
          ev.text,
        );
      else if (ev.type === "secret")
        banner("SECRET FOUND", "#c58bff", 1.6, `${ev.n} / ${ev.of}`);
      else if (ev.type === "bossStart")
        banner(ev.name, "#ff3a3a", 2.4, ev.mini ? "MINI-BOSS" : "WARNING");
      else if (ev.type === "bossDead")
        banner("TARGET DESTROYED", "#ffd23e", 2.4);
      else if (ev.type === "levelClear")
        banner(
          "MISSION COMPLETE",
          "#ffd23e",
          3,
          `${Math.floor(ev.time / 60)}:${String(Math.floor(ev.time % 60)).padStart(2, "0")}`,
        );
      else if (ev.type === "lifeLost")
        banner(
          `${ev.lives} ${ev.lives === 1 ? "LIFE" : "LIVES"} LEFT`,
          "#ff6b6b",
          1.4,
        );
      else if (ev.type === "weaponDry") banner("OUT OF AMMO", "#ffe38a", 1);
      else if (ev.type === "exitOpen")
        banner("EXTRACTION OPEN", "#43dd85", 1.6, "HEAD EAST");
      else if (ev.type === "elite") banner("ELITE", "#c58bff", 1.2);
      else if (ev.type === "event") banner(ev.title, "#ff7ad9", 2, ev.sub);
      else if (ev.type === "capture")
        banner(ev.text, ev.team === 2 ? "#ff6b35" : "#3a7aff", 1.4);
    }
  };

  function banner(text, color, dur, sub) {
    if (!text) return;
    banners.push({ text, color, dur, sub, life: 0 });
    if (banners.length > 3) banners.shift();
  }

  const update = (dt, world, localId) => {
    time += dt;
    const cam = world ? cameraFor(world, localId, dt) : rcam;
    fx.update(dt, world, cam);
    for (let i = banners.length - 1; i >= 0; i -= 1) {
      banners[i].life += dt;
      if (banners[i].life > banners[i].dur) banners.splice(i, 1);
    }
    if (world) {
      for (const p of world.players) {
        let tr = trails.get(p.id);
        if (!tr) {
          tr = [];
          trails.set(p.id, tr);
        }
        tr.push({
          x: p.x,
          y: p.y,
          facing: p.facing,
          anim: p.anim,
          t: p.animT,
          aim: p.aim,
        });
        if (tr.length > 8) tr.shift();
      }
    }
  };

  const draw = (world, localId, ui = {}) => {
    const cam = cameraFor(world, localId, 0);
    const st = fx.state;
    const shakeOn = ui.shake !== false;
    const padY = view.padY || 0;
    const cx = Math.round(cam.x + (shakeOn ? st.shakeX : 0));
    const cy = Math.round(cam.y + padY + (shakeOn ? st.shakeY : 0));
    const cv = { x: cx, y: cy, w: view.bufW, h: view.bufH };
    const g = bg;
    g.setTransform(1, 0, 0, 1, 0, 0);
    drawBackground(
      g,
      world.theme,
      padY ? { x: cam.x, y: cam.y + padY } : cam,
      view.bufW,
      view.bufH,
      time,
      world.groundY ?? world.map.h * TILE - 64,
    );
    g.save();
    g.translate(-cx, -cy);
    drawTiles(g, world, cv, time, "bg");
    drawZones(g, world, time);
    // Props behind actors.
    for (const pr of world.props)
      if (pr.x < cx + cv.w + 32 && pr.x + pr.w > cx - 32)
        drawProp(g, pr, world, time);
    drawTiles(g, world, cv, time, "main");
    world.pickups.forEach((pk) => {
      if (pk.x < cx + cv.w + 16 && pk.x + pk.w > cx - 16)
        drawPickup(g, pk, time);
    });
    // Dash afterimages.
    for (const gh of fx.ghosts) {
      const tr = trails.get(gh.pid);
      if (!tr) continue;
      const a = 1 - gh.life / gh.dur;
      g.globalAlpha = a * 0.5;
      for (let i = 0; i < tr.length; i += 3) {
        const s = tr[i];
        const p = world.players.find((x) => x.id === gh.pid);
        drawHumanoid(g, s.x, s.y, {
          skin: p
            ? world.mode === "warzone"
              ? p.team === 2
                ? "alpha"
                : "bravo"
              : PLAYER_SKINS[p.skin % PLAYER_SKINS.length]
            : "riko",
          anim: s.anim,
          t: s.t,
          facing: s.facing,
          aim: s.aim,
          flash: 1,
          flashColor: "#7cf5ff",
        });
      }
      g.globalAlpha = 1;
    }
    for (const e of world.enemies)
      if (
        e.x < cx + cv.w + 80 &&
        e.x + e.w > cx - 80 &&
        e.y < cy + cv.h + 80 &&
        e.y + e.h > cy - 80
      )
        drawEnemy(g, e, world, time);
    for (const p of world.players) drawPlayer(g, p, world, time, localId);
    drawGrenades(g, world, time);
    drawProjectiles(g, world, time);
    fx.drawFront(g, world, cv);
    drawTiles(g, world, cv, time, "fg");
    // Locked arena edges.
    if (cam.lock) {
      g.fillStyle = rgba("#ff3a3a", 0.25 + 0.15 * Math.sin(time * 6));
      g.fillRect(cam.lock.x0 - 3, cy, 3, cv.h);
      g.fillRect(cam.lock.x1, cy, 3, cv.h);
    }
    // Objective / exit marker when off-screen.
    drawMarkers(g, world, cv, localId);
    fx.drawFloaters(g);
    g.restore();
    fx.drawLighting(
      g,
      world,
      { x: cx, y: cy, w: cv.w, h: cv.h },
      view.bufW,
      view.bufH,
      light,
    );
    // The padded view can see past the level's bottom edge — cover that
    // strip with a bezel so it reads as frame, not missing world.
    if (padY > 0) {
      const voidH = cy + view.bufH - world.map.h * TILE;
      if (voidH > 0) {
        g.fillStyle = "#0d0a14";
        g.fillRect(0, view.bufH - voidH, view.bufW, voidH);
      }
    }
    // Screen flash, low-health vignette.
    if (st.flashScreen > 0 && ui.flash !== false) {
      g.fillStyle = rgba(st.flashColor, Math.min(0.6, st.flashScreen));
      g.fillRect(0, 0, view.bufW, view.bufH);
    }
    const me = world.players.find((p) => p.id === localId);
    if (me && !me.dead && me.hp / me.hpMax < 0.3) {
      const a = 0.25 + 0.15 * Math.sin(time * 5);
      const grad = g.createRadialGradient(
        view.bufW / 2,
        view.bufH / 2,
        view.bufH * 0.35,
        view.bufW / 2,
        view.bufH / 2,
        view.bufH * 0.8,
      );
      grad.addColorStop(0, "rgba(120,0,0,0)");
      grad.addColorStop(1, `rgba(120,0,0,${a})`);
      g.fillStyle = grad;
      g.fillRect(0, 0, view.bufW, view.bufH);
    }
    drawCanvasHud(g, world, localId, ui);
    present();
  };

  function drawMarkers(g, world, cv, localId) {
    const me = world.players.find((p) => p.id === localId) ?? world.players[0];
    if (!me) return;
    const mark = (x, y, color, label) => {
      if (x > cv.x + 8 && x < cv.x + cv.w - 8 && y > cv.y && y < cv.y + cv.h)
        return;
      const mx = clamp(x, cv.x + 10, cv.x + cv.w - 10);
      const my = clamp(y, cv.y + 24, cv.y + cv.h - 14);
      const dir = x < cv.x ? -1 : x > cv.x + cv.w ? 1 : 0;
      g.fillStyle = color;
      g.beginPath();
      if (dir !== 0) {
        g.moveTo(mx + dir * 5, my);
        g.lineTo(mx - dir * 3, my - 4);
        g.lineTo(mx - dir * 3, my + 4);
      } else {
        const vd = y < cv.y ? -1 : 1;
        g.moveTo(mx, my + vd * 5);
        g.lineTo(mx - 4, my - vd * 3);
        g.lineTo(mx + 4, my - vd * 3);
      }
      g.closePath();
      g.fill();
      if (label) {
        g.font = `5px ${FONT.family}`;
        g.textAlign = "center";
        g.fillText(label, mx, my + 12);
        g.textAlign = "left";
      }
    };
    if (
      world.exitOpen &&
      world.mode !== "warzone" &&
      world.exitX != null &&
      !world.cam.lock
    )
      mark(world.exitX, me.y, "#43dd85", "EXIT");
    for (const o of world.players)
      if (o !== me && !o.dead)
        mark(
          o.x + o.w / 2,
          o.y,
          o.downed ? "#ff6b6b" : "#7cf5ff",
          o.downed ? "DOWN" : o.name,
        );
    if (world.cam.lock)
      for (const e of world.enemies)
        if (e.wave && !e.dead && !e.dying)
          mark(e.x + e.w / 2, e.y + e.h / 2, "#ff6b6b");
    if (world.mode === "warzone")
      for (const pr of world.props)
        if (pr.capture)
          mark(
            pr.x + pr.w / 2,
            pr.y,
            pr.capture.owner === 2
              ? "#ff6b35"
              : pr.capture.owner === 3
                ? "#3a7aff"
                : "#c8c8d8",
            pr.label,
          );
  }

  function drawCanvasHud(g, world, localId, ui) {
    const W = view.bufW;
    const H = view.bufH;
    g.font = `7px ${FONT.family}`;
    // Boss bars.
    const bosses = [];
    if (world.boss && !world.boss.dead) bosses.push(world.boss);
    for (const b of world.bossBars)
      if (!b.dead && !bosses.includes(b)) bosses.push(b);
    world.bossBars = world.bossBars.filter((b) => !b.dead);
    let by = H - 22;
    for (const b of bosses) {
      const bw = Math.min(W - 60, 260);
      const bx = (W - bw) / 2;
      g.fillStyle = "#0d0a14";
      g.fillRect(bx - 2, by - 2, bw + 4, 10);
      g.fillStyle = "#3a1a1a";
      g.fillRect(bx, by, bw, 6);
      const frac = Math.max(0, b.hp / b.hpMax);
      g.fillStyle =
        b.invulnT > 0 ? "#c8c8d8" : frac < 0.25 ? "#ff3a3a" : "#ff6b35";
      g.fillRect(bx, by, Math.round(bw * frac), 6);
      if (b.phases) {
        g.fillStyle = "#0d0a14";
        for (let i = 1; i < b.phases.length; i += 1)
          g.fillRect(bx + Math.round(bw * b.phases[i].at) - 1, by, 1, 6);
      }
      g.fillStyle = "#ffffff";
      g.textAlign = "center";
      g.fillText(b.name ?? b.def?.name ?? "TARGET", W / 2, by - 5);
      g.textAlign = "left";
      by -= 22;
    }
    // Combo.
    if (world.combo >= 2 && world.comboT > 0) {
      const pulse = 1 + fx.state.comboPulse * 0.3;
      g.save();
      g.translate(W - 46, 46);
      g.scale(pulse, pulse);
      g.font = `12px ${FONT.family}`;
      g.textAlign = "center";
      g.fillStyle = "#0d0a14";
      g.fillText(`x${world.combo}`, 1, 1);
      g.fillStyle =
        world.combo >= 6 ? "#ff7ad9" : world.combo >= 4 ? "#ffd23e" : "#ffffff";
      g.fillText(`x${world.combo}`, 0, 0);
      g.restore();
      g.fillStyle = "#0d0a14";
      g.fillRect(W - 66, 52, 40, 4);
      g.fillStyle = "#ffd23e";
      g.fillRect(
        W - 65,
        53,
        Math.round(38 * (world.comboT / world.comboWindow)),
        2,
      );
      g.textAlign = "left";
    }
    // Banners.
    let ty = H * 0.28;
    for (const b of banners) {
      const t = b.life / b.dur;
      const a = t < 0.1 ? t / 0.1 : t > 0.8 ? (1 - t) / 0.2 : 1;
      g.globalAlpha = a;
      g.textAlign = "center";
      if (b.sub) {
        g.font = `6px ${FONT.family}`;
        g.fillStyle = "#0d0a14";
        g.fillText(b.sub, W / 2 + 1, ty - 11);
        g.fillStyle = "#c8c8d8";
        g.fillText(b.sub, W / 2, ty - 12);
      }
      g.font = `12px ${FONT.family}`;
      g.fillStyle = "#0d0a14";
      g.fillText(b.text, W / 2 + 2, ty + 2);
      g.fillStyle = b.color;
      g.fillText(b.text, W / 2, ty);
      ty += 26;
      g.globalAlpha = 1;
      g.textAlign = "left";
    }
    void localId;
    void ui;
  }

  function present() {
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = "#05060a";
    ctx.fillRect(0, 0, view.vw, view.vh);
    ctx.drawImage(
      buf,
      view.offX,
      view.offY,
      view.bufW * view.scale,
      view.bufH * view.scale,
    );
  }

  const drawMenu = (dt, themeId, opts = {}) => {
    menuT += dt;
    const g = bg;
    g.setTransform(1, 0, 0, 1, 0, 0);
    drawMenuBackdrop(g, themeId ?? "jungle", view.bufW, view.bufH, menuT);
    // A ground strip with the hero standing on it, for the title.
    const theme = themeOf(themeId ?? "jungle");
    const gy = view.bufH - 24;
    g.fillStyle = theme.tile.dark;
    g.fillRect(0, gy, view.bufW, 24);
    g.fillStyle = theme.tile.top;
    g.fillRect(0, gy, view.bufW, 2);
    if (opts.hero !== false) {
      const skin = opts.skin ?? "riko";
      drawHumanoid(g, view.bufW * 0.5 - 6 + (opts.heroX ?? 0), gy - 26, {
        skin,
        anim: "idle",
        t: menuT,
        facing: 1,
        aim: 0,
        gun: "rifle",
        gunColor: "#ffe38a",
      });
      if (opts.skin2)
        drawHumanoid(g, view.bufW * 0.5 + 14 + (opts.heroX ?? 0), gy - 26, {
          skin: opts.skin2,
          anim: "idle",
          t: menuT + 1,
          facing: -1,
          aim: 4,
          gun: "short",
          gunColor: "#ffd0a0",
        });
    }
    fx.update(dt, null, null);
    g.save();
    g.translate(0, 0);
    fx.drawFront(g, null, null);
    g.restore();
    g.fillStyle = rgba("#05060a", opts.dim ?? 0.35);
    g.fillRect(0, 0, view.bufW, view.bufH);
    present();
  };

  return {
    view,
    fx,
    resize,
    setViewport: (fn) => {
      viewport = fn;
    },
    ingest,
    update,
    draw,
    drawMenu,
    snapCamera: () => {
      rcam.snap = true;
    },
    reset: () => {
      fx.reset();
      banners.length = 0;
      trails.clear();
      rcam.snap = true;
    },
    celebrate: (world) => fx.celebrate(world.cam),
    buffer: buf,
  };
}
