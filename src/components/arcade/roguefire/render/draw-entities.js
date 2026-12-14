/**
 * Drawing every kind of thing in the world: players and humanoid
 * enemies through the rig, machines and vehicles from sprite-defs,
 * props, pickups, projectiles, grenades and hazard zones. Hit flashes,
 * cloaks, burning, EMP sparks and health pips are handled here too.
 */

import { WEAPONS, GRENADES } from "../content/weapons.js";
import { DIRS } from "../core/constants.js";
import { GUN_CLASS, PLAYER_SKINS, drawHumanoid } from "./rig.js";
import * as S from "./sprite-defs.js";
import { FONT, blit, blitRot, flipped, rgba, silhouette } from "./sprites.js";

const barT = new WeakMap();

function hpBar(g, x, y, w, frac, color = "#43dd85") {
  g.fillStyle = "#0d0a14";
  g.fillRect(Math.round(x) - 1, Math.round(y) - 1, w + 2, 4);
  g.fillStyle = "#3a1a1a";
  g.fillRect(Math.round(x), Math.round(y), w, 2);
  g.fillStyle = color;
  g.fillRect(Math.round(x), Math.round(y), Math.round(w * Math.max(0, Math.min(1, frac))), 2);
}

function burningFx(g, e, time) {
  if (!(e.burnT > 0)) return;
  const n = Math.max(2, Math.round(e.w / 6));
  for (let i = 0; i < n; i += 1) {
    const ph = time * 14 + i * 1.7 + e.id;
    const fx = e.x + 2 + ((i * 7 + e.id * 3) % Math.max(1, e.w - 4));
    const fy = e.y + e.h - 6 - ((ph * 9) % (e.h - 4));
    g.fillStyle = Math.sin(ph) > 0 ? "#ff6b35" : "#ffd23e";
    g.fillRect(Math.round(fx), Math.round(fy), 2, 3);
  }
}

function empFx(g, e, time) {
  if (!(e.empT > 0)) return;
  for (let i = 0; i < 4; i += 1) {
    const a = time * 20 + i * 1.6;
    g.fillStyle = i % 2 ? "#7cf5ff" : "#ffffff";
    g.fillRect(Math.round(e.x + e.w / 2 + Math.cos(a) * e.w * 0.6), Math.round(e.y + e.h / 2 + Math.sin(a * 1.3) * e.h * 0.5), 2, 2);
  }
}

export function skinFor(p, world) {
  if (world.mode === "warzone") return p.team === 2 ? "alpha" : "bravo";
  return PLAYER_SKINS[p.skin % PLAYER_SKINS.length] ?? "riko";
}

