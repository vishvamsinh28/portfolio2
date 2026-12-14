/**
 * Grenades: lobbed, bouncing, fused. Frag, cluster, EMP and incendiary
 * differ only in what happens when the fuse runs out. Enemies' grenades
 * ride the same pool with the enemy team.
 */

import { DT, MAX_GRENADES, TILE } from "../core/constants.js";
import { createPool } from "../core/pool.js";
import { GRENADES } from "../content/weapons.js";
import { moveX, moveY } from "./tiles.js";
import { explode } from "./damage.js";

const fresh = () => ({ x: 0, y: 0, w: 6, h: 6, vx: 0, vy: 0, team: 1, type: "frag", fuse: 1, src: null, spin: 0, mini: false, dmgMul: 1, areaMul: 1, onGround: false, dropT: 0, bounced: 0 });
export const createGrenadePool = () => createPool(MAX_GRENADES, fresh, (g) => {
  g.mini = false;
  g.bounced = 0;
  g.dmgMul = 1;
  g.areaMul = 1;
});

export function throwGrenade(world, o) {
  const g = world.grenades.take();
  g.x = o.x - 3;
  g.y = o.y - 3;
  g.vx = o.vx;
  g.vy = o.vy;
  g.team = o.team;
  g.type = o.type ?? "frag";
  g.fuse = o.fuse ?? GRENADES[g.type]?.fuse ?? 1.1;
  g.src = o.src ?? null;
  g.mini = !!o.mini;
  g.dmgMul = o.dmgMul ?? 1;
  g.areaMul = o.areaMul ?? 1;
  g.spin = 0;
  world.emit({ type: "grenadeThrow", x: g.x, y: g.y, pid: o.src?.kind === "player" ? o.src.id : null });
  return g;
}

function blow(world, g) {
  const def = GRENADES[g.type] ?? GRENADES.frag;
  const r = (g.mini ? def.area * 0.65 : def.area) * g.areaMul;
  const dmg = (g.mini ? def.dmg * 0.7 : def.dmg) * g.dmgMul;
  explode(world, g.x + 3, g.y + 3, r, dmg, {
    team: g.team,
    src: g.src,
    big: r >= 56,
    emp: def.emp,
    burn: def.burnPatch ? 3 : 0,
    burnPatch: def.burnPatch,
    fx: def.emp ? "emp" : def.burnPatch ? "fire" : "boom",
  });
  if (def.children && !g.mini) {
    for (let i = 0; i < def.children; i += 1) {
      const a = -Math.PI / 2 + (i - (def.children - 1) / 2) * 0.5;
      throwGrenade(world, {
        x: g.x + 3,
        y: g.y,
        vx: Math.cos(a) * 150 + (world.rng.next() - 0.5) * 40,
        vy: Math.sin(a) * 200,
        team: g.team,
        type: g.type,
        fuse: 0.55 + i * 0.07,
        src: g.src,
        mini: true,
        dmgMul: g.dmgMul,
        areaMul: g.areaMul,
      });
    }
  }
  world.grenades.release(g);
}

export function stepGrenades(world) {
  const pool = world.grenades;
  const map = world.map;
  for (let i = 0; i < pool.size; i += 1) {
    const g = pool.items[i];
    if (!g.active) continue;
    g.fuse -= DT;
    if (g.fuse <= 0) {
      blow(world, g);
      continue;
    }
    g.vy += 900 * DT;
    g.spin += g.vx * DT * 0.2;
    if (moveX(map, g, g.vx * DT)) {
      g.vx = -g.vx * 0.45;
      g.bounced += 1;
      world.emit({ type: "bounce", x: g.x, y: g.y });
    }
    const hit = moveY(map, g, g.vy * DT);
    if (hit === "ground") {
      if (Math.abs(g.vy) > 60) {
        g.vy = -g.vy * 0.42;
        g.vx *= 0.7;
        g.bounced += 1;
        world.emit({ type: "bounce", x: g.x, y: g.y });
      } else {
        g.vy = 0;
        g.vx *= 0.85;
      }
    } else if (hit === "ceiling") {
      g.vy = -g.vy * 0.3;
    }
    if (g.y > map.h * TILE + 40) pool.release(g);
  }
}
