/**
 * Hurting things. One function every bullet, blade, blast and hazard
 * goes through, so armour, i-frames, shields, crits, knockback, burning
 * and EMP all behave the same whoever swings. Deaths are noticed by the
 * owner systems (player, enemies, props) when hp reaches zero.
 */

import { TEAM } from "../core/constants.js";
import { cx, cy, dist } from "../core/math.js";

/**
 * Apply `amount` to `target`. Options:
 *  x, y     where the hit landed (sparks)
 *  dir      -1|1 direction the damage travels (knockback, shield check)
 *  kb       knockback speed; `up` lifts
 *  crit     already rolled critical
 *  kind     "bullet" | "melee" | "explosion" | "burn" | "hazard" | "crush" | "beam"
 *  src      the entity responsible (score, kill feed)
 *  emp      seconds of EMP stun for machines
 *  burn     seconds of burning
 * Returns the damage actually dealt.
 */
export function hurt(world, target, amount, o = {}) {
  if (!target || target.dead || target.hp <= 0) return 0;
  if (target.downed) return 0;
  const kind = o.kind || "bullet";

  if (target.kind === "player") {
    if (target.inv > 0 && kind !== "burn") return 0;
    if (target.godMode) return 0;
    if (kind === "explosion" && target.mods?.explosiveResist) amount *= 0.5;
    if (world.playerDmgMul) amount *= world.playerDmgMul;
  }
  if (target.invulnT > 0) return 0; // bosses between phases

  // Shield troopers block anything coming at their front, explosions aside.
  if (target.shield && kind !== "explosion" && kind !== "burn" && o.dir != null) {
    const fromFront = (o.dir > 0 && target.facing < 0) || (o.dir < 0 && target.facing > 0);
    const fromAbove = o.y != null && o.y < target.y + 4;
    if (fromFront && !fromAbove && target.state !== "bash" && target.staggerT <= 0) {
      world.emit({ type: "block", x: o.x ?? cx(target), y: o.y ?? cy(target), dir: o.dir });
      return 0;
    }
  }

  if (target.armorMul != null && kind !== "explosion") amount *= target.armorMul;
  if (target.empT > 0 && target.robot) amount *= 1.5; // stunned machines are exposed
  if (o.crit) amount *= target.kind === "player" ? 1 : 2;
  amount = Math.max(1, Math.round(amount));

  const dealt = amount;
  if (target.kind === "player") {
    if (target.armor > 0) {
      const a = Math.min(target.armor, amount);
      target.armor -= a;
      amount -= a;
      target.armorHitT = 0.3;
    }
    target.hp -= amount;
    if (o.src && o.src !== target) target.lastHitBy = o.src;
    target.inv = kind === "burn" ? 0 : target.hurtInv ?? 1;
    target.armorRegenT = 6;
    target.hurtT = 0.25;
    world.emit({ type: "playerHurt", pid: target.id, dmg: dealt, hp: target.hp, x: cx(target), y: cy(target), kind });
  } else {
    target.hp -= amount;
    target.lastHitBy = o.src ?? null;
    if (target.staggerAt != null && amount >= target.staggerAt && !target.dying && !target.noStagger) {
      target.staggerT = target.staggerLen ?? 0.2;
    }
    if (target.kind === "enemy") {
      target.awake = true;
      if (target.state === "idle" || target.state === "patrol") target.alert = 1;
    }
  }

  target.flash = 0.09;
  if (o.kb && target.mass !== Infinity) {
    const m = target.mass ?? 1;
    target.vx += ((o.dir ?? 0) * o.kb) / m;
    if (o.up) target.vy -= o.up / m;
  }
  if (o.burn && !target.noBurn) burn(world, target, o.burn);
  if (o.emp && target.robot) {
    target.empT = Math.max(target.empT ?? 0, o.emp);
    world.emit({ type: "emp", x: cx(target), y: cy(target) });
  }

  world.emit({
    type: "hit",
    x: o.x ?? cx(target),
    y: o.y ?? cy(target),
    dmg: dealt,
    crit: !!o.crit,
    kind,
    tkind: target.kind,
    team: target.team,
    tid: target.id,
    big: dealt >= 40,
  });
  return dealt;
}

export function burn(world, target, secs) {
  if (target.dead) return;
  const was = target.burnT > 0;
  target.burnT = Math.max(target.burnT ?? 0, secs);
  if (!was) world.emit({ type: "burn", x: cx(target), y: cy(target) });
}

