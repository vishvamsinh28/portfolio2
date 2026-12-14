/**
 * The player controller — where the game feel lives. Coyote time, jump
 * buffering, variable jump height, crouch, slide, dash, eight-way aim,
 * melee, grenades, i-frames, knockback and revives, all on a fixed tick
 * so a networked copy predicts exactly what the host will decide.
 */

import {
  AIM, AIR_ACC, BASE_HP, COYOTE, CROUCH_SPEED, DASH_CD, DASH_SPEED, DASH_T, DIRS, DOWNED_T, DROP_T,
  DT, GRAVITY, GROUND_ACC, GRENADE_CD, HURT_INV, JUMP_BUFFER, JUMP_CUT, JUMP_V, MAX_FALL, MELEE_CD,
  MELEE_DMG, MELEE_RANGE, MELEE_T, PLAYER_CROUCH_H, PLAYER_H, PLAYER_W, RESPAWN_T, REVIVE_RANGE,
  REVIVE_T, RUN_SPEED, SLIDE_SPEED, SLIDE_T, T, TEAM, TILE,
} from "../core/constants.js";
import { approach, clamp, cx, cy, dist, overlaps } from "../core/math.js";
import { GRENADES, makeSlot } from "../content/weapons.js";
import { EMPTY_INPUT } from "./input.js";
import { conveyorPush, hazardUnder, moveX, moveY, solidAt } from "./tiles.js";
import { hurt } from "./damage.js";
import { meleeSweep } from "./projectiles.js";
import { throwGrenade } from "./grenades.js";
import { currentWeapon, stepWeapon } from "./weapons.js";
import { landOnPlatforms, applyRide } from "./props.js";

/** Default modifiers — the upgrade hub raises these. */
export const BASE_MODS = Object.freeze({
  hpMax: BASE_HP, armorMax: 0, speed: 1, jump: 1, dmg: 1, reload: 1, mag: 1, crit: 0, steady: 1,
  dashCharges: 1, dashCd: 1, dashIframes: false, dashDamage: false, doubleJump: false,
  grenadeCap: 3, grenadeArea: 1, grenadeDmg: 1, secondWind: false, scrapMul: 1, explosiveResist: false,
  magnet: false, slideKick: false, adrenaline: false, hitRun: false, ammoBelt: 1, executioner: false,
  airControl: 1, pierce: false, blast: 1, lives: 0, armorRegen: false,
});

export function createPlayer(spec) {
  const mods = { ...BASE_MODS, ...(spec.mods || {}) };
  const loadout = spec.loadout || { weapons: ["rifle", "smg"], grenade: "frag" };
  const p = {
    id: spec.id ?? 0,
    slot: spec.slot ?? 0,
    kind: "player",
    team: spec.team ?? TEAM.PLAYERS,
    name: spec.name || "Ember",
    skin: spec.skin ?? 0,
    bot: !!spec.bot,
    x: spec.x ?? 40,
    y: spec.y ?? 0,
    w: PLAYER_W,
    h: PLAYER_H,
    vx: 0,
    vy: 0,
    facing: 1,
    aim: AIM.R,
    lastAim: AIM.R,
    onGround: false,
    groundTile: 0,
    coyote: 0,
    jumpBuf: 0,
    jumpT: 0,
    jumpCut: false,
    jumps: 0,
    airDashed: false,
    crouch: false,
    slideT: 0,
    slideDir: 1,
    dashT: 0,
    dashDir: 1,
    dashCd: 0,
    dashCharges: mods.dashCharges,
    dropT: 0,
    meleeT: 0,
    meleeCd: 0,
    meleeHit: false,
    grenades: mods.grenadeCap,
    grenadeType: loadout.grenade || "frag",
    grenadeCd: 0,
    hp: mods.hpMax,
    hpMax: mods.hpMax,
    armor: mods.armorMax,
    armorMax: mods.armorMax,
    armorRegenT: 0,
    armorHitT: 0,
    inv: 0,
    hurtInv: HURT_INV,
    hurtT: 0,
    flash: 0,
    burnT: 0,
    burnTick: 0,
    stunT: 0,
    dead: false,
    deaths: 0,
    downed: false,
    downT: 0,
    reviveT: 0,
    reviving: null,
    respawnT: 0,
    lives: spec.lives ?? 3,
    secondWind: mods.secondWind,
    weapons: [makeSlot(loadout.weapons[0] || "rifle"), makeSlot(loadout.weapons[1] || loadout.weapons[0] || "smg")],
    cur: 0,
    fireCd: 0,
    reloadT: 0,
    reloadTotal: 1,
    swapT: 0,
    charge: 0,
    bloom: 0,
    kick: 0,
    shotT: 0,
    hitRunT: 0,
    score: 0,
    kills: 0,
    deathsMatch: 0,
    captures: 0,
    assists: 0,
    mods,
    wmods: spec.wmods ?? null,
    prevIn: EMPTY_INPUT,
    anim: "idle",
    animT: 0,
    ride: null,
    ridePrev: null,
    lastCheckpoint: 0,
    spawnProt: 0,
    godMode: false,
    stateSeq: 0,
  };
  return p;
}

