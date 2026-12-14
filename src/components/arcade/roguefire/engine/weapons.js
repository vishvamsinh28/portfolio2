/**
 * Firing, reloading, swapping, charging. Reads the weapon table and the
 * player's modifiers; spawns projectiles; never knows what a pixel is.
 * Level pickups ride on top of a loadout slot and hand it back when dry.
 */

import { WEAPONS, makeSlot } from "../content/weapons.js";
import { AIM, DIRS, DT, SWAP_T } from "../core/constants.js";
import { spawnShot } from "./projectiles.js";

export const currentWeapon = (p) => WEAPONS[p.weapons[p.cur].id];

/** Where the barrel ends for an aim direction. */
export function muzzleOf(p, aim) {
  const [dx, dy] = DIRS[aim];
  const sx = p.x + p.w / 2 + p.facing * 2;
  const sy = p.y + (p.crouch || p.slideT > 0 ? 8 : 10);
  return { x: sx + dx * 15, y: sy + dy * 11 };
}

export function fireWeapon(world, p, aim, o = {}) {
  const slot = p.weapons[p.cur];
  const w = WEAPONS[slot.id];
  if (slot.ammo <= 0) return false;
  const m = muzzleOf(p, aim);
  const [dx, dy] = DIRS[aim];
  // Shots start near the shoulder so point-blank targets are still hit;
  // the flash draws at the barrel tip.
  const ox = p.x + p.w / 2 + p.facing * 2 + dx * 6;
  const oy = p.y + (p.crouch || p.slideT > 0 ? 8 : 10) + dy * 6;
  const mods = p.mods;
  const charge = o.charge ?? 1;
  const wm = p.wmods?.[w.id];
  const dmgMul = mods.dmg * (wm?.dmg ?? 1) * (p.hitRunT > 0 ? 1.2 : 1) * (world.playerPowerMul ?? 1);
  const bloom = w.bloom ? p.bloom : 0;
  const spread = (w.spread + bloom) * mods.steady * (p.onGround ? 1 : 1.3);
  const base = Math.atan2(dy, dx);
  for (let i = 0; i < w.pellets; i += 1) {
    const jitter = w.pellets > 1 ? ((i / (w.pellets - 1)) * 2 - 1) * spread * 0.7 + world.rng.float(-0.3, 0.3) * spread : world.rng.float(-1, 1) * spread;
    const a = base + (jitter * Math.PI) / 180;
    const speed = w.speed * (1 + world.rng.float(-0.04, 0.04));
    const crit = w.crit + mods.crit + (wm?.crit ?? 0) > 0 && world.rng.chance(w.crit + mods.crit + (wm?.crit ?? 0));
    spawnShot(world, {
      x: ox,
      y: oy,
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed,
      team: p.team,
      dmg: w.dmg * dmgMul * charge * (crit && mods.executioner ? 1.5 : 1),
      pen: w.pen + (mods.pierce ? 1 : 0),
      area: w.area * (mods.blast ?? 1),
      areaDmg: (w.areaDmg ?? 0) * dmgMul,
      range: w.range,
      kind: w.kind,
      src: p,
      wid: w.id,
      crit,
      color: w.color,
      size: w.size * (charge > 1 ? 1 + charge * 0.25 : 1),
      accel: w.accel,
      bounces: w.bounces,
      burn: w.burn,
      chain: w.chain,
      big: charge >= 3,
      life: w.kind === "beam" ? w.range / w.speed : undefined,
    });
  }
  slot.ammo = Math.max(0, slot.ammo - (w.charge ? charge : 1));
  p.fireCd = 1 / w.rate;
  if (w.bloom) p.bloom = Math.min(p.bloom + w.bloom, 7);
  // Recoil is visual (the gun kicks); only the down-shot hop moves the player.
  const rec = w.recoil * charge;
  if (aim === AIM.D && !p.onGround && rec >= 30) p.vy = Math.min(p.vy, -rec * 3.2); // the shotgun hop
  p.kick = Math.min(1, w.recoil / 30 + 0.3);
  p.shotT = 0.07;
  p.lastAim = aim;
  world.emit({ type: "shot", x: m.x, y: m.y, aim, wid: w.id, pid: p.id, team: p.team, charge, sfx: w.sfx, dir: p.facing });
  return true;
}

export const magOf = (p, w) => Math.round(w.mag * p.mods.mag * (p.wmods?.[w.id]?.mag ?? 1));

export function startReload(world, p) {
  const slot = p.weapons[p.cur];
  const w = WEAPONS[slot.id];
  const mag = magOf(p, w);
  if (p.reloadT > 0 || slot.ammo >= mag || slot.reserve <= 0) return false;
  p.reloadT = w.reload * p.mods.reload * (p.wmods?.[w.id]?.reload ?? 1);
  p.reloadTotal = p.reloadT;
  world.emit({ type: "reload", pid: p.id, phase: "start", t: p.reloadT, wid: w.id });
  return true;
}

