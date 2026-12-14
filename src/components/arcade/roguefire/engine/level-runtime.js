/**
 * Turns a level definition (from the DSL) into a live world: paints the
 * tile grid, places enemies, props and pickups, installs triggers,
 * checkpoints and objectives, and parks the players at the start.
 */

import { T, TILE } from "../core/constants.js";
import { createMap } from "./tiles.js";

function paint(map, op) {
  const [kind, x, y, w, h, tile] = op;
  if (kind === "rect") {
    for (let ty = Math.max(0, y); ty < Math.min(map.h, y + h); ty += 1)
      for (let tx = Math.max(0, x); tx < Math.min(map.w, x + w); tx += 1) map.data[ty * map.w + tx] = tile;
  } else if (kind === "stairs") {
    // x, y (top row of the lowest step), n steps, dir
    const dir = tile;
    for (let i = 0; i < w; i += 1) {
      const sx = x + i * dir;
      for (let ty = y - i; ty < map.h && ty < y + h; ty += 1) if (sx >= 0 && sx < map.w && ty >= 0) map.data[ty * map.w + sx] = T.SOLID;
    }
  }
}

export function buildLevel(world, level) {
  const map = createMap(level.w, level.h);
  for (const op of level.ops) paint(map, op);
  world.map = map;
  world.level = level;
  world.theme = level.theme;
  world.levelW = level.w * TILE;

  for (const s of level.spawns) {
    const px = s.x * TILE + 8;
    const py = s.y * TILE;
    if (s.kind === "enemy") world.spawnEnemy(s.type, px, py, { patrol: s.patrol ?? true, facing: s.facing ?? -1, elite: !!s.elite, ceiling: !!s.ceiling, label: s.label, awake: !!s.awake });
    else if (s.kind === "prop") world.spawnProp(s.type, px, py, s.o ?? {});
    else if (s.kind === "pickup") world.spawnPickup(s.type, px, py, s.o ?? {});
  }

  world.triggers = level.triggers.map((tr, i) => ({ ...tr, id: tr.id ?? `t${i}`, fired: false, done: false, active: false, x: tr.x * TILE, w: (tr.w ?? 1) * TILE, y: tr.y != null ? tr.y * TILE : null, h: tr.h != null ? tr.h * TILE : null }));
  world.checkpoints = [{ x: level.startX * TILE + 8, y: level.startY * TILE, index: 0 }];
  world.cpIndex = 0;
  world.objectives = level.objectives.map((o) => ({ ...o, done: false, count: 0, failed: false }));
  world.secretsTotal = level.secrets;
  world.intelTotal = level.intelTotal;
  world.exitOpen = !level.bossGate;
  world.darkness = level.dark ?? 0;
  world.gravityMul = level.gravity ?? 1;
  world.exitX = level.exitX != null ? level.exitX * TILE : level.w * TILE - 24;
  world.startX = level.startX * TILE + 8;
  world.startY = level.startY * TILE;
  // The ground line the parallax stands on: the first floor under the start.
  let gy = level.h - 1;
  for (let ty = 0; ty < level.h; ty += 1) {
    if (map.data[ty * map.w + level.startX] !== T.EMPTY && map.data[ty * map.w + level.startX] !== T.BG) {
      gy = ty;
      break;
    }
  }
  world.groundY = gy * TILE;
  world.cam.snap = true;
}
