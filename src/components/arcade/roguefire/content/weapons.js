/**
 * The armoury. Every gun is a row in this table; the firing code in
 * engine/weapons.js reads the row and never special-cases a name, so a
 * new weapon is a new entry. `kind` picks the projectile behaviour.
 *
 *  dmg      per projectile (per pellet for the shotgun, per charge level
 *           for the cannon)
 *  rate     shots per second (auto weapons fire while held)
 *  spread   degrees of cone; `bloom` adds per sustained shot
 *  recoil   px/s pushed back on the shooter
 *  pen      enemies a shot passes through
 *  area     splash radius (px) with `areaDmg`
 */

export const WEAPONS = {
  rifle: {
    id: "rifle", name: "AR-7 Vanguard", short: "AR", tier: 0, cost: 0,
    dmg: 8, rate: 9, mag: 30, reload: 1.3, range: 330, speed: 560, spread: 2.5,
    recoil: 6, crit: 0.05, pen: 0, area: 0, auto: true, kind: "bullet", pellets: 1,
    color: "#ffe38a", size: 3, sfx: "rifle", desc: "Reliable. Everything else is a mood.",
  },
  smg: {
    id: "smg", name: "Wasp SMG", short: "SMG", tier: 0, cost: 0,
    dmg: 5, rate: 16, mag: 40, reload: 1.15, range: 250, speed: 580, spread: 6,
    recoil: 4, crit: 0.1, pen: 0, area: 0, auto: true, kind: "bullet", pellets: 1,
    color: "#ffd0a0", size: 2, sfx: "smg", desc: "Sprays fast, reloads faster.",
  },
  shotgun: {
    id: "shotgun", name: "Breaker", short: "SG", tier: 1, cost: 350,
    dmg: 7, rate: 1.7, mag: 6, reload: 1.8, range: 150, speed: 470, spread: 13,
    recoil: 46, crit: 0.05, pen: 0, area: 0, auto: false, kind: "bullet", pellets: 7,
    color: "#ffb347", size: 2, sfx: "shotgun", desc: "Seven answers to one question.",
  },
  sniper: {
    id: "sniper", name: "Longshot", short: "SNP", tier: 1, cost: 450,
    dmg: 62, rate: 1.1, mag: 5, reload: 1.9, range: 700, speed: 1500, spread: 0,
    recoil: 24, crit: 0.35, pen: 3, area: 0, auto: false, kind: "bullet", pellets: 1,
    color: "#c8f0ff", size: 4, sfx: "sniper", desc: "One shot, three bodies.",
  },
  hmg: {
    id: "hmg", name: "Thunderhead", short: "HMG", tier: 2, cost: 700,
    dmg: 9, rate: 14, mag: 100, reload: 2.9, range: 350, speed: 520, spread: 4, bloom: 0.35,
    recoil: 9, crit: 0.05, pen: 0, area: 0, auto: true, kind: "bullet", pellets: 1, slow: 0.72,
    color: "#ffc86b", size: 3, sfx: "hmg", desc: "Plant your feet. Erase the horizon.",
  },
  rocket: {
    id: "rocket", name: "Skyhammer", short: "RKT", tier: 2, cost: 800,
    dmg: 40, rate: 1.2, mag: 3, reload: 2.3, range: 560, speed: 240, accel: 700, spread: 0,
    recoil: 34, crit: 0, pen: 0, area: 52, areaDmg: 44, auto: false, kind: "rocket", pellets: 1,
    color: "#ff8a5b", size: 5, sfx: "rocket", desc: "Ask the building to leave.",
  },
  plasma: {
    id: "plasma", name: "Nova Rifle", short: "PLS", tier: 2, cost: 900,
    dmg: 14, rate: 6, mag: 25, reload: 1.5, range: 400, speed: 430, spread: 1,
    recoil: 6, crit: 0.08, pen: 1, area: 16, areaDmg: 7, auto: true, kind: "plasma", pellets: 1,
    color: "#7cf5ff", size: 4, sfx: "plasma", desc: "Bolts that pass right through.",
  },
  cannon: {
    id: "cannon", name: "Helios Cannon", short: "CAN", tier: 3, cost: 1400,
    dmg: 30, rate: 2, mag: 9, reload: 2.2, range: 560, speed: 1800, spread: 0,
    recoil: 40, crit: 0.1, pen: 99, area: 0, auto: false, kind: "beam", pellets: 1, charge: 0.7,
    color: "#fff3a0", size: 6, sfx: "cannon", desc: "Hold to charge. Release the sun.",
  },
  flame: {
    id: "flame", name: "Cinder", short: "FLM", tier: 2, cost: 750,
    dmg: 3, rate: 22, mag: 120, reload: 2.1, range: 115, speed: 250, spread: 9,
    recoil: 0, crit: 0, pen: 99, area: 0, auto: true, kind: "flame", pellets: 1, burn: true, slow: 0.85,
    color: "#ff9a3c", size: 5, sfx: "flame", desc: "Short reach. Long memory.",
  },
  umbra: {
    id: "umbra", name: "Umbra Well", short: "UMB", tier: 3, cost: 1600,
    dmg: 10, rate: 0.9, mag: 4, reload: 2.4, range: 440, speed: 170, spread: 0,
    recoil: 12, crit: 0, pen: 0, area: 76, areaDmg: 58, auto: false, kind: "orb", pellets: 1,
    color: "#c58bff", size: 6, sfx: "umbra", desc: "Experimental. Pulls, then pops.",
  },
  arc: {
    id: "arc", name: "Arc Caster", short: "ARC", tier: 3, cost: 1500,
    dmg: 16, rate: 4, mag: 20, reload: 1.7, range: 230, speed: 0, spread: 0,
    recoil: 3, crit: 0.1, pen: 0, area: 0, auto: true, kind: "arc", pellets: 1, chain: 3,
    color: "#a8e8ff", size: 3, sfx: "arc", desc: "Experimental. Lightning that finds friends.",
  },
  ricochet: {
    id: "ricochet", name: "Pinball", short: "PIN", tier: 3, cost: 1300,
    dmg: 11, rate: 5, mag: 24, reload: 1.5, range: 640, speed: 480, spread: 2,
    recoil: 5, crit: 0.15, pen: 0, area: 0, auto: true, kind: "ricochet", pellets: 1, bounces: 3,
    color: "#ff7ad9", size: 3, sfx: "ricochet", desc: "Experimental. Bounces harder each time.",
  },
};

