/**
 * The Foundry: what scrap buys between missions. Deliberately light —
 * a few tracks of stat bumps, a handful of passives, weapon unlocks and
 * per-weapon mods. Skill stays the bigger number.
 */

import { WEAPONS, GRENADES } from "./weapons.js";

export const TRACKS = [
  { id: "hp", name: "Vitality", cat: "body", desc: "+20 max health per rank.", costs: [150, 250, 400, 600, 900], apply: (m, lv) => (m.hpMax += 20 * lv) },
  { id: "armor", name: "Plating", cat: "body", desc: "+25 armour per rank. Armour regenerates when you stop taking hits.", costs: [300, 600, 1000], apply: (m, lv) => (m.armorMax += 25 * lv) },
  { id: "speed", name: "Sprint", cat: "move", desc: "+8% run speed per rank.", costs: [200, 350, 550], apply: (m, lv) => (m.speed *= 1 + 0.08 * lv) },
  { id: "air", name: "Air Control", cat: "move", desc: "Steer harder mid-air.", costs: [300], apply: (m) => (m.airControl = 1.5) },
  { id: "doubleJump", name: "Jump Jets", cat: "move", desc: "A second jump in the air.", costs: [900], apply: (m) => (m.doubleJump = true) },
  { id: "slideKick", name: "Slide Kick", cat: "move", desc: "Sliding into enemies hurts them.", costs: [450], apply: (m) => (m.slideKick = true) },
  { id: "dashCharges", name: "Twin Dash", cat: "dash", desc: "A second dash charge.", costs: [700], apply: (m) => (m.dashCharges = 2) },
  { id: "dashCd", name: "Quick Dash", cat: "dash", desc: "Dash recharges 35% faster.", costs: [400], apply: (m) => (m.dashCd *= 0.65) },
  { id: "dashIframes", name: "Phase Dash", cat: "dash", desc: "You cannot be hit while dashing.", costs: [800], apply: (m) => (m.dashIframes = true) },
  { id: "dashDamage", name: "Ram Dash", cat: "dash", desc: "Dashing through enemies damages them.", costs: [600], apply: (m) => (m.dashDamage = true) },
  { id: "grenadeCap", name: "Bandolier", cat: "gren", desc: "+1 grenade carried per rank.", costs: [250, 450], apply: (m, lv) => (m.grenadeCap += lv) },
  { id: "grenadeArea", name: "Wide Blast", cat: "gren", desc: "Grenade radius +25%.", costs: [400], apply: (m) => (m.grenadeArea = 1.25) },
  { id: "grenadeDmg", name: "Hot Load", cat: "gren", desc: "Grenade damage +30%.", costs: [400], apply: (m) => (m.grenadeDmg = 1.3) },
  { id: "secondWind", name: "Second Wind", cat: "passive", desc: "Once per mission, survive a killing blow at half health.", costs: [800], apply: (m) => (m.secondWind = true) },
  { id: "scavenger", name: "Scavenger", cat: "passive", desc: "+25% scrap from everything.", costs: [500], apply: (m) => (m.scrapMul = 1.25) },
  { id: "steady", name: "Steady Hands", cat: "passive", desc: "Weapon spread reduced 40%.", costs: [400], apply: (m) => (m.steady = 0.6) },
  { id: "adrenaline", name: "Adrenaline", cat: "passive", desc: "Kills shave 0.25s off the dash cooldown.", costs: [500], apply: (m) => (m.adrenaline = true) },
  { id: "blastShield", name: "Blast Shield", cat: "passive", desc: "Explosions deal half damage to you.", costs: [450], apply: (m) => (m.explosiveResist = true) },
  { id: "hitRun", name: "Hit and Run", cat: "passive", desc: "+20% damage for 2s after a dash.", costs: [550], apply: (m) => (m.hitRun = true) },
  { id: "magnet", name: "Magnet", cat: "passive", desc: "Pickups drift to you from further away.", costs: [300], apply: (m) => (m.magnet = true) },
  { id: "ammoBelt", name: "Ammo Belt", cat: "passive", desc: "Weapon pickups carry +40% ammo.", costs: [350], apply: (m) => (m.ammoBelt = 1.4) },
  { id: "executioner", name: "Executioner", cat: "passive", desc: "Critical hits deal +50% more.", costs: [650], apply: (m) => (m.executioner = true) },
  { id: "pierce", name: "Tungsten", cat: "passive", desc: "Every shot pierces one more enemy.", costs: [900], apply: (m) => (m.pierce = true) },
];