export function drawPlayer(g, p, world, time, localId) {
  if (p.dead && p.respawnT < 0.3) return;
  const blink = p.inv > 0 && !p.dead && Math.floor(time * 24) % 3 === 0;
  if (blink && p.spawnProt <= 0) g.globalAlpha = 0.45;
  const w = WEAPONS[p.weapons[p.cur].id];
  drawHumanoid(g, p.x, p.y, {
    skin: skinFor(p, world),
    anim: p.dead ? "dead" : p.downed ? "downed" : p.anim,
    t: p.animT,
    facing: p.facing,
    aim: p.aim,
    gun: GUN_CLASS[w.id] ?? "rifle",
    gunColor: w.color,
    kick: p.kick,
    flash: p.flash,
  });
  g.globalAlpha = 1;
  burningFx(g, p, time);
  if (p.spawnProt > 0) {
    g.strokeStyle = rgba("#7cf5ff", 0.5 + 0.3 * Math.sin(time * 12));
    g.lineWidth = 1;
    g.strokeRect(p.x - 2.5, p.y - 2.5, p.w + 5, p.h + 5);
  }
  // Reload arc above the head.
  if (p.reloadT > 0 && !p.dead) {
    const f = 1 - p.reloadT / Math.max(0.01, p.reloadTotal);
    hpBar(g, p.x - 2, p.y - 7, p.w + 4, f, "#ffe38a");
  }
  if (p.charge > 0) {
    const f = Math.min(1, p.charge / (w.charge * 3));
    hpBar(g, p.x - 2, p.y - 7, p.w + 4, f, f > 0.66 ? "#ffffff" : "#fff3a0");
  }
  // Downed: bleed-out ring and the revive bar.
  if (p.downed) {
    const f = p.downT / 30;
    hpBar(g, p.x - 4, p.y - 8, p.w + 8, f, "#ff6b6b");
    if (p.reviveT > 0) hpBar(g, p.x - 4, p.y - 12, p.w + 8, p.reviveT / 2, "#43dd85");
    if (Math.floor(time * 4) % 2 === 0) {
      g.font = `6px ${FONT.family}`;
      g.fillStyle = "#ff6b6b";
      g.textAlign = "center";
      g.fillText("REVIVE", p.x + p.w / 2, p.y - 15);
      g.textAlign = "left";
    }
  }
  // Name tags for the others.
  if (p.id !== localId && !p.dead) {
    g.font = `5px ${FONT.family}`;
    g.textAlign = "center";
    g.fillStyle = "#0d0a14";
    g.fillText(p.name, p.x + p.w / 2 + 1, p.y - 4);
    g.fillStyle = world.mode === "warzone" && p.team !== world.localTeam ? "#ff6b6b" : "#7cf5ff";
    g.fillText(p.name, p.x + p.w / 2, p.y - 5);
    g.textAlign = "left";
    hpBar(g, p.x - 2, p.y - 3, p.w + 4, p.hp / p.hpMax, "#43dd85");
  }
}

const HUMANOID_ANIM = { idle: "idle", run: "run", aim: "idle", shoot: "idle", hit: "idle", stun: "crouch", patrol: "run" };

