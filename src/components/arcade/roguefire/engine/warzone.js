/**
 * Warzone rules on top of the world: two teams, a five-minute clock,
 * captures, elite drops, equipment kills, respawns with spawn protection
 * and a scoreboard. Runs on whichever peer is the match authority.
 */

import { DT, TEAM, TILE } from "../core/constants.js";
import { cx } from "../core/math.js";
import { createWorld } from "./world.js";
import { respawnPlayer } from "./player.js";
import { createBotBrain } from "./bot.js";
import { mapById } from "../content/warzone-maps.js";

export const MATCH_LEN = 300;
export const POINTS = { kill: 100, capture: 150, hold: 5, elite: 250, equipment: 200, domination: 300 };
export const RESPAWN = 4;

const BOT_NAMES = ["Vex", "Juno", "Kade", "Orrin", "Sable", "Ilse", "Brom", "Tamsin"];

export function createWarzone({ mapId = "yard", teamSize = 2, players = [], seed = 1, localId = 0, mods = null }) {
  const map = mapById(mapId);
  const level = map.build();
  // Fill each team to size with bots.
  const roster = players.map((p, i) => ({ ...p, id: p.id ?? i }));
  let nextId = roster.length ? Math.max(...roster.map((r) => r.id)) + 1 : 0;
  let botI = 0;
  for (const team of [TEAM.ALPHA, TEAM.BRAVO]) {
    while (roster.filter((r) => r.team === team).length < teamSize) {
      roster.push({ id: nextId++, name: BOT_NAMES[botI++ % BOT_NAMES.length], team, bot: true, skin: team === TEAM.ALPHA ? 0 : 1 });
    }
  }
  const specs = roster.map((r, i) => ({ id: r.id, slot: i, name: r.name, team: r.team, bot: r.bot, skin: r.skin ?? 0, loadout: r.loadout ?? { weapons: ["rifle", "smg"], grenade: "frag" }, mods: r.mods ?? mods ?? undefined, wmods: r.wmods ?? null, lives: 0 }));
  const world = createWorld({ level, mode: "warzone", players: specs, seed, opts: { lives: 0, hooks: {} } });
  world.teamScores = [0, 0];
  world.matchTimer = MATCH_LEN;
  world.feed = [];
  world.matchPhase = "countdown";
  world.countdownT = 3;
  world.eliteT = 45;
  world.localTeam = world.players.find((p) => p.id === localId)?.team ?? TEAM.ALPHA;
  world.canRevive = false;
  world.leash = false;
  world.winner = null;
  world.stats = {};
  for (const p of world.players) world.stats[p.id] = { kills: 0, deaths: 0, captures: 0, points: 0, elites: 0, equipment: 0 };
  let evCursor = 0;

  const spawnFor = (p) => {
    // A standable column within the team's base band, nearest the edge first.
    const cols = [];
    const w = world.map.w;
    for (let i = 2; i < 12; i += 1) cols.push(p.team === TEAM.ALPHA ? i : w - 1 - i);
    const start = Math.floor(world.rng.next() * cols.length);
    for (let n = 0; n < cols.length; n += 1) {
      const tx = cols[(start + n) % cols.length];
      for (let ty = 1; ty < world.map.h; ty += 1) {
        const t = world.map.data[ty * w + tx];
        const above = world.map.data[(ty - 1) * w + tx];
        const above2 = ty >= 2 ? world.map.data[(ty - 2) * w + tx] : 0;
        if ((t === 1 || t === 2) && above === 0 && above2 === 0) return { x: tx * TILE + 8, y: ty * TILE };
      }
    }
    return { x: p.team === TEAM.ALPHA ? 40 : w * TILE - 40, y: world.map.h * TILE - 4 * TILE };
  };
  world.spawnFor = spawnFor;

  // Place everyone at their base and give bots brains.
  for (const p of world.players) {
    const s = spawnFor(p);
    respawnPlayer(world, p, s.x, s.y, { inv: 0, prot: 0, facing: p.team === TEAM.ALPHA ? 1 : -1 });
    p.spawnProt = 3;
    if (p.bot) world.setBrain(p.id, createBotBrain({ skill: 0.55 + world.rng.float(0, 0.35) }));
  }

  const award = (team, pts, why, x, y) => {
    const ti = team === TEAM.ALPHA ? 0 : 1;
    world.teamScores[ti] += pts;
    world.emit({ type: "points", team, pts, why, x, y });
  };
  const creditPlayer = (pid, pts, key) => {
    const s = world.stats[pid];
    if (!s) return;
    s.points += pts;
    if (key) s[key] += 1;
    const p = world.players.find((x) => x.id === pid);
    if (p) p.score += pts;
  };
  const feed = (killer, victim, how, killerTeam, victimTeam) => {
    world.feed.unshift({ id: world.tick, killer, victim, how, killerTeam, victimTeam, t: 0 });
    if (world.feed.length > 5) world.feed.pop();
  };

  world.hooks.respawn = (w, p) => {
    if (w.matchPhase !== "play") return;
    if (p.respawnT > -RESPAWN + 1.4) return; // respawnT counts down from 1.4; wait the full delay
    const s = spawnFor(p);
    respawnPlayer(w, p, s.x, s.y, { inv: 0, prot: 2, facing: p.team === TEAM.ALPHA ? 1 : -1 });
  };

  world.hooks.step = (w) => {
    // Feed fade.
    for (let i = w.feed.length - 1; i >= 0; i -= 1) {
      w.feed[i].t += DT;
      if (w.feed[i].t > 6) w.feed.splice(i, 1);
    }
    if (w.matchPhase === "countdown") {
      w.countdownT -= DT;
      for (const p of w.players) {
        p.vx = 0;
        p.stunT = 0.2;
      }
      if (w.countdownT <= 0) {
        w.matchPhase = "play";
        w.emit({ type: "matchStart" });
      }
      return;
    }
    if (w.matchPhase !== "play") return;
    w.matchTimer -= DT;
    // Captures.
    const flags = w.props.filter((pr) => pr.capture && !pr.dead);
    let alphaAll = flags.length > 0;
    let bravoAll = flags.length > 0;
    for (const f of flags) {
      const c = f.capture;
      let alpha = 0;
      let bravo = 0;
      for (const p of w.players) {
        if (p.dead || p.downed) continue;
        if (Math.abs(cx(p) - (f.x + f.w / 2)) < 34 && Math.abs(p.y + p.h - (f.y + f.h)) < 40) {
          if (p.team === TEAM.ALPHA) alpha += 1;
          else bravo += 1;
        }
      }
      const contesting = alpha > 0 && bravo > 0;
      const team = alpha > 0 ? TEAM.ALPHA : bravo > 0 ? TEAM.BRAVO : null;
      if (!contesting && team && team !== c.owner) {
        if (c.team !== team) {
          c.team = team;
          c.progress = 0;
        }
        c.progress += DT / 4;
        if (w.tick % 30 === 0) w.emit({ type: "capturing", team, x: f.x, y: f.y, label: f.label, progress: c.progress });
        if (c.progress >= 1) {
          c.progress = 1;
          c.owner = team;
          award(team, POINTS.capture, "capture", f.x, f.y);
          for (const p of w.players) if (!p.dead && p.team === team && Math.abs(cx(p) - (f.x + f.w / 2)) < 34) creditPlayer(p.id, POINTS.capture, "captures");
          w.emit({ type: "capture", team, text: `${team === TEAM.ALPHA ? "ALPHA" : "BRAVO"} TOOK ${f.label}`, x: f.x, y: f.y, label: f.label });
        }
      } else if (!contesting && !team && c.owner == null && c.progress > 0) c.progress = Math.max(0, c.progress - DT / 8);
      if (c.owner != null && (w.tick % 60 === 0)) award(c.owner, POINTS.hold, "hold");
      if (c.owner !== TEAM.ALPHA) alphaAll = false;
      if (c.owner !== TEAM.BRAVO) bravoAll = false;
    }
    if ((alphaAll || bravoAll) && w.tick % 600 === 0) {
      const team = alphaAll ? TEAM.ALPHA : TEAM.BRAVO;
      award(team, POINTS.domination, "domination");
      w.emit({ type: "event", title: "DOMINATION", sub: team === TEAM.ALPHA ? "alpha holds everything" : "bravo holds everything" });
    }
    // Elites drop at the centre now and then.
    w.eliteT -= DT;
    if (w.eliteT <= 0) {
      w.eliteT = 40 + w.rng.float(0, 20);
      const mid = (w.map.w * TILE) / 2;
      const type = w.rng.pick(["heavy", "robot", "mech", "shield"]);
      const e = w.spawnEnemy(type, mid + w.rng.float(-80, 80), w.cam.y - 20, { awake: true, alert: true, drop: true, elite: true, team: TEAM.ENEMY });
      e.noStagger = true;
      w.emit({ type: "event", title: "ELITE DROP", sub: "250 points, centre" });
    }
    // Scoring from events.
    const events = w.events;
    for (; evCursor < events.length; evCursor += 1) {
      const ev = events[evCursor];
      if (ev.type === "playerDead") {
        const victim = w.players.find((p) => p.id === ev.pid);
        const killer = victim?.lastHitBy;
        w.stats[ev.pid].deaths += 1;
        if (killer && killer.kind === "player" && killer.team !== victim.team) {
          award(killer.team, POINTS.kill, "kill", ev.x, ev.y);
          creditPlayer(killer.id, POINTS.kill, "kills");
          feed(killer.name, victim.name, "eliminated", killer.team, victim.team);
        } else feed(victim.name, victim.name, "fell", victim.team, victim.team);
      } else if (ev.type === "kill" && ev.team != null && ev.pid != null && ev.elite) {
        award(ev.team, POINTS.elite, "elite", ev.x, ev.y);
        creditPlayer(ev.pid, POINTS.elite, "elites");
        feed(ev.killer ?? "?", "ELITE", "destroyed", ev.team, TEAM.ENEMY);
      } else if (ev.type === "propKill" && ev.ptype === "generator") {
        const owner = w.props.find((pr) => pr.type === "generator" && pr.dead && pr.label);
        void owner;
        award(ev.team, POINTS.equipment, "equipment");
        creditPlayer(ev.pid, POINTS.equipment, "equipment");
        feed(w.players.find((p) => p.id === ev.pid)?.name ?? "?", "GENERATOR", "wrecked", ev.team, ev.team === TEAM.ALPHA ? TEAM.BRAVO : TEAM.ALPHA);
      }
    }
    if (evCursor > 2000) evCursor = events.length;
    // Respawn the generators and supplies slowly so equipment stays a target.
    if (w.tick % 1800 === 0) for (const pr of w.props) if (pr.dead && (pr.type === "generator" || pr.type === "supply")) { pr.dead = false; pr.hp = pr.hpMax; pr.t = 0; }
    if (w.matchTimer <= 0) {
      w.matchTimer = 0;
      w.matchPhase = "over";
      w.winner = w.teamScores[0] === w.teamScores[1] ? null : w.teamScores[0] > w.teamScores[1] ? TEAM.ALPHA : TEAM.BRAVO;
      w.phase = "cleared";
      w.emit({ type: "matchEnd", scores: w.teamScores.slice(), winner: w.winner });
    }
  };
  // The world's events array is drained by the runtime each frame; the
  // scoring cursor above must therefore see events before the drain.
  const origDrain = world.drain;
  world.drain = () => {
    const out = origDrain();
    evCursor = 0;
    return out;
  };

  return { world, roster, level, map };
}

/** Scoreboard rows sorted by points, per team. */
export function scoreboard(world) {
  const rows = world.players.map((p) => ({ id: p.id, name: p.name, team: p.team, bot: p.bot, ...world.stats[p.id] })).sort((a, b) => b.points - a.points);
  return { alpha: rows.filter((r) => r.team === TEAM.ALPHA), bravo: rows.filter((r) => r.team === TEAM.BRAVO), scores: world.teamScores.slice(), winner: world.winner };
}
