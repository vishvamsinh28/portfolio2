/**
 * The tile grid and everything that bumps into it. Levels are a flat
 * Uint8Array of tile ids (see T in constants); entities are axis-aligned
 * boxes moved one axis at a time and pushed out of solids. One-way
 * platforms only catch feet coming down from above; hazards are
 * checked separately by whoever cares.
 */

import { CONVEYOR_SPEED, T, TILE, isSolidTile } from "../core/constants.js";

export function createMap(w, h) {
  return { w, h, data: new Uint8Array(w * h), breakHp: new Map(), glassHp: new Map() };
}

export function tileAt(map, tx, ty) {
  if (tx < 0 || tx >= map.w) return T.SOLID; // the level's edges are walls
  if (ty < 0 || ty >= map.h) return T.EMPTY; // above the sky, below the pit
  return map.data[ty * map.w + tx];
}

export function setTile(map, tx, ty, t) {
  if (tx < 0 || tx >= map.w || ty < 0 || ty >= map.h) return;
  map.data[ty * map.w + tx] = t;
  map.version = (map.version ?? 0) + 1;
}

export const solidAt = (map, tx, ty) => isSolidTile(tileAt(map, tx, ty));

/** Is the world point inside a solid tile? */
export const solidAtPoint = (map, x, y) =>
  solidAt(map, Math.floor(x / TILE), Math.floor(y / TILE));

/** Coarse line-of-sight: sample the segment every 6px for solids. */
export function lineClear(map, x0, y0, x1, y1) {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = Math.hypot(dx, dy);
  const n = Math.max(1, Math.ceil(len / 6));
  for (let i = 1; i < n; i += 1) {
    const t = i / n;
    if (solidAtPoint(map, x0 + dx * t, y0 + dy * t)) return false;
  }
  return true;
}

/** First solid hit along a ray (or null). Returns {x, y, tx, ty}. */
export function raycast(map, x0, y0, dx, dy, maxLen) {
  const n = Math.ceil(maxLen / 4);
  for (let i = 1; i <= n; i += 1) {
    const x = x0 + dx * i * 4;
    const y = y0 + dy * i * 4;
    const tx = Math.floor(x / TILE);
    const ty = Math.floor(y / TILE);
    if (solidAt(map, tx, ty)) return { x, y, tx, ty };
  }
  return null;
}

/** Move a box horizontally, stopping at solids. Returns true on a wall hit. */
export function moveX(map, e, dx) {
  if (dx === 0) return false;
  const y0 = Math.floor((e.y + 0.01) / TILE);
  const y1 = Math.floor((e.y + e.h - 0.01) / TILE);
  let nx = e.x + dx;
  if (dx > 0) {
    const tx = Math.floor((nx + e.w - 0.001) / TILE);
    for (let ty = y0; ty <= y1; ty += 1) {
      if (solidAt(map, tx, ty)) {
        e.x = tx * TILE - e.w;
        return true;
      }
    }
  } else {
    const tx = Math.floor(nx / TILE);
    for (let ty = y0; ty <= y1; ty += 1) {
      if (solidAt(map, tx, ty)) {
        e.x = (tx + 1) * TILE;
        return true;
      }
    }
  }
  e.x = nx;
  return false;
}

/**
 * Move a box vertically. Landing sets `e.onGround` and remembers what
 * it stands on (`e.groundTile`). `e.dropT > 0` lets feet pass through
 * one-way platforms. Returns "ground" | "ceiling" | null.
 */
export function moveY(map, e, dy) {
  e.onGround = false;
  e.groundTile = 0;
  if (dy === 0) return null;
  const x0 = Math.floor((e.x + 0.01) / TILE);
  const x1 = Math.floor((e.x + e.w - 0.01) / TILE);
  const ny = e.y + dy;
  if (dy > 0) {
    const footWas = e.y + e.h;
    const ty = Math.floor((ny + e.h - 0.001) / TILE);
    for (let tx = x0; tx <= x1; tx += 1) {
      const t = tileAt(map, tx, ty);
      const top = ty * TILE;
      if (isSolidTile(t) || (t === T.ONEWAY && !(e.dropT > 0) && footWas <= top + 0.5)) {
        e.y = top - e.h;
        e.onGround = true;
        e.groundTile = t;
        return "ground";
      }
    }
  } else {
    const ty = Math.floor(ny / TILE);
    for (let tx = x0; tx <= x1; tx += 1) {
      if (solidAt(map, tx, ty)) {
        e.y = (ty + 1) * TILE;
        return "ceiling";
      }
    }
  }
  e.y = ny;
  return null;
}

/** Is there floor under this box's feet (a tile or one-way)? */
export function groundBelow(map, e) {
  const ty = Math.floor((e.y + e.h + 1) / TILE);
  const x0 = Math.floor((e.x + 0.01) / TILE);
  const x1 = Math.floor((e.x + e.w - 0.01) / TILE);
  for (let tx = x0; tx <= x1; tx += 1) {
    const t = tileAt(map, tx, ty);
    if (isSolidTile(t) || t === T.ONEWAY) return true;
  }
  return false;
}

/** Ground ahead of a walker's leading edge — false at a ledge. */
export function ledgeAhead(map, e, dir) {
  const px = dir > 0 ? e.x + e.w + 2 : e.x - 2;
  const ty = Math.floor((e.y + e.h + 2) / TILE);
  const t = tileAt(map, Math.floor(px / TILE), ty);
  return !(isSolidTile(t) || t === T.ONEWAY);
}

/** Any hazard tile touching the (slightly shrunk) box? */
export function hazardUnder(map, e) {
  const x0 = Math.floor((e.x + 2) / TILE);
  const x1 = Math.floor((e.x + e.w - 2) / TILE);
  const y0 = Math.floor((e.y + 2) / TILE);
  const y1 = Math.floor((e.y + e.h - 1) / TILE);
  for (let ty = y0; ty <= y1; ty += 1)
    for (let tx = x0; tx <= x1; tx += 1) if (tileAt(map, tx, ty) === T.HAZARD) return true;
  return false;
}

/** Conveyor belts push whatever stands on them. */
export function conveyorPush(e) {
  if (e.groundTile === T.CONV_L) return -CONVEYOR_SPEED;
  if (e.groundTile === T.CONV_R) return CONVEYOR_SPEED;
  return 0;
}

/** Damage a breakable / glass tile; returns true when it shatters. */
export function damageTile(map, tx, ty, dmg) {
  const t = tileAt(map, tx, ty);
  if (t !== T.BREAK && t !== T.GLASS) return false;
  const key = ty * map.w + tx;
  const store = t === T.BREAK ? map.breakHp : map.glassHp;
  const hp = (store.get(key) ?? (t === T.BREAK ? 30 : 1)) - dmg;
  if (hp <= 0) {
    store.delete(key);
    map.data[key] = T.EMPTY;
    map.version = (map.version ?? 0) + 1;
    return true;
  }
  store.set(key, hp);
  return false;
}

/** Nearest floor y (tile top) at or below a world point, or null. */
export function floorBelow(map, x, y, maxTiles = 40) {
  const tx = Math.floor(x / TILE);
  let ty = Math.floor(y / TILE);
  for (let i = 0; i < maxTiles && ty < map.h; i += 1, ty += 1) {
    const t = tileAt(map, tx, ty);
    if (isSolidTile(t) || t === T.ONEWAY) return ty * TILE;
  }
  return null;
}