export function drawEnemy(g, e, world, time) {
  const def = e.def;
  if (e.spawnT > 0) {
    // Materialising: a flicker outline.
    if (Math.floor(time * 30) % 2 === 0) {
      g.strokeStyle = "#ffffff";
      g.lineWidth = 1;
      g.strokeRect(e.x + 0.5, e.y + 0.5, e.w - 1, e.h - 1);
    }
    return;
  }
  const dyingT = e.dying ? Math.max(0, e.deathT) : 0;
  if (e.dying && !def.big && Math.floor(time * 30) % 2 === 0 && e.deathT < 0.3) return; // flicker out
  let alpha = 1;
  if (e.dying && !def.big) alpha = Math.max(0.2, e.deathT / (def.deathT ?? 0.45));
  if (alpha < 1) g.globalAlpha = alpha;
  const sprite = def.sprite ?? "soldier";
  const flash = e.flash > 0;
  if (e.elite && !e.dying) {
    const pulse = 0.5 + 0.5 * Math.sin(time * 8);
    g.fillStyle = rgba("#c58bff", 0.18 + pulse * 0.15);
    g.fillRect(e.x - 3, e.y - 3, e.w + 6, e.h + 6);
  }
  if (sprite === "soldier") {
    const anim = e.dying ? "dead" : HUMANOID_ANIM[e.anim] ?? (e.moving ? "run" : "idle");
    drawHumanoid(g, e.x + (e.w - 12) / 2, e.y + (e.h - 26), {
      skin: def.variant ?? "rifle",
      anim,
      t: e.animT,
      facing: e.facing,
      aim: e.aim,
      gun: def.variant === "sniper" ? "long" : def.variant === "shotgun" || def.variant === "heavy" || def.variant === "flame" ? "fat" : def.variant === "grenadier" ? "short" : def.variant === "blade" || def.variant === "shield" || def.variant === "phantom" ? "short" : "rifle",
      gunColor: def.variant === "blade" || def.variant === "phantom" ? "#ff3a5a" : "#ff6b6b",
      flash: e.flash,
      cloak: e.cloak ?? 0,
      shield: e.shield && e.state !== "bash",
    });
    if (def.variant === "blade" || def.variant === "phantom") {
      // A blade held low.
      g.fillStyle = flash ? "#ffffff" : "#c8c8d8";
      g.fillRect(e.facing > 0 ? e.x + e.w : e.x - 8, e.y + 14, 8, 2);
    }
  } else if (sprite === "drone" || sprite === "rocketDrone") {
    const c = sprite === "drone" ? S.drone() : S.rocketDrone();
    const bob = Math.sin(time * 6 + e.id) * 1.5;
    blit(g, flash ? silhouette(c, "#ffffff") : c, e.x + (e.w - c.width) / 2, e.y + bob, e.facing < 0);
    // Rotor blur.
    g.fillStyle = rgba("#c8c8d8", 0.5);
    g.fillRect(e.x - 2, e.y - 2 + bob, e.w + 4, 1);
    if (e.state === "wind") {
      g.fillStyle = Math.floor(time * 12) % 2 ? "#ff3a3a" : "#ffffff";
      g.fillRect(e.x + e.w / 2 - 1, e.y - 4, 2, 2);
    }
  } else if (sprite === "robot") {
    const c = S.robot();
    blit(g, flash ? silhouette(c, "#ffffff") : c, e.x + (e.w - c.width) / 2, e.y + e.h - c.height + 1, e.facing < 0);
  } else if (sprite === "turret") {
    const base = S.turretBase();
    const barrel = S.turretBarrel();
    const cx = e.x + e.w / 2;
    const cy = e.y + 4;
    blitRot(g, flash ? silhouette(barrel, "#ffffff") : barrel, cx, cy, e.aimAngle ?? 0, 1, 1.5, false);
    blit(g, flash ? silhouette(base, "#ffffff") : base, e.x + (e.w - base.width) / 2, e.y + e.h - base.height + 1, false);
  } else if (sprite === "mech") {
    const c = S.mech();
    const step = e.moving ? Math.sin(time * 8) * 1.5 : 0;
    blit(g, flash ? silhouette(c, "#ffffff") : c, e.x + (e.w - c.width) / 2, e.y + e.h - c.height + 1 + step, e.facing < 0);
    if (e.state === "wind") {
      g.fillStyle = Math.floor(time * 12) % 2 ? "#ff3a3a" : "#ffd23e";
      g.fillRect(e.x + e.w / 2 - 2, e.y + 4, 4, 2);
    }
  } else if (sprite === "tank" || sprite === "apc") {
    const c = sprite === "tank" ? S.tank() : S.apc();
    blit(g, flash ? silhouette(c, "#ffffff") : c, e.x + (e.w - c.width) / 2, e.y + e.h - c.height + 1, e.facing < 0);
    if (e.state === "wind") {
      g.fillStyle = Math.floor(time * 12) % 2 ? "#ff3a3a" : "#ffd23e";
      g.fillRect(e.x + e.w / 2 - 3, e.y - 2, 6, 2);
    }
  } else if (sprite === "heli") {
    const c = S.heli(Math.floor(time * 30));
    const tilt = Math.max(-0.2, Math.min(0.2, e.vx / 600));
    blitRot(g, flash ? silhouette(c, "#ffffff") : c, e.x + e.w / 2, e.y + e.h / 2, e.facing < 0 ? -tilt : tilt, c.width / 2, c.height / 2, false);
    if (e.facing < 0) {
      // Cheap mirror: draw flipped over the rotated one for facing.
    }
  } else if (sprite === "colossus" || sprite === "warden" || sprite === "halftrack") {
    const c = sprite === "colossus" ? S.colossus() : sprite === "warden" ? S.warden() : S.halftrack();
    const shakeX = e.bstate === "wind" || e.state === "wind" ? Math.sin(time * 40) * 1 : 0;
    blit(g, flash ? silhouette(c, "#ffffff") : c, e.x + (e.w - c.width) / 2 + shakeX, e.y + e.h - c.height + 1, e.facing > 0 && sprite !== "warden");
    if (e.invulnT > 0) {
      g.strokeStyle = rgba("#ffffff", 0.4 + 0.3 * Math.sin(time * 20));
      g.lineWidth = 2;
      g.strokeRect(e.x - 3, e.y - 3, e.w + 6, e.h + 6);
    }
  } else {
    g.fillStyle = flash ? "#ffffff" : "#8a8a9a";
    g.fillRect(e.x, e.y, e.w, e.h);
  }
  // Parts: destructible sub-targets.
  if (e.parts) {
    for (const part of e.parts) {
      part.flash = Math.max(0, (part.flash ?? 0) - 1 / 60);
      const px = e.x + part.ox;
      const py = e.y + part.oy;
      if (part.dead) {
        g.fillStyle = "#1a1418";
        g.fillRect(px + 2, py + 2, part.w - 4, part.h - 4);
        if (Math.floor(time * 10 + part.ox) % 3 === 0) {
          g.fillStyle = "#ff6b35";
          g.fillRect(px + part.w / 2 - 1, py + part.h / 2 - 2, 2, 2);
        }
        continue;
      }
      if (part.flash > 0) {
        g.fillStyle = rgba("#ffffff", 0.7);
        g.fillRect(px, py, part.w, part.h);
      } else if (e.armoredWhileParts || part.mult > 1) {
        // Weak point indicator: a pulsing frame.
        g.strokeStyle = rgba(part.mult > 1 ? "#ffd23e" : "#ff6b6b", 0.35 + 0.35 * Math.sin(time * 6 + part.ox));
        g.lineWidth = 1;
        g.strokeRect(px + 0.5, py + 0.5, part.w - 1, part.h - 1);
      }
      if (part.hp < part.hpMax) hpBar(g, px, py - 4, part.w, part.hp / part.hpMax, "#ffd23e");
    }
  }
  g.globalAlpha = 1;
  burningFx(g, e, time);
  empFx(g, e, time);
  // Health pips for hurt enemies; big ones always.
  let t = barT.get(e) ?? 0;
  if (flash) t = 2;
  else t = Math.max(0, t - 1 / 60);
  barT.set(e, t);
  if (!e.dying && !e.boss && !e.miniboss && (t > 0 || def.big) && e.hp < e.hpMax) {
    hpBar(g, e.x, e.y - 5, e.w, e.hp / e.hpMax, e.elite ? "#c58bff" : "#ff6b6b");
  }
  void dyingT;
}