const edgesOf = (inp, prev) => ({
  jump: inp.jump && !prev.jump,
  fire: inp.fire && !prev.fire,
  dash: inp.dash && !prev.dash,
  gren: inp.gren && !prev.gren,
  melee: inp.melee && !prev.melee,
  reload: inp.reload && !prev.reload,
  swap: inp.swap && !prev.swap,
  act: inp.act && !prev.act,
  down: inp.my > 0 && prev.my <= 0,
});

function aimFrom(p, inp) {
  const mx = inp.lock ? inp.mx || 0 : inp.mx;
  if (inp.my < 0) return mx > 0 ? AIM.UR : mx < 0 ? AIM.UL : AIM.U;
  if (inp.my > 0 && !p.onGround) return mx > 0 ? AIM.DR : mx < 0 ? AIM.DL : AIM.D;
  if (inp.my > 0 && inp.lock) return p.facing > 0 ? AIM.DR : AIM.DL;
  return p.facing > 0 ? AIM.R : AIM.L;
}

function setCrouch(world, p, want) {
  if (want && !p.crouch) {
    p.crouch = true;
    p.y += PLAYER_H - PLAYER_CROUCH_H;
    p.h = PLAYER_CROUCH_H;
  } else if (!want && p.crouch) {
    // Stand only if there is headroom.
    const ny = p.y - (PLAYER_H - PLAYER_CROUCH_H);
    const x0 = Math.floor((p.x + 1) / TILE);
    const x1 = Math.floor((p.x + p.w - 1) / TILE);
    const ty = Math.floor(ny / TILE);
    for (let tx = x0; tx <= x1; tx += 1) if (solidAt(world.map, tx, ty)) return;
    p.crouch = false;
    p.y = ny;
    p.h = PLAYER_H;
  }
}

