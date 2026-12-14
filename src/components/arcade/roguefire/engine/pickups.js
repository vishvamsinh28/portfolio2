/**
 * Pickups: health, armour, scrap, ammo, grenades, weapons, intel and run
 * boons. Dropped ones bounce, blink and expire; placed ones wait. A
 * magnet upgrade pulls them in from further.
 */

import { DT, MAX_PICKUPS, TILE } from "../core/constants.js";
import { cx, cy, dist } from "../core/math.js";
import { createPool } from "../core/pool.js";
import { WEAPONS } from "../content/weapons.js";
import { moveX, moveY } from "./tiles.js";
import { giveWeapon } from "./weapons.js";
import { healPlayer } from "./player.js";

const fresh = () => ({ x: 0, y: 0, w: 10, h: 10, vx: 0, vy: 0, kind: "hp", wid: null, value: 0, life: Infinity, t: 0, onGround: false, dropT: 0, bob: 0, placed: false });
export const createPickupPool = () => createPool(MAX_PICKUPS, fresh);

export function spawnPickup(world, kind, x, y, o = {}) {
  const pk = world.pickups.take();
  let wid = null;
  if (kind.startsWith("weapon:")) {
    wid = kind.slice(7);
    kind = "weapon";
  }
  pk.kind = kind;
  pk.wid = wid;
  pk.w = kind === "weapon" ? 16 : kind === "intel" ? 12 : 10;
  pk.h = kind === "weapon" ? 10 : 10;
  pk.x = x - pk.w / 2;
  pk.y = y - pk.h;
  pk.vx = o.vx ?? 0;
  pk.vy = o.vy ?? 0;
  pk.value = o.value ?? defaultValue(kind, wid);
  pk.life = o.life ?? Infinity;
  pk.t = 0;
  pk.bob = world.rng.next() * 6;
  pk.placed = !o.vx && !o.vy;
  pk.onGround = false;
  return pk;
}

function defaultValue(kind, wid) {
  switch (kind) {
    case "hp":
      return 30;
    case "hpBig":
      return 70;
    case "armor":
      return 35;
    case "scrap":
      return 10;
    case "gren":
      return 2;
    case "weapon":
      return Math.round((WEAPONS[wid]?.mag ?? 30) * 3);
    default:
      return 1;
  }
}

function collect(world, pk, p) {
  let ok = true;
  switch (pk.kind) {
    case "hp":
    case "hpBig":
      ok = p.hp < p.hpMax;
      if (ok) healPlayer(world, p, pk.value);
      break;
    case "armor":
      ok = p.armorMax > 0 ? p.armor < p.armorMax : true;
      if (p.armorMax > 0) p.armor = Math.min(p.armorMax, p.armor + pk.value);
      else p.armor = Math.min(50, p.armor + pk.value); // a temporary plate for the unupgraded
      break;
    case "scrap":
      world.scrap += Math.round(pk.value * (world.scrapMul ?? 1));
      p.scrapRun = (p.scrapRun ?? 0) + pk.value;
      break;
    case "ammo": {
      let any = false;
      for (const s of p.weapons) {
        const mag = Math.round(WEAPONS[s.id].mag * p.mods.mag);
        if (s.ammo < mag) {
          s.ammo = mag;
          any = true;
        }
        if (s.reserve !== Infinity) {
          s.reserve += mag * 2;
          any = true;
        }
      }
      ok = any || true;
      break;
    }
    case "gren":
      ok = p.grenades < p.mods.grenadeCap;
      if (ok) p.grenades = Math.min(p.mods.grenadeCap, p.grenades + pk.value);
      break;
    case "weapon":
      giveWeapon(world, p, pk.wid, pk.value);
      world.unlockWeapon?.(pk.wid);
      break;
    case "intel":
      world.intel += 1;
      world.score += 500;
      world.emit({ type: "intel", x: cx(pk), y: cy(pk), n: world.intel });
      break;
    case "boon":
      world.onBoon?.(p, pk.value);
      break;
    case "key":
      world.flags[pk.value] = true;
      break;
    default:
      break;
  }
  if (!ok) return false;
  world.emit({ type: "pickup", pid: p.id, kind: pk.kind, wid: pk.wid, value: pk.value, x: cx(pk), y: cy(pk) });
  world.pickups.release(pk);
  return true;
}

export function stepPickups(world) {
  const pool = world.pickups;
  const map = world.map;
  for (let i = 0; i < pool.size; i += 1) {
    const pk = pool.items[i];
    if (!pk.active) continue;
    pk.t += DT;
    if (pk.t > pk.life) {
      pool.release(pk);
      continue;
    }
    if (!pk.placed) {
      pk.vy += 700 * DT;
      pk.vx *= pk.onGround ? 0.85 : 0.995;
      if (moveX(map, pk, pk.vx * DT)) pk.vx = -pk.vx * 0.4;
      const hit = moveY(map, pk, pk.vy * DT);
      if (hit === "ground") {
        if (pk.vy > 80) pk.vy = -pk.vy * 0.35;
        else pk.vy = 0;
      } else if (hit === "ceiling") pk.vy = 0;
      if (pk.y > map.h * TILE + 40) {
        pool.release(pk);
        continue;
      }
    }
    // Magnetism and collection.
    for (const p of world.players) {
      if (p.dead || p.downed || p.bot === "dummy") continue;
      const range = p.mods.magnet ? 130 : pk.kind === "scrap" ? 46 : 0;
      const d = dist(cx(pk), cy(pk), cx(p), cy(p));
      if (range && d < range && d > 2) {
        const k = 520 * DT;
        pk.x += ((cx(p) - cx(pk)) / d) * k;
        pk.y += ((cy(p) - cy(pk)) / d) * k;
        pk.placed = false;
      }
      if (pk.x < p.x + p.w + 2 && pk.x + pk.w > p.x - 2 && pk.y < p.y + p.h + 2 && pk.y + pk.h > p.y - 2) {
        if (collect(world, pk, p)) break;
      }
    }
  }
}