export function drawProp(g, pr, world, time) {
  const t = pr.type;
  if (pr.dead) {
    // A scorch mark where it stood.
    g.fillStyle = rgba("#0d0a14", 0.5 * (1 - pr.t / 1.2));
    g.fillRect(pr.x - 2, pr.y + pr.h - 3, pr.w + 4, 3);
    return;
  }
  const flash = pr.flash > 0;
  const art = S.propSprite(t);
  if (art && !["door", "blastdoor", "gate"].includes(t)) {
    if (t === "checkpoint" && pr.used) {
      const lit = S.propSprite(t, { Y: "#43dd85", S: "lit" });
      blit(g, lit, pr.x + (pr.w - lit.width) / 2, pr.y + pr.h - lit.height + 1);
    } else if (t === "flag" && pr.capture?.owner != null) {
      const col = pr.capture.owner === 2 ? "#ff6b35" : "#3a7aff";
      const f = S.propSprite(t, { Y: col, S: `team${pr.capture.owner}` });
      blit(g, f, pr.x + (pr.w - f.width) / 2, pr.y + pr.h - f.height + 1);
    } else blit(g, flash ? silhouette(art, "#ffffff") : art, pr.x + (pr.w - art.width) / 2, pr.y + pr.h - art.height + 1);
    if (t === "flag" && pr.capture && pr.capture.progress > 0 && pr.capture.progress < 1) hpBar(g, pr.x - 4, pr.y - 6, pr.w + 8, pr.capture.progress, pr.capture.team === 2 ? "#ff6b35" : "#3a7aff");
    if (t === "switch" && pr.used) {
      g.fillStyle = "#43dd85";
      g.fillRect(pr.x + 3, pr.y + 2, pr.w - 6, 2);
    }
    return;
  }
  const colors = colorsFor(t, world);
  if (t === "exit") {
    g.fillStyle = "#1c1c26";
    g.fillRect(pr.x, pr.y, pr.w, pr.h);
    g.fillStyle = world.exitOpen ? "#43dd85" : "#ff3a3a";
    g.fillRect(pr.x + 2, pr.y + 2, pr.w - 4, 3);
    g.fillStyle = world.exitOpen ? rgba("#43dd85", 0.35 + 0.2 * Math.sin(time * 4)) : "#0d0a14";
    g.fillRect(pr.x + 4, pr.y + 7, pr.w - 8, pr.h - 9);
    if (world.exitOpen) {
      g.fillStyle = "#ffffff";
      const ax = pr.x + pr.w / 2 + Math.sin(time * 6) * 2;
      g.fillRect(ax - 4, pr.y + pr.h / 2 - 1, 8, 2);
      g.fillRect(ax + 2, pr.y + pr.h / 2 - 3, 2, 6);
    }
    return;
  }
  if (t === "laserGate") {
    g.fillStyle = "#3a3a44";
    g.fillRect(pr.x, pr.y - 2, pr.w, 4);
    g.fillRect(pr.x, pr.y + pr.h - 2, pr.w, 4);
    if (pr.on) {
      g.fillStyle = Math.floor(time * 20) % 2 ? "#ff2f7a" : "#ff8ab8";
      g.fillRect(pr.x + pr.w / 2 - 1, pr.y, 2, pr.h);
      g.fillStyle = rgba("#ff2f7a", 0.3);
      g.fillRect(pr.x + pr.w / 2 - 3, pr.y, 6, pr.h);
    } else {
      const cycle = pr.onT + pr.offT;
      const ph = (pr.t + pr.phase) % cycle;
      if (cycle - ph < 0.3 && Math.floor(time * 16) % 2) {
        g.fillStyle = rgba("#ff2f7a", 0.4);
        g.fillRect(pr.x + pr.w / 2 - 1, pr.y, 2, pr.h);
      }
    }
    return;
  }
  if (t === "cart") {
    g.fillStyle = "#3a3a44";
    g.fillRect(pr.x, pr.y, pr.w, pr.h);
    g.fillStyle = "#8a6a3a";
    g.fillRect(pr.x + 2, pr.y - 6, pr.w - 4, 8);
    g.fillStyle = "#0d0a14";
    g.fillRect(pr.x + 4, pr.y + pr.h - 2, 6, 4);
    g.fillRect(pr.x + pr.w - 10, pr.y + pr.h - 2, 6, 4);
    return;
  }
  if (t === "pad") {
    const on = (pr.cd ?? 0) <= 0;
    g.fillStyle = "#2c2c38";
    g.fillRect(pr.x, pr.y, pr.w, pr.h);
    g.fillStyle = on ? rgba("#7cf5ff", 0.5 + 0.3 * Math.sin(time * 6)) : "#3a3a44";
    g.fillRect(pr.x + 2, pr.y + 1, pr.w - 4, 2);
    if (on) {
      g.fillStyle = rgba("#7cf5ff", 0.15);
      g.fillRect(pr.x + 2, pr.y - 24, pr.w - 4, 24);
    }
    return;
  }
  if (t === "siren") {
    g.fillStyle = "#3a3a44";
    g.fillRect(pr.x + 4, pr.y + 6, pr.w - 8, pr.h - 6);
    g.fillStyle = Math.floor(time * 6) % 2 ? "#ff3a3a" : "#ffb347";
    g.fillRect(pr.x, pr.y, pr.w, 6);
    g.fillStyle = rgba("#ff3a3a", 0.2 + 0.15 * Math.sin(time * 12));
    g.fillRect(pr.x - 6, pr.y - 4, pr.w + 12, 12);
    return;
  }
  if (t === "fan") {
    g.fillStyle = "#3a3a44";
    g.fillRect(pr.x, pr.y, pr.w, pr.h);
    g.fillStyle = "#8a8a9a";
    const ph = (time * 10) % 1;
    for (let i = 0; i < 3; i += 1) g.fillRect(pr.x + 3 + ((i * 10 + ph * 10) % (pr.w - 6)), pr.y + 2, 4, pr.h - 4);
    g.fillStyle = rgba("#c8c8d8", 0.25);
    for (let i = 0; i < 4; i += 1) g.fillRect(pr.x + 4 + i * 8, pr.y - 20 - ((time * 90 + i * 17) % 120), 2, 6);
    return;
  }
  const box = S.boxProp(t === "blastdoor" || t === "gate" ? "door" : t, pr.w, pr.h, colors);
  if (t === "gate" && pr.opened) return;
  blit(g, flash ? silhouette(box, "#ffffff") : box, pr.x - 1, pr.y - 1);
  if (pr.def.collapsing && pr.stood > 0.3 && !pr.falling && Math.floor(time * 16) % 2) {
    g.fillStyle = rgba("#ff6b35", 0.5);
    g.fillRect(pr.x, pr.y, pr.w, 2);
  }
  if (pr.def.elevator && !pr.active) {
    g.fillStyle = Math.floor(time * 3) % 2 ? "#ffd23e" : "#ffffff";
    g.fillRect(pr.x + pr.w / 2 - 1, pr.y - 6, 2, 2);
  }
  if (pr.destructible && pr.hp < pr.hpMax && pr.hpMax >= 60) hpBar(g, pr.x, pr.y - 5, pr.w, pr.hp / pr.hpMax, "#ffb347");
}