export function stepPlayer(world, p, inp) {
  const prev = p.prevIn;
  const edge = edgesOf(inp, prev);
  p.prevIn = inp;
  const mods = p.mods;

  // Timers.
  p.inv = Math.max(0, p.inv - DT);
  p.flash = Math.max(0, p.flash - DT);
  p.hurtT = Math.max(0, p.hurtT - DT);
  p.spawnProt = Math.max(0, p.spawnProt - DT);
  p.armorHitT = Math.max(0, p.armorHitT - DT);
  p.hitRunT = Math.max(0, p.hitRunT - DT);
  p.grenadeCd = Math.max(0, p.grenadeCd - DT);
  p.meleeCd = Math.max(0, p.meleeCd - DT);
  p.stunT = Math.max(0, p.stunT - DT);
  p.animT += DT;
  if (p.spawnProt > 0) p.inv = Math.max(p.inv, DT * 2);

  if (p.dead) {
    p.respawnT -= DT;
    return;
  }

  // Burning.
  if (p.burnT > 0) {
    p.burnT -= DT;
    p.burnTick -= DT;
    if (p.burnTick <= 0) {
      p.burnTick = 0.5;
      hurt(world, p, 4, { kind: "burn", x: cx(p), y: p.y });
    }
  }
  // Armour regenerates after a quiet spell.
  if (p.armorMax > 0 && p.armor < p.armorMax) {
    p.armorRegenT -= DT;
    if (p.armorRegenT <= 0) p.armor = Math.min(p.armorMax, p.armor + p.armorMax * 0.35 * DT);
  }

  if (p.downed) {
    stepDowned(world, p, inp, edge);
    return;
  }

  const dashing = p.dashT > 0;
  const sliding = p.slideT > 0;
  const stunned = p.stunT > 0;

  // Facing and aim.
  if (!dashing && !sliding && !stunned && inp.mx !== 0) p.facing = inp.mx;
  p.aim = aimFrom(p, inp);
  if (inp.lock && inp.mx === 0 && inp.my === 0) p.aim = p.facing > 0 ? AIM.R : AIM.L;

  // Crouch (on the ground, holding down, not mid-slide/dash).
  const wantCrouch = p.onGround && inp.my > 0 && !dashing && !inp.lock;
  if (!sliding) setCrouch(world, p, wantCrouch || sliding);

  // Drop through one-way platforms: down + jump.
  if (inp.my > 0 && edge.jump && p.onGround && p.groundTile === T.ONEWAY) {
    p.dropT = DROP_T;
    p.onGround = false;
    p.coyote = 0;
    p.jumpBuf = 0;
  } else if (edge.jump) {
    p.jumpBuf = JUMP_BUFFER;
  }
  p.dropT = Math.max(0, p.dropT - DT);
  p.jumpBuf = Math.max(0, p.jumpBuf - DT);
  p.coyote = p.onGround ? COYOTE : Math.max(0, p.coyote - DT);

  // Horizontal motion.
  const slowFire = currentWeapon(p).slow && inp.fire && p.onGround ? currentWeapon(p).slow : 1;
  let target = 0;
  if (!inp.lock && !stunned) target = inp.mx * RUN_SPEED * mods.speed * (p.crouch ? CROUCH_SPEED : 1) * slowFire;
  if (dashing) {
    p.dashT -= DT;
    p.vx = p.dashDir * DASH_SPEED;
    p.vy = 0;
    if (mods.dashDamage && !p.dashHitDone && p.dashT < DASH_T * 0.7) {
      const box = { x: p.x + (p.dashDir > 0 ? p.w : -18), y: p.y, w: 18, h: p.h };
      if (meleeSweep(world, box, 18, { team: p.team, dir: p.dashDir, kb: 160, src: p }) > 0) p.dashHitDone = true;
    }
  } else if (sliding) {
    p.slideT -= DT;
    p.vx = p.slideDir * SLIDE_SPEED * Math.max(0.35, p.slideT / SLIDE_T);
    if (mods.slideKick && (world.tick & 7) === 0) {
      const box = { x: p.x + (p.slideDir > 0 ? p.w : -16), y: p.y - 4, w: 16, h: p.h + 4 };
      meleeSweep(world, box, 9, { team: p.team, dir: p.slideDir, kb: 120, up: 100, src: p });
    }
    if (p.slideT <= 0 || (!p.onGround && p.slideT < SLIDE_T - 0.1)) p.slideT = 0;
  } else {
    const acc = p.onGround ? GROUND_ACC : AIR_ACC * mods.airControl;
    p.vx = approach(p.vx, target, acc * DT);
  }

  // Dash.
  p.dashCd = Math.max(0, p.dashCd - DT);
  if (p.dashCd <= 0 && p.dashCharges < mods.dashCharges) {
    p.dashCharges += 1;
    if (p.dashCharges < mods.dashCharges) p.dashCd = DASH_CD * mods.dashCd;
  }
  if (edge.dash && !stunned) {
    if (p.crouch && p.onGround && !sliding) {
      p.slideT = SLIDE_T;
      p.slideDir = inp.mx || p.facing;
      p.facing = p.slideDir;
      p.inv = Math.max(p.inv, 0.12);
      world.emit({ type: "slide", pid: p.id, x: cx(p), y: p.y + p.h });
    } else if (p.dashCharges > 0 && !dashing && !(p.airDashed && !p.onGround)) {
      p.dashT = DASH_T;
      p.dashDir = inp.mx || p.facing;
      p.facing = p.dashDir;
      p.dashCharges -= 1;
      p.dashCd = DASH_CD * mods.dashCd;
      p.dashHitDone = false;
      if (!p.onGround) p.airDashed = true;
      if (mods.dashIframes) p.inv = Math.max(p.inv, DASH_T + 0.04);
      if (mods.hitRun) p.hitRunT = 2;
      world.emit({ type: "dash", pid: p.id, x: cx(p), y: cy(p), dir: p.dashDir });
    }
  }

  // Jump.
  if (p.jumpBuf > 0 && (p.onGround || p.coyote > 0) && !dashing && !stunned) {
    p.vy = -JUMP_V * mods.jump;
    p.onGround = false;
    p.coyote = 0;
    p.jumpBuf = 0;
    p.jumpT = 0;
    p.jumpCut = false;
    p.jumps = 1;
    if (sliding) p.slideT = 0;
    setCrouch(world, p, false);
    world.emit({ type: "jump", pid: p.id, x: cx(p), y: p.y + p.h });
  } else if (edge.jump && !p.onGround && p.coyote <= 0 && mods.doubleJump && p.jumps < 2 && !dashing) {
    p.vy = -JUMP_V * 0.92 * mods.jump;
    p.jumps = 2;
    p.jumpT = 0;
    p.jumpCut = false;
    p.jumpBuf = 0;
    world.emit({ type: "jump", pid: p.id, x: cx(p), y: p.y + p.h, double: true });
  }
  if (!p.onGround) p.jumpT += DT;
  if (!inp.jump && p.vy < 0 && !p.jumpCut && p.jumpT < 0.32) {
    p.vy *= JUMP_CUT;
    p.jumpCut = true;
  }

  // Gravity.
  if (!dashing) {
    p.vy += GRAVITY * (world.gravityMul ?? 1) * DT;
    if (p.vy > MAX_FALL) p.vy = MAX_FALL;
  }

  // Integrate against tiles and platforms.
  const feetWas = p.y + p.h;
  const push = conveyorPush(p);
  const hitWall = moveX(world.map, p, (p.vx + push) * DT);
  if (hitWall) p.vx = 0;
  const wasGround = p.onGround;
  const vhit = moveY(world.map, p, p.vy * DT);
  if (vhit === "ceiling") p.vy = 0;
  if (vhit === "ground") {
    if (!wasGround) world.emit({ type: "land", pid: p.id, x: cx(p), y: p.y + p.h, force: Math.min(1, p.vy / MAX_FALL) });
    p.vy = 0;
  }
  landOnPlatforms(world, p, feetWas);
  applyRide(world, p);
  if (p.onGround) {
    p.airDashed = false;
    p.jumps = 0;
  }

  // Confined to the view when the camera is locked (or in co-op).
  const b = world.playerBounds;
  if (b) {
    if (p.x < b.x0) {
      p.x = b.x0;
      if (p.vx < 0) p.vx = 0;
    }
    if (p.x + p.w > b.x1) {
      p.x = b.x1 - p.w;
      if (p.vx > 0) p.vx = 0;
    }
  }

  // Hazards and the pit.
  if (hazardUnder(world.map, p)) {
    if (hurt(world, p, 18, { kind: "hazard", x: cx(p), y: p.y + p.h, up: 0 }) > 0) {
      p.vy = -260;
      p.onGround = false;
    }
  }
  if (p.y > world.map.h * TILE + 24) {
    p.hp = 0;
    p.fell = true;
  }
  for (const z of world.zones) {
    if (z.team === p.team) continue;
    if (p.x < z.x + z.w && p.x + p.w > z.x && p.y < z.y + z.h && p.y + p.h > z.y) {
      if (z.kind === "fire") {
        if (p.burnT <= 0) hurt(world, p, 6, { kind: "burn", x: cx(p), y: cy(p) });
        p.burnT = Math.max(p.burnT, 1.5);
      } else if (z.kind === "laser" || z.kind === "acid") hurt(world, p, z.dps, { kind: "hazard", x: cx(p), y: cy(p) });
    }
  }

  // Melee — the key still works, but point-blank fire against a living
  // foe swings the blade instead of shooting (charge guns keep charging).
  const autoMelee = inp.fire && p.meleeCd <= 0 && !currentWeapon(p).charge && foeInMeleeReach(world, p);
  if ((edge.melee || autoMelee) && p.meleeCd <= 0 && !dashing && !stunned) {
    p.meleeT = MELEE_T;
    p.meleeCd = MELEE_CD;
    p.meleeHit = false;
    p.charge = 0;
  }
  if (p.meleeT > 0) {
    p.meleeT -= DT;
    const t = MELEE_T - p.meleeT;
    if (t >= 0.03 && t <= 0.13 && !p.meleeHit) {
      const box = { x: p.facing > 0 ? p.x + p.w - 2 : p.x - MELEE_RANGE + 2, y: p.y - 3, w: MELEE_RANGE, h: p.h + 5 };
      const n = meleeSweep(world, box, MELEE_DMG * mods.dmg, { team: p.team, dir: p.facing, kb: 240, up: 110, src: p });
      if (n > 0) {
        p.meleeHit = true;
        world.emit({ type: "meleeHit", x: box.x + box.w / 2, y: cy(p), pid: p.id, n });
      }
      if (t < 0.03 + DT) world.emit({ type: "melee", x: cx(p), y: cy(p), dir: p.facing, pid: p.id });
    }
  }

  // Grenades.
  if (edge.gren && p.grenades > 0 && p.grenadeCd <= 0 && !stunned) {
    p.grenades -= 1;
    p.grenadeCd = GRENADE_CD;
    const [dx, dy] = DIRS[p.aim];
    const up = p.aim === AIM.U ? -300 : p.aim === AIM.UR || p.aim === AIM.UL ? -240 : p.aim === AIM.D ? 40 : -150;
    throwGrenade(world, {
      x: cx(p) + p.facing * 4,
      y: p.y + 8,
      vx: dx * 190 + p.vx * 0.4 + (dy < 0 && dx === 0 ? 0 : 0),
      vy: up + dy * 60,
      team: p.team,
      type: p.grenadeType,
      src: p,
      dmgMul: mods.grenadeDmg,
      areaMul: mods.grenadeArea,
    });
  }

  // Interact / revive — proximity does it; the act key is a shortcut.
  p.reviving = null;
  if (!stunned) stepInteract(world, p, edge);

  // Guns.
  stepWeapon(world, p, inp, edge);

  // Death.
  if (p.hp <= 0) onZeroHp(world, p);

  // Animation state for the renderer.
  p.anim = p.dead ? "dead" : dashing ? "dash" : sliding ? "slide" : !p.onGround ? (p.vy < -40 ? "jump" : "fall") : p.crouch ? "crouch" : Math.abs(p.vx) > 25 && inp.mx !== 0 ? "run" : "idle";
}

