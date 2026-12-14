/**
 * Navigation over the tile grid: which tiles a player-sized body can
 * stand on, and which of those it can reach from which by walking,
 * dropping or jumping. The graph is built once per map version (tiles
 * breaking or doors falling bump it). Things a player can always get
 * past — breakable walls, doors, gates, fan updrafts, mine-cart rails,
 * moving platforms — are painted in as passable or as ledges. Jump
 * reach is computed from the real physics, including low-gravity
 * halls. Level validation and the bots (warzone, sims) both path here.
 */

import { GRAVITY, JUMP_V, RUN_SPEED, T, TILE, isSolidTile } from "../core/constants.js";

const tileAt = (nm, tx, ty) => {
  if (tx < 0 || tx >= nm.w) return T.SOLID;
  if (ty < 0 || ty >= nm.h) return T.EMPTY;
  return nm.data[ty * nm.w + tx];
};
const solid = (nm, tx, ty) => isSolidTile(tileAt(nm, tx, ty));

/** Can a two-tile-tall body stand with its feet in row ty at column tx? */
export function standable(nm, tx, ty) {
  if (solid(nm, tx, ty) || solid(nm, tx, ty - 1)) return false;
  const below = tileAt(nm, tx, ty + 1);
  if (!(isSolidTile(below) || below === T.ONEWAY)) return false;
  if (tileAt(nm, tx, ty) === T.HAZARD || below === T.HAZARD) return false;
  return true;
}

const gravAt = (nm, tx) => {
  if (nm.lowG) for (const [x0, x1, g] of nm.lowG) if (tx >= x0 && tx < x1) return g;
  return nm.gravity ?? 1;
};

/** Time to land dy tiles below (negative = above) the take-off, or null. */
function landTime(dy, g) {
  const a = 0.5 * GRAVITY * g;
  const disc = JUMP_V * JUMP_V + 4 * a * dy * TILE;
  if (disc < 0) return null;
  return (JUMP_V + Math.sqrt(disc)) / (2 * a);
}

function clearArc(nm, tx, ty, dx, dy, g) {
  const a = 0.5 * GRAVITY * g;
  const tLand = landTime(dy, g);
  if (tLand == null) return false;
  const n = 12;
  for (let i = 1; i <= n; i += 1) {
    const t = (tLand * i) / n;
    const x = tx + 0.5 + dx * (i / n);
    const y = ty + 0.5 - (JUMP_V * t - a * t * t) / TILE;
    const cx = Math.floor(x);
    const cy = Math.floor(y);
    if (solid(nm, cx, cy) || solid(nm, cx, cy - 1)) return false;
  }
  return true;
}

function neighborsOf(nm, tx, ty) {
  const out = [];
  for (const dir of [-1, 1]) {
    const nx = tx + dir;
    if (standable(nm, nx, ty)) out.push({ tx: nx, ty, move: "walk" });
    else if (!solid(nm, nx, ty) && !solid(nm, nx, ty - 1)) {
      for (let fy = ty + 1; fy < nm.h; fy += 1) {
        if (solid(nm, nx, fy)) break;
        if (standable(nm, nx, fy)) {
          out.push({ tx: nx, ty: fy, move: "drop" });
          break;
        }
      }
    }
  }
  if (tileAt(nm, tx, ty + 1) === T.ONEWAY) {
    for (let fy = ty + 2; fy < nm.h; fy += 1) {
      if (solid(nm, tx, fy)) break;
      if (standable(nm, tx, fy)) {
        out.push({ tx, ty: fy, move: "dropthrough" });
        break;
      }
    }
  }
  // Jumps that start next to a low-gravity hall use its gravity too: the
  // arc spends most of its time inside.
  const gs = [...new Set([gravAt(nm, tx), gravAt(nm, tx + 3), gravAt(nm, tx - 3)])];
  const seenTargets = new Set();
  for (const g of gs) {
  const apex = (JUMP_V * JUMP_V) / (2 * GRAVITY * g);
  const maxRise = Math.floor(apex / TILE);
  for (let dy = -maxRise; dy <= 9; dy += 1) {
    const t = landTime(dy, g);
    if (t == null) continue;
    let reach = Math.floor((RUN_SPEED * t + 14) / TILE);
    if (dy < 0 && -dy * TILE > apex - 10) reach = Math.min(reach, 3);
    reach = Math.min(reach, g < 0.9 ? 14 : 8);
    for (let dx = -reach; dx <= reach; dx += 1) {
      if (dx === 0 && dy >= 0) continue;
      if (Math.abs(dx) <= 1 && dy === 0) continue;
      const nx = tx + dx;
      const ny = ty + dy;
      if (!standable(nm, nx, ny)) continue;
      const key = ny * nm.w + nx;
      if (seenTargets.has(key)) continue;
      if (!clearArc(nm, tx, ty, dx, dy, g)) continue;
      seenTargets.add(key);
      out.push({ tx: nx, ty: ny, move: "jump" });
    }
  }
  }
  return out;
}