export const WEAPON_MODS = [
  { id: "dmg", name: "Damage", costs: [200, 400, 700], per: 0.1 },
  { id: "mag", name: "Magazine", costs: [250, 450], per: 0.25 },
  { id: "reload", name: "Reload", costs: [250, 450], per: -0.15 },
  { id: "crit", name: "Crit", costs: [300, 500], per: 0.05 },
];

export const CATEGORIES = [
  { id: "body", name: "Body" },
  { id: "move", name: "Movement" },
  { id: "dash", name: "Dash" },
  { id: "gren", name: "Grenades" },
  { id: "passive", name: "Passives" },
  { id: "weapons", name: "Weapons" },
];

export const trackById = (id) => TRACKS.find((t) => t.id === id);
export const levelOf = (save, id) => save.upgrades?.[id] ?? 0;
export const nextCost = (track, lv) => (lv < track.costs.length ? track.costs[lv] : null);

/** Player modifiers from a save (see BASE_MODS in engine/player.js). */
export function modsFrom(save) {
  const m = { hpMax: 100, armorMax: 0, speed: 1, jump: 1, dmg: 1, reload: 1, mag: 1, crit: 0, steady: 1, dashCharges: 1, dashCd: 1, dashIframes: false, dashDamage: false, doubleJump: false, grenadeCap: 3, grenadeArea: 1, grenadeDmg: 1, secondWind: false, scrapMul: 1, explosiveResist: false, magnet: false, slideKick: false, adrenaline: false, hitRun: false, ammoBelt: 1, executioner: false, airControl: 1, pierce: false, blast: 1 };
  for (const t of TRACKS) {
    const lv = levelOf(save, t.id);
    if (lv > 0) t.apply(m, lv);
  }
  return m;
}

/** Per-weapon multipliers from mods bought for that weapon. */
export function weaponModsFrom(save) {
  const out = {};
  for (const wid of Object.keys(WEAPONS)) {
    const dmg = 1 + 0.1 * (save.upgrades?.[`w:${wid}:dmg`] ?? 0);
    const mag = 1 + 0.25 * (save.upgrades?.[`w:${wid}:mag`] ?? 0);
    const reload = 1 - 0.15 * (save.upgrades?.[`w:${wid}:reload`] ?? 0);
    const crit = 0.05 * (save.upgrades?.[`w:${wid}:crit`] ?? 0);
    if (dmg !== 1 || mag !== 1 || reload !== 1 || crit !== 0) out[wid] = { dmg, mag, reload, crit };
  }
  return out;
}

export function canBuyTrack(save, track) {
  const lv = levelOf(save, track.id);
  const cost = nextCost(track, lv);
  return cost != null && save.scrap >= cost;
}

export function buyTrack(save, track) {
  const lv = levelOf(save, track.id);
  const cost = nextCost(track, lv);
  if (cost == null || save.scrap < cost) return false;
  save.scrap -= cost;
  save.upgrades = { ...save.upgrades, [track.id]: lv + 1 };
  return true;
}

export function buyWeapon(save, wid) {
  const w = WEAPONS[wid];
  if (!w || save.weapons.includes(wid) || save.scrap < w.cost) return false;
  save.scrap -= w.cost;
  save.weapons = [...save.weapons, wid];
  return true;
}

export function buyGrenade(save, gid) {
  const g = GRENADES[gid];
  if (!g || save.grenades.includes(gid) || save.scrap < g.cost) return false;
  save.scrap -= g.cost;
  save.grenades = [...save.grenades, gid];
  return true;
}

export function buyWeaponMod(save, wid, modId) {
  const mod = WEAPON_MODS.find((m) => m.id === modId);
  const key = `w:${wid}:${modId}`;
  const lv = save.upgrades?.[key] ?? 0;
  const cost = lv < mod.costs.length ? mod.costs[lv] : null;
  if (cost == null || save.scrap < cost || !save.weapons.includes(wid)) return false;
  save.scrap -= cost;
  save.upgrades = { ...save.upgrades, [key]: lv + 1 };
  return true;
}