/** The melee swing's own hitbox, but only living foes count — never props. */
function foeInMeleeReach(world, p) {
  const box = { x: p.facing > 0 ? p.x + p.w - 2 : p.x - MELEE_RANGE + 2, y: p.y - 3, w: MELEE_RANGE, h: p.h + 5 };
  for (const o of world.players) if (o.team !== p.team && !o.dead && !o.downed && overlaps(box, o)) return true;
  for (const e of world.enemies) if (e.team !== p.team && !e.dead && !e.dying && e.spawnT <= 0 && overlaps(box, e)) return true;
  return false;
}

function stepInteract(world, p, edge) {
  // Revive a downed teammate by standing close.
  for (const o of world.players) {
    if (o === p || !o.downed || o.team !== p.team) continue;
    if (dist(cx(p), cy(p), cx(o), cy(o)) > REVIVE_RANGE) continue;
    o.reviveT += DT;
    p.reviving = o.id;
    if (o.reviveT >= REVIVE_T) revivePlayer(world, o, p);
    return;
  }
  // Switches and terminals fire on touch (throttled — the scan is per prop).
  if (edge.act || (world.tick & 3) === 0) world.interact?.(p);
}

function stepDowned(world, p, inp, edge) {
  p.downT -= DT;
  p.vx = approach(p.vx, 0, 600 * DT);
  p.vy = Math.min(p.vy + GRAVITY * DT, MAX_FALL);
  moveX(world.map, p, p.vx * DT);
  if (moveY(world.map, p, p.vy * DT) === "ground") p.vy = 0;
  // Nobody holding the button? The bar drains back.
  const helped = world.players.some((o) => o.reviving === p.id);
  if (!helped) p.reviveT = Math.max(0, p.reviveT - DT * 1.5);
  if (p.downT <= 0) killPlayer(world, p);
  p.anim = "downed";
  void inp;
  void edge;
}