export const WEAPON_IDS = Object.keys(WEAPONS);
export const STARTER_WEAPONS = ["rifle", "smg"];

/** A weapon slot as the player carries it. */
export const makeSlot = (id, opts = {}) => ({
  id,
  ammo: WEAPONS[id].mag,
  reserve: opts.reserve ?? Infinity, // picked-up guns run dry; loadout guns never do
  temp: !!opts.temp, // a level pickup riding on top of a loadout slot
  under: opts.under ?? null, // the loadout slot it replaced
});

/* --- grenades ------------------------------------------------------- */

export const GRENADES = {
  frag: { id: "frag", name: "Frag", area: 58, dmg: 46, fuse: 1.1, cost: 0, color: "#9dbf6b", desc: "The classic." },
  cluster: { id: "cluster", name: "Cluster", area: 40, dmg: 26, fuse: 0.9, cost: 500, color: "#ffb347", children: 4, desc: "One becomes five." },
  emp: { id: "emp", name: "EMP", area: 80, dmg: 22, fuse: 0.8, cost: 600, color: "#7cf5ff", emp: 3.5, desc: "Machines take a nap." },
  fire: { id: "fire", name: "Incendiary", area: 46, dmg: 18, fuse: 1.0, cost: 550, color: "#ff6b35", burnPatch: 3.5, desc: "Leaves a lasting impression." },
};

/** Enemy shooters share a small table too. */
export const ENEMY_SHOTS = {
  bullet: { dmg: 10, speed: 300, size: 3, color: "#ff6b6b", kind: "bullet" },
  heavy: { dmg: 12, speed: 340, size: 3, color: "#ff8f6b", kind: "bullet" },
  pellet: { dmg: 8, speed: 320, size: 2, color: "#ffb36b", kind: "bullet" },
  snipe: { dmg: 34, speed: 900, size: 4, color: "#ffffff", kind: "bullet" },
  laser: { dmg: 12, speed: 420, size: 4, color: "#ff5ad9", kind: "plasma", area: 10, areaDmg: 4 },
  rocket: { dmg: 22, speed: 200, size: 5, color: "#ffad5b", kind: "rocket", area: 44, areaDmg: 22, accel: 300 },
  shell: { dmg: 30, speed: 260, size: 6, color: "#ffd45b", kind: "rocket", area: 50, areaDmg: 28, accel: 0, gravity: 300 },
  flame: { dmg: 4, speed: 210, size: 5, color: "#ff9a3c", kind: "flame", burn: true },
  orb: { dmg: 16, speed: 150, size: 6, color: "#c58bff", kind: "plasma", area: 24, areaDmg: 12 },
  bolt: { dmg: 14, speed: 520, size: 4, color: "#a8e8ff", kind: "bullet" },
};