function colorsFor(type, world) {
  const dark = "#2c2c38";
  switch (type) {
    case "door":
    case "blastdoor":
    case "gate":
      return ["#4a4a5a", type === "blastdoor" ? "#3a2a2a" : "#5a5a6e", "#8a8a9a"];
    case "platform":
    case "elevator":
    case "bridge":
      return type === "bridge" ? ["#5a4a2a", "#8a6a3a", "#a08050"] : ["#4a4a5a", "#2c2c38", "#8a8a9a"];
    case "crusher":
      return ["#4a4a5a", "#2c2c38", "#8a8a9a"];
    case "radar":
    case "antenna":
      return ["#5a5a6e", "#3a3a44", "#8a8a9a"];
    case "wreck":
      return ["#3a3a44", "#5a4a3a", "#6a5a4a"];
    case "cover":
      return ["#4a4a5a", "#3a3a44", "#6a6a7a"];
    case "terminal":
      return ["#3a3a44", "#1c1c26", "#7cf5ff"];
    case "equipment":
    case "turretBase":
      return ["#4a4a5a", "#3a3a44", "#ff6b6b"];
    case "rock":
      return ["#6a5a5a", "#4a3a3a", dark];
    case "tree":
      return ["#4a3a2a", "#2e5a2e", "#4a8a3a"];
    default:
      return ["#4a4a5a", "#2c2c38", "#8a8a9a"];
  }
  void world;
}