function onZeroHp(world, p) {
  p.hp = 0;
  if (p.secondWind && !p.usedSecondWind && !p.fell) {
    p.usedSecondWind = true;
    p.hp = Math.round(p.hpMax * 0.5);
    p.inv = 2.2;
    world.emit({ type: "secondWind", pid: p.id, x: cx(p), y: cy(p) });
    return;
  }
  const mates = world.players.filter((o) => o !== p && o.team === p.team && !o.dead && !o.downed);
  if (world.canRevive && mates.length > 0 && !p.fell) {
    p.downed = true;
    p.downT = DOWNED_T;
    p.reviveT = 0;
    p.vx = 0;
    p.charge = 0;
    world.emit({ type: "downed", pid: p.id, x: cx(p), y: cy(p) });
    return;
  }
  killPlayer(world, p);
}

export function killPlayer(world, p) {
  p.dead = true;
  p.downed = false;
  p.deaths += 1;
  p.deathsMatch += 1;
  p.hp = 0;
  p.respawnT = RESPAWN_T;
  p.vx = 0;
  p.vy = 0;
  p.charge = 0;
  p.reloadT = 0;
  p.burnT = 0;
  p.usedSecondWind = false;
  world.emit({ type: "playerDead", pid: p.id, x: cx(p), y: cy(p), fell: !!p.fell, team: p.team, name: p.name });
  p.fell = false;
}