function finishReload(world, p) {
  const slot = p.weapons[p.cur];
  const w = WEAPONS[slot.id];
  const mag = magOf(p, w);
  const take = Math.min(mag - slot.ammo, slot.reserve);
  slot.ammo += take;
  if (slot.reserve !== Infinity) slot.reserve -= take;
  world.emit({ type: "reload", pid: p.id, phase: "done", wid: w.id });
}

export function swapWeapon(world, p) {
  if (p.weapons.length < 2) return;
  p.cur = 1 - p.cur;
  p.swapT = SWAP_T;
  p.reloadT = 0;
  p.charge = 0;
  p.bloom = 0;
  world.emit({ type: "swap", pid: p.id, wid: p.weapons[p.cur].id });
}

/** A weapon pickup: rides the current slot; the loadout gun returns when it runs dry. */
export function giveWeapon(world, p, id, ammo) {
  const cur = p.weapons[p.cur];
  const w = WEAPONS[id];
  const reserve = Math.round(ammo * (p.mods.ammoBelt ?? 1));
  if (cur.id === id) {
    cur.reserve = cur.reserve === Infinity ? Infinity : cur.reserve + reserve;
    cur.ammo = Math.round(w.mag * p.mods.mag);
  } else {
    const under = cur.temp ? cur.under : cur;
    const slot = makeSlot(id, { reserve, temp: true, under });
    slot.ammo = Math.round(w.mag * p.mods.mag);
    p.weapons[p.cur] = slot;
  }
  p.reloadT = 0;
  p.swapT = 0.12;
  p.charge = 0;
  world.emit({ type: "weaponGet", pid: p.id, wid: id, x: p.x, y: p.y });
}

/** Per-tick weapon logic, called from the player controller. */
export function stepWeapon(world, p, inp, edge) {
  for (let i = 0; i < p.weapons.length; i += 1) {
    const s = p.weapons[i];
    if (s.temp && s.ammo <= 0 && s.reserve <= 0 && s.under) {
      p.weapons[i] = s.under;
      if (i === p.cur) p.reloadT = 0;
      world.emit({ type: "weaponDry", pid: p.id, wid: p.weapons[i].id });
    }
  }
  // A gun with nothing left in the mag or the belt swaps itself out.
  {
    const s = p.weapons[p.cur];
    const o = p.weapons[1 - p.cur];
    if (s.ammo <= 0 && s.reserve <= 0 && o && (o.ammo > 0 || o.reserve > 0) && p.swapT <= 0) swapWeapon(world, p);
  }
  const slot = p.weapons[p.cur];
  const w = WEAPONS[slot.id];
  p.fireCd -= DT;
  p.swapT -= DT;
  p.shotT -= DT;
  p.kick *= 0.82;
  if (p.bloom > 0) p.bloom = Math.max(0, p.bloom - 3 * DT);
  if (p.reloadT > 0) {
    p.reloadT -= DT;
    if (p.reloadT <= 0) finishReload(world, p);
  }
  if (edge.swap && p.swapT <= 0) swapWeapon(world, p);
  if (edge.reload) startReload(world, p);
  const busy = p.reloadT > 0 || p.swapT > 0 || p.meleeT > 0 || p.dead || p.downed || p.stunT > 0;
  if (busy) {
    p.charge = 0;
    return;
  }
  if (w.charge) {
    if (inp.fire && slot.ammo > 0) {
      const before = p.charge;
      p.charge = Math.min(p.charge + DT, w.charge * 3);
      const lvlB = Math.floor(before / w.charge);
      const lvlA = Math.floor(p.charge / w.charge);
      if (lvlA > lvlB) world.emit({ type: "charge", pid: p.id, level: lvlA });
    } else if (p.charge > 0) {
      const lvl = Math.min(3, Math.max(1, Math.floor(p.charge / w.charge) + (p.charge >= w.charge ? 0 : 0)));
      const level = p.charge >= w.charge * 2 ? 3 : p.charge >= w.charge ? 2 : 1;
      if (p.fireCd <= 0) fireWeapon(world, p, p.aim, { charge: Math.min(level, slot.ammo) || 1 });
      p.charge = 0;
      void lvl;
    }
    if (slot.ammo <= 0 && p.reloadT <= 0) startReload(world, p);
    return;
  }
  const wants = w.auto ? inp.fire : edge.fire;
  if (wants && p.fireCd <= 0) {
    if (slot.ammo <= 0) {
      if (edge.fire) world.emit({ type: "empty", pid: p.id });
      startReload(world, p);
    } else {
      fireWeapon(world, p, p.aim);
    }
  }
  if (slot.ammo <= 0 && p.reloadT <= 0 && !inp.fire) startReload(world, p);
}