/** A copy of the tile grid with passable obstacles cleared and prop ledges painted in. */
export function navMapOf(world) {
  const map = world.map;
  const nm = { w: map.w, h: map.h, data: new Uint8Array(map.data), gravity: world.level?.gravity ?? world.gravityMul ?? 1, lowG: world.level?.lowG ?? [], rides: [] };
  const setLedge = (tx, ty) => {
    if (tx < 0 || tx >= nm.w || ty < 0 || ty >= nm.h) return;
    const t = nm.data[ty * nm.w + tx];
    if (t === T.EMPTY || t === T.HAZARD || t === T.FG || t === T.BG) nm.data[ty * nm.w + tx] = T.ONEWAY;
  };
  // Breakable walls and glass can always be shot through.
  for (let i = 0; i < nm.data.length; i += 1) if (nm.data[i] === T.BREAK || nm.data[i] === T.GLASS) nm.data[i] = T.EMPTY;
  for (const pr of world.props) {
    if (pr.dead) continue;
    const d = pr.def;
    if (d.blocks) {
      // Doors fall to gunfire; gates open on their flag.
      const x0 = Math.floor((pr.x + 1) / TILE);
      const x1 = Math.floor((pr.x + pr.w - 1) / TILE);
      const y0 = Math.floor((pr.y + 1) / TILE);
      const y1 = Math.floor((pr.y + pr.h - 1) / TILE);
      for (let ty = y0; ty <= y1; ty += 1) for (let tx = x0; tx <= x1; tx += 1) if (tx >= 0 && tx < nm.w && ty >= 0 && ty < nm.h) nm.data[ty * nm.w + tx] = T.EMPTY;
      continue;
    }
    if (d.pad) {
      // Teleport pads: a ride to the twin pad, both ways.
      const twin = world.props.find((o) => o !== pr && o.def.pad && o.label === pr.label);
      if (twin) nm.rides.push({ x0: Math.floor((pr.x + pr.w / 2) / TILE), x1: Math.floor((pr.x + pr.w / 2) / TILE), fromRow: Math.floor((pr.y - 1) / TILE), toRow: Math.floor((twin.y - 1) / TILE), toX: Math.floor((twin.x + twin.w / 2) / TILE) });
      continue;
    }
    if (d.updraft) {
      // A fan lifts you: ledges every couple of rows above it.
      const cx = Math.floor((pr.x + pr.w / 2) / TILE);
      const top = Math.floor(pr.y / TILE);
      for (let ty = top; ty >= top - 10; ty -= 2) {
        setLedge(cx, ty);
        setLedge(cx + 1, ty);
      }
      continue;
    }
    if (!pr.solid) continue;
    const ox = pr.ox ?? pr.x;
    const oy = pr.oy ?? pr.y;
    const ty = Math.round(oy / TILE);
    const paint = (px, py) => {
      const row = Math.round(py / TILE);
      for (let tx = Math.floor(px / TILE); tx <= Math.floor((px + pr.w - 1) / TILE); tx += 1) setLedge(tx, row);
    };
    paint(ox, oy);
    if (d.cart) {
      const end = ox + (pr.mx || 400);
      for (let x = Math.min(ox, end); x <= Math.max(ox, end); x += TILE) paint(x, oy);
    } else if (d.mover && !d.elevator) {
      if (pr.my === 0 || pr.my == null) for (let x = Math.min(ox, ox + pr.mx); x <= Math.max(ox, ox + pr.mx); x += TILE) paint(x, oy);
      else {
        paint(ox + (pr.mx ?? 0), oy + pr.my);
        if (pr.mx) for (let x = Math.min(ox, ox + pr.mx); x <= Math.max(ox, ox + pr.mx); x += TILE) paint(x, oy + pr.my / 2);
      }
    } else if (d.elevator) {
      const dy = pr.elevatorTo ?? -160;
      paint(ox, oy + dy);
      nm.rides.push({ x0: Math.floor(ox / TILE), x1: Math.floor((ox + pr.w - 1) / TILE), fromRow: Math.round(oy / TILE) - 1, toRow: Math.round((oy + dy) / TILE) - 1 });
    }
    if (d.mover && !d.elevator && pr.my) {
      nm.rides.push({ x0: Math.floor(ox / TILE), x1: Math.floor((ox + pr.w - 1) / TILE), fromRow: Math.round(oy / TILE) - 1, toRow: Math.round((oy + pr.my) / TILE) - 1, both: true });
    }
    void ty;
  }
  return nm;
}