export function revivePlayer(world, p, by) {
  p.downed = false;
  p.hp = Math.round(p.hpMax * 0.4);
  p.inv = 2;
  p.reviveT = 0;
  world.emit({ type: "revive", pid: p.id, by: by?.id, x: cx(p), y: cy(p) });
}

/** Put a player back into play at a point (checkpoint, teammate, spawn). */
export function respawnPlayer(world, p, x, y, o = {}) {
  p.dead = false;
  p.downed = false;
  p.x = x - p.w / 2;
  p.y = y - PLAYER_H;
  p.h = PLAYER_H;
  p.crouch = false;
  p.vx = 0;
  p.vy = 0;
  p.hp = p.hpMax;
  p.armor = p.armorMax;
  p.inv = o.inv ?? 2.5;
  p.spawnProt = o.prot ?? 0;
  p.burnT = 0;
  p.stunT = 0;
  p.dashCharges = p.mods.dashCharges;
  p.grenades = Math.max(p.grenades, Math.ceil(p.mods.grenadeCap * 0.66));
  for (const s of p.weapons) if (!s.temp) s.ammo = Math.round(currentWeaponMag(p, s));
  p.reloadT = 0;
  p.charge = 0;
  p.facing = o.facing ?? 1;
  p.usedSecondWind = false;
  world.emit({ type: "respawn", pid: p.id, x, y });
}

const currentWeaponMag = (p, s) => {
  const m = p.mods.mag;
  return Math.round((s.magBase ?? magOf(s.id)) * m);
};
import { WEAPONS } from "../content/weapons.js";
const magOf = (id) => WEAPONS[id].mag;

export function healPlayer(world, p, amount) {
  const before = p.hp;
  p.hp = Math.min(p.hpMax, p.hp + amount);
  return p.hp - before;
}

export const grenadeDefOf = (p) => GRENADES[p.grenadeType] ?? GRENADES.frag;
export const playerCenter = (p) => ({ x: cx(p), y: cy(p) });
export { clamp };
