/**
 * The client side of a match: a local copy of the level that is never
 * stepped as a whole. The local player is predicted with the same
 * controller the host runs and reconciled against each snapshot by
 * replaying unacknowledged inputs; everyone and everything else is
 * interpolated between the last two snapshots, a little behind the
 * host, so motion stays smooth through jitter.
 */

import { DT, TILE } from "../core/constants.js";
import { createWorld } from "../engine/world.js";
import { stepPlayer } from "../engine/player.js";
import { INTERP_DELAY, SNAP_EVERY, decodeInputs, encodeInputs } from "./protocol.js";
import { decodePlayer } from "./protocol.js";
import { createWarzone } from "../engine/warzone.js";
import { WEAPONS } from "../content/weapons.js";

export function createClient({ level, mode, players, seed, localId, mapId, teamSize }) {
  let world;
  if (mode === "warzone") world = createWarzone({ mapId, teamSize, players, seed, localId }).world;
  else world = createWorld({ level, mode, players, seed, opts: { lives: mode === "coop" ? 5 : 3 } });
  world.hooks = {}; // the authority runs the rules; we only mirror them
  world.localTeam = world.players.find((p) => p.id === localId)?.team ?? 0;
  world.netClient = true;

  const me = world.players.find((p) => p.id === localId);
  let seq = 0;
  const pending = []; // [seq, input] not yet acknowledged
  let prevSnap = null;
  let lastSnap = null;
  let lastSnapAt = 0; // local time when lastSnap arrived
  let lastSnapTick = -1;
  let renderT = 0; // local clock
  const enemyById = () => {
    const m = new Map();
    for (const e of world.enemies) m.set(e.id, e);
    return m;
  };

  /** Apply everything authoritative from a snapshot. */
  const apply = (snap) => {
    if (snap.tick <= lastSnapTick) return;
    prevSnap = lastSnap;
    lastSnap = snap;
    lastSnapTick = snap.tick;
    lastSnapAt = renderT;
    // Players: remote ones take the snapshot; the local one reconciles.
    for (const ps of snap.p) {
      let p = world.players.find((x) => x.id === ps.id);
      if (!p) continue;
      if (p.id === localId) {
        const before = { x: p.x, y: p.y };
        decodePlayer(p, ps);
        const ack = snap.ack?.[localId] ?? -1;
        while (pending.length && pending[0][0] <= ack) pending.shift();
        // Replay what the host has not seen yet.
        applyProps(snap);
        for (const [, inp] of pending) stepPlayer(world, p, inp);
        p.netError = Math.hypot(p.x - before.x, p.y - before.y);
      } else {
        decodePlayer(p, ps);
        p.netFrom = { x: p.x, y: p.y };
      }
    }
    // Enemies: reconcile the list to the snapshot.
    const byId = enemyById();
    const keep = new Set();
    for (const es of snap.e) {
      keep.add(es.id);
      let e = byId.get(es.id);
      if (!e) {
        try {
          e = world.spawnEnemy(es.type, es.x + (es.w ?? 12) / 2, es.y + (es.h ?? 26), { awake: true, alert: true });
        } catch {
          continue;
        }
        e.id = es.id;
        e.def = e.def; // keep def
      }
      const px = e.x;
      const py = e.y;
      Object.assign(e, es);
      if (es.parts && e.parts) es.parts.forEach((v, i) => {
        if (e.parts[i]) {
          e.parts[i].hp = v[0];
          e.parts[i].dead = !!v[1];
        }
      });
      if (es.laserTo) e.laserTo = { x: es.laserTo[0], y: es.laserTo[1] };
      e.netFrom = { x: px, y: py };
      e.awake = true;
      if (es.boss) world.boss = e;
    }
    for (let i = world.enemies.length - 1; i >= 0; i -= 1) if (!keep.has(world.enemies[i].id)) world.enemies.splice(i, 1);
    world.bossBars = world.enemies.filter((e) => snap.m.bars?.includes(e.id));
    // Projectiles, grenades, pickups: mirror the pools by slot index.
    mirrorPool(world.projectiles, snap.b, (b, a) => {
      b.x = a[1]; b.y = a[2]; b.vx = a[3]; b.vy = a[4]; b.kind = a[5]; b.size = a[6]; b.color = a[7]; b.team = a[8]; b.age = a[9]; b.life = a[10]; b.px = a[11]; b.py = a[12]; b.big = !!a[13];
    });
    mirrorPool(world.grenades, snap.g, (g, a) => {
      g.x = a[1]; g.y = a[2]; g.spin = a[3]; g.type = a[4]; g.fuse = a[5]; g.team = a[6];
    });
    mirrorPool(world.pickups, snap.k, (k, a) => {
      k.kind = a[1]; k.wid = a[2]; k.x = a[3]; k.y = a[4]; k.value = a[5]; k.life = a[6] < 0 ? Infinity : a[6]; k.t = a[7]; k.placed = !!a[8]; k.w = k.kind === "weapon" ? 16 : 10; k.h = 10;
    });
    applyProps(snap);
    world.zones = snap.z.map((z) => ({ ...z }));
    // Globals.
    const m = snap.m;
    Object.assign(world, { score: m.score, scrap: m.scrap, combo: m.combo, comboT: m.comboT, kills: m.kills, lives: m.lives, phase: m.phase, cpIndex: m.cp, exitOpen: m.exitOpen, bossDead: m.bossDead, flags: m.flags, teamScores: m.teamScores, matchTimer: m.matchTimer, matchPhase: m.matchPhase, countdownT: m.countdownT, countdown: m.countdown, darkness: m.darkness, gravityMul: m.gravityMul, levelTime: m.levelTime, intel: m.intel, secretsFound: m.secretsFound, feed: m.feed, stats: m.stats, winner: m.winner, noDeaths: m.noDeaths });
    world.cam.lock = m.lock;
    if (mode !== "warzone") {
      world.cam.x = m.camX;
      world.cam.y = m.camY;
    }
    world.boss = m.bossId != null ? world.enemies.find((e) => e.id === m.bossId) ?? null : null;
    // Events for sound and effects.
    for (const ev of snap.ev) world.events.push(ev);
    world.netStalled = false;
  };

  function applyProps(snap) {
    for (const ps of snap.pr) {
      const pr = world.props.find((x) => x.id === ps.id);
      if (!pr) continue;
      pr.dx = ps.x - pr.x;
      pr.dy = ps.y - pr.y;
      pr.x = ps.x;
      pr.y = ps.y;
      pr.hp = ps.hp;
      pr.dead = !!ps.dead;
      pr.on = !!ps.on;
      pr.used = !!ps.used;
      pr.opened = !!ps.opened;
      pr.active = !!ps.active;
      pr.falling = !!ps.fall;
      pr.stood = ps.stood ?? 0;
      pr.rolling = !!ps.rolling;
      pr.t = ps.t ?? pr.t;
      pr.cd = ps.cd ?? 0;
      if (ps.cap && pr.capture) {
        pr.capture.team = ps.cap[0];
        pr.capture.progress = ps.cap[1];
        pr.capture.owner = ps.cap[2];
      }
      if (pr.def.blocks) syncBlock(pr);
    }
  }

  function syncBlock(pr) {
    // Doors and gates: mirror their tiles so the local prediction bumps into them.
    const open = pr.dead || pr.opened;
    const x0 = Math.floor((pr.x + 1) / TILE);
    const x1 = Math.floor((pr.x + pr.w - 1) / TILE);
    const y0 = Math.floor((pr.y + 1) / TILE);
    const y1 = Math.floor((pr.y + pr.h - 1) / TILE);
    for (let ty = y0; ty <= y1; ty += 1) for (let tx = x0; tx <= x1; tx += 1) if (tx >= 0 && tx < world.map.w && ty >= 0 && ty < world.map.h) world.map.data[ty * world.map.w + tx] = open ? 0 : 1;
  }

  function mirrorPool(pool, list, fill) {
    const live = new Set();
    for (const a of list) {
      const it = pool.items[a[0]];
      if (!it) continue;
      pool.activate(it);
      fill(it, a);
      live.add(a[0]);
    }
    for (const it of pool.items) if (it.active && !live.has(it.pi)) pool.release(it);
  }

  return {
    world,
    localId,
    /** One local tick: predict, record, and hand back the message to send. */
    step(input) {
      renderT += DT;
      seq += 1;
      pending.push([seq, input]);
      if (pending.length > 120) pending.shift();
      if (me && !me.dead) stepPlayer(world, me, input);
      else if (me) me.respawnT -= DT;
      // Cosmetic motion between snapshots: shots keep flying, timers tick.
      world.projectiles.forEach((b) => {
        b.px = b.x;
        b.py = b.y;
        b.x += b.vx * DT;
        b.y += b.vy * DT;
        b.age += DT;
      });
      for (const e of world.enemies) e.animT += DT;
      world.time += DT;
      world.tick += 1;
      const batch = pending.slice(-3);
      return encodeInputs(localId, batch);
    },
    /** Interpolate remote actors toward the newest snapshot. */
    frame(dt) {
      const k = 1 - Math.exp(-dt * 18);
      for (const p of world.players) {
        if (p.id === localId || !p.netFrom) continue;
        // Remote players glide to their snapshot position.
        p.netFrom.x += (p.x - p.netFrom.x) * k;
        p.netFrom.y += (p.y - p.netFrom.y) * k;
      }
      const stale = renderT - lastSnapAt;
      world.netStalled = lastSnap != null && stale > 2;
      world.netAge = stale;
    },
    apply,
    decodeInputs,
    get pendingCount() {
      return pending.length;
    },
    get stalledFor() {
      return renderT - lastSnapAt;
    },
    hasSnapshot: () => !!lastSnap,
  };
}

export { SNAP_EVERY, INTERP_DELAY, WEAPONS };