export function drawPickup(g, pk, time) {
  if (pk.life !== Infinity && pk.life - pk.t < 3 && Math.floor(time * 8) % 2 === 0) return;
  const bob = pk.placed || pk.onGround ? Math.sin(time * 3 + pk.bob) * 1.5 : 0;
  const c = pk.kind === "weapon" ? S.pickupSprite("weapon", WEAPONS[pk.wid]?.color) : S.pickupSprite(pk.kind);
  blit(g, c, pk.x + (pk.w - c.width) / 2, pk.y + pk.h - c.height + 1 + bob - 2);
  if (pk.kind === "weapon" || pk.kind === "intel" || pk.kind === "boon") {
    g.fillStyle = rgba("#ffffff", 0.15 + 0.1 * Math.sin(time * 5));
    g.fillRect(pk.x - 3, pk.y - 3 + bob, pk.w + 6, pk.h + 6);
    if (pk.kind === "weapon") {
      g.font = `5px ${FONT.family}`;
      g.textAlign = "center";
      g.fillStyle = "#ffe38a";
      g.fillText((WEAPONS[pk.wid]?.short ?? "?").toUpperCase(), pk.x + pk.w / 2, pk.y - 5 + bob);
      g.textAlign = "left";
    }
  }
}

export function drawProjectiles(g, world, time) {
  world.projectiles.forEach((b) => {
    const ang = Math.atan2(b.vy, b.vx);
    if (b.kind === "flame") {
      const t = b.age / b.life;
      g.globalAlpha = 0.85 * (1 - t);
      g.fillStyle = t < 0.3 ? "#fff3a0" : t < 0.6 ? "#ffb347" : "#ff6b35";
      const s = b.size + t * 8;
      g.fillRect(Math.round(b.x - s / 2), Math.round(b.y - s / 2), Math.round(s), Math.round(s));
      g.globalAlpha = 1;
      return;
    }
    if (b.kind === "beam") {
      g.strokeStyle = rgba(b.color, 0.5);
      g.lineWidth = b.size;
      g.beginPath();
      g.moveTo(b.px - b.vx * 0.02, b.py - b.vy * 0.02);
      g.lineTo(b.x, b.y);
      g.stroke();
      g.strokeStyle = "#ffffff";
      g.lineWidth = Math.max(1, b.size / 3);
      g.stroke();
      return;
    }
    if (b.kind === "orb") {
      const pulse = 1 + 0.2 * Math.sin(time * 18);
      g.fillStyle = rgba(b.color, 0.35);
      g.beginPath();
      g.arc(b.x, b.y, 14 * pulse, 0, Math.PI * 2);
      g.fill();
      const c = S.bulletSprite("orb", b.color, b.size);
      blit(g, c, b.x - c.width / 2, b.y - c.height / 2);
      return;
    }
    // Trail.
    if (b.kind !== "rocket") {
      g.strokeStyle = rgba(b.color, 0.35);
      g.lineWidth = Math.max(1, b.size - 1);
      g.beginPath();
      g.moveTo(b.x - b.vx * 0.018, b.y - b.vy * 0.018);
      g.lineTo(b.x, b.y);
      g.stroke();
    }
    const c = S.bulletSprite(b.kind, b.color, b.size);
    blitRot(g, c, b.x, b.y, ang, c.width - 2, c.height / 2);
  });
}

export function drawGrenades(g, world, time) {
  world.grenades.forEach((gr) => {
    const def = GRENADES[gr.type] ?? GRENADES.frag;
    const c = S.grenadeSprite(gr.fuse < 0.3 && Math.floor(time * 20) % 2 ? "#ff3a3a" : def.color);
    blitRot(g, c, gr.x + 3, gr.y + 3, gr.spin, c.width / 2, c.height / 2);
  });
}

export function drawZones(g, world, time) {
  for (const z of world.zones) {
    if (z.kind === "fire") {
      const a = Math.min(1, (z.life - z.t) / 0.6);
      for (let x = z.x; x < z.x + z.w; x += 5) {
        const h = 4 + Math.abs(Math.sin(time * 9 + x * 0.7)) * 8;
        g.fillStyle = rgba(Math.sin(time * 13 + x) > 0 ? "#ff6b35" : "#ffb347", 0.8 * a);
        g.fillRect(Math.round(x), Math.round(z.y + z.h - h), 3, Math.round(h));
      }
    } else if (z.kind === "acid") {
      g.fillStyle = rgba("#9bff6a", 0.4);
      g.fillRect(z.x, z.y, z.w, z.h);
    }
  }
}

export { DIRS, flipped };