/** The full graph: adjacency for every standable tile. */
export function buildGraph(nm) {
  const adj = new Map();
  for (let ty = 1; ty < nm.h; ty += 1) {
    for (let tx = 0; tx < nm.w; tx += 1) {
      if (!standable(nm, tx, ty)) continue;
      adj.set(ty * nm.w + tx, neighborsOf(nm, tx, ty));
    }
  }
  // Elevators and vertical platforms carry you between their two ledges.
  for (const r of nm.rides ?? []) {
    for (let tx = r.x0; tx <= r.x1; tx += 1) {
      const dx = r.toX ?? tx;
      const a = adj.get(r.fromRow * nm.w + tx);
      const b = adj.get(r.toRow * nm.w + dx);
      if (a && standable(nm, dx, r.toRow)) a.push({ tx: dx, ty: r.toRow, move: "ride" });
      if (r.both && b && standable(nm, tx, r.fromRow)) b.push({ tx, ty: r.fromRow, move: "ride" });
    }
  }
  return { nm, adj, w: nm.w, h: nm.h };
}

/** Cached per world; rebuilt when tiles change or props come and go. */
export function graphOf(world) {
  const map = world.map;
  const sig = `${map.version ?? 0}:${world.props.length}`;
  if (!world._nav || world._nav.sig !== sig) world._nav = { sig, graph: buildGraph(navMapOf(world)) };
  return world._nav.graph;
}

export function snapDown(nm, tx, ty) {
  for (let y = ty; y < nm.h; y += 1) if (standable(nm, tx, y)) return { tx, ty: y };
  for (let y = ty - 1; y >= 0; y -= 1) if (standable(nm, tx, y)) return { tx, ty: y };
  return null;
}

const COST = { walk: 1, drop: 1.4, dropthrough: 1.6, jump: 2.5, ride: 2 };

/** Cheapest path between two tiles over the graph (walking beats hopping); null when unreachable. */
export function findPath(graph, from, to, o = {}) {
  const { nm, adj, w } = graph;
  if (!standable(nm, from.tx, from.ty)) from = snapDown(nm, from.tx, from.ty) ?? from;
  if (!standable(nm, to.tx, to.ty)) to = snapDown(nm, to.tx, to.ty) ?? to;
  const start = from.ty * w + from.tx;
  const goal = to.ty * w + to.tx;
  const prev = new Map([[start, null]]);
  const dist = new Map([[start, 0]]);
  const heap = [[0, start]];
  const push = (item) => {
    heap.push(item);
    let i = heap.length - 1;
    while (i > 0) {
      const j = (i - 1) >> 1;
      if (heap[j][0] <= heap[i][0]) break;
      [heap[i], heap[j]] = [heap[j], heap[i]];
      i = j;
    }
  };
  const pop = () => {
    const top = heap[0];
    const last = heap.pop();
    if (heap.length) {
      heap[0] = last;
      let i = 0;
      for (;;) {
        const l = i * 2 + 1;
        const r = l + 1;
        let m = i;
        if (l < heap.length && heap[l][0] < heap[m][0]) m = l;
        if (r < heap.length && heap[r][0] < heap[m][0]) m = r;
        if (m === i) break;
        [heap[i], heap[m]] = [heap[m], heap[i]];
        i = m;
      }
    }
    return top;
  };
  const minX = o.minX ?? -Infinity;
  const maxX = o.maxX ?? Infinity;
  while (heap.length) {
    const [d, cur] = pop();
    if (cur === goal) break;
    if (d > (dist.get(cur) ?? Infinity)) continue;
    const list = adj.get(cur);
    if (!list) continue;
    for (const nb of list) {
      if (nb.tx < minX || nb.tx > maxX) continue;
      const k = nb.ty * w + nb.tx;
      // Long jumps cost quadratically: bots (and players) land short ones reliably.
      const jdx = nb.move === "jump" ? Math.abs(nb.tx - (cur % w)) : 0;
      const nd = d + (COST[nb.move] ?? 1) + (nb.move === "jump" ? jdx * jdx * 0.6 + Math.abs(nb.ty - Math.floor(cur / w)) * 0.4 : 0);
      if (nd >= (dist.get(k) ?? Infinity)) continue;
      dist.set(k, nd);
      prev.set(k, { from: cur, move: nb.move });
      push([nd, k]);
    }
  }
  if (!prev.has(goal)) return null;
  const path = [];
  let k = goal;
  while (k != null) {
    const p = prev.get(k);
    path.push({ tx: k % w, ty: Math.floor(k / w), move: p?.move ?? "start" });
    k = p ? p.from : null;
  }
  return path.reverse();
}

/** Every tile reachable from a start (a Set of ty*w+tx keys). */
export function reachable(graph, from) {
  const { nm, adj, w } = graph;
  if (!standable(nm, from.tx, from.ty)) from = snapDown(nm, from.tx, from.ty) ?? from;
  const start = from.ty * w + from.tx;
  const seen = new Set([start]);
  const queue = [start];
  let head = 0;
  while (head < queue.length) {
    const cur = queue[head++];
    for (const nb of adj.get(cur) ?? []) {
      const k = nb.ty * w + nb.tx;
      if (!seen.has(k)) {
        seen.add(k);
        queue.push(k);
      }
    }
  }
  return seen;
}

export const feetTile = (e) => ({ tx: Math.floor((e.x + e.w / 2) / TILE), ty: Math.floor((e.y + e.h - 1) / TILE) });