/** Everything `team` may hurt: players of other teams, hostile enemies, and props. */
export function candidates(world, team, out) {
  out.length = 0;
  for (const p of world.players) if (p.team !== team && !p.dead && !p.downed) out.push(p);
  for (const e of world.enemies) if (e.team !== team && !e.dead && !e.dying && e.spawnT <= 0) out.push(e);
  for (const pr of world.props) if (pr.destructible && pr.hp > 0 && !pr.dead) out.push(pr);
  return out;
}

const scratch = [];

/**
 * A blast. Everything hostile to `team` (and every destructible prop and
 * breakable tile) inside `r` takes damage falling from full at the
 * centre to 40% at the edge, plus radial knockback. Big ones shake.
 */
export function explode(world, x, y, r, dmg, o = {}) {
  const team = o.team ?? TEAM.ENEMY;
  world.emit({ type: "explosion", x, y, r, big: !!o.big, kind: o.fx || "boom" });
  if (o.shake !== false) world.emit({ type: "shake", amt: Math.min(1, r / 60) * (o.big ? 1.3 : 0.8), x, y });
  const targets = candidates(world, team, scratch);
  for (const t of targets) {
    const nx = Math.max(t.x, Math.min(x, t.x + t.w));
    const ny = Math.max(t.y, Math.min(y, t.y + t.h));
    const d = dist(x, y, nx, ny);
    if (d > r) continue;
    const fall = 1 - (d / r) * 0.6;
    let amount = dmg * fall;
    if (t.kind === "player" && o.src && o.src.id === t.id) amount *= o.selfMul ?? 0.35;
    if (t.kind === "player" && o.src && o.src.kind === "player" && o.src.id !== t.id && o.src.team === t.team) continue;
    const dir = cx(t) < x ? -1 : 1;
    hurt(world, t, amount, {
      x: nx,
      y: ny,
      dir,
      kb: (o.kb ?? 180) * fall,
      up: 120 * fall,
      kind: "explosion",
      src: o.src,
      team,
      emp: o.emp,
      burn: o.burn,
    });
  }
  const { map } = world;
  const tr = Math.ceil(r / 16);
  const cxT = Math.floor(x / 16);
  const cyT = Math.floor(y / 16);
  for (let ty = cyT - tr; ty <= cyT + tr; ty += 1) {
    for (let tx = cxT - tr; tx <= cxT + tr; tx += 1) {
      const t = tx >= 0 && tx < map.w && ty >= 0 && ty < map.h ? map.data[ty * map.w + tx] : 0;
      if (t !== 4 && t !== 11) continue;
      if (dist(x, y, tx * 16 + 8, ty * 16 + 8) > r + 6) continue;
      if (world.damageTile(tx, ty, dmg)) world.emit({ type: "tileBreak", x: tx * 16 + 8, y: ty * 16 + 8, glass: t === 11 });
    }
  }
  if (o.burnPatch) world.addZone({ x: x - r * 0.7, y: y - 10, w: r * 1.4, h: 14, life: o.burnPatch, team, dps: 12, kind: "fire" });
}

/** Score and combo bookkeeping when something hostile dies. */
export function creditKill(world, e, killer) {
  const def = e.def || {};
  const base = (def.score ?? 50) * (e.elite ? 2.5 : 1);
  world.combo = Math.min(world.comboMax ?? 8, world.combo + 1);
  world.comboT = world.comboWindow ?? 2.2;
  const mult = Math.max(1, world.combo);
  const score = Math.round(base * mult);
  world.score += score;
  world.kills += 1;
  const scrap = Math.round((def.scrap ?? 3) * (e.elite ? 3 : 1) * (world.scrapMul ?? 1));
  world.scrap += scrap;
  if (killer && killer.kind === "player") {
    killer.kills = (killer.kills ?? 0) + 1;
    killer.score = (killer.score ?? 0) + score;
    if (killer.mods?.adrenaline) killer.dashCd = Math.max(0, killer.dashCd - 0.25);
  }
  world.emit({
    type: "kill",
    x: cx(e),
    y: cy(e),
    etype: e.type,
    eid: e.id,
    combo: world.combo,
    score,
    scrap,
    elite: !!e.elite,
    big: !!(def.big || e.boss),
    pid: killer?.kind === "player" ? killer.id : null,
    team: killer?.team,
    killer: killer?.name,
  });
  return score;
}
