/**
 * The bot brain: a navigating runner that paths over the nav graph,
 * follows waypoints (walk, drop, jump, ride), shoots what is hostile
 * and nearby, fights inside locked arenas, and in Warzone hunts
 * capture points and enemy players. Used by the sims and to fill empty
 * seats online.
 */

import { TILE } from "../core/constants.js";
import { makeInput } from "./input.js";
import { feetTile, findPath, graphOf } from "./nav.js";
import { lineClear } from "./tiles.js";

export function createBotBrain(opts = {}) {
  const dbg = {};
  let path = null;
  let pi = 0;
  let replanT = 0;
  let jumpHold = 0;
  let stuck = 0;
  let lastX = 0;
  let goalKey = null;
  let strafeT = 0;
  let strafeDir = 1;
  const skill = opts.skill ?? 0.7; // 0..1: aim, reaction, dodging

  const pickGoal = (world, p) => {
    if (opts.goalX != null) return { x: opts.goalX, key: `x${opts.goalX}` };
    if (world.mode === "warzone") {
      // Nearest point we do not hold, else the nearest enemy, else roam.
      let best = null;
      let bd = Infinity;
      for (const pr of world.props) {
        if (!pr.capture || pr.dead) continue;
        if (pr.capture.owner === p.team && pr.capture.progress >= 1) continue;
        const d = Math.abs(pr.x + pr.w / 2 - (p.x + p.w / 2)) + Math.abs(pr.y - p.y) * 0.5;
        if (d < bd) {
          bd = d;
          best = pr;
        }
      }
      if (best) return { x: best.x + best.w / 2, y: best.y + best.h, key: `flag${best.label}` };
      const foe = world.players.find((o) => o.team !== p.team && !o.dead);
      if (foe) return { x: foe.x + foe.w / 2, y: foe.y + foe.h, key: `foe${foe.id}` };
      return { x: world.map.w * TILE / 2, key: "mid" };
    }
    return { x: world.exitX ?? world.map.w * TILE - 40, key: "exit" };
  };

  const brain = (world, p) => {
    const inp = makeInput();
    if (p.dead || p.downed) return inp;
    const map = world.map;
    const feet = feetTile(p);
    const goal = pickGoal(world, p);
    if (goalKey !== goal.key) {
      goalKey = goal.key;
      path = null;
    }

    // Threats: enemies and, in warzone, players of other teams.
    let target = null;
    let bd = 240 + skill * 60;
    const consider = (e) => {
      const dx = e.x + e.w / 2 - (p.x + p.w / 2);
      const dy = e.y + e.h / 2 - (p.y + p.h / 2);
      const d = Math.hypot(dx, dy);
      if (d < bd && lineClear(map, p.x + p.w / 2, p.y + 8, e.x + e.w / 2, e.y + e.h / 2)) {
        bd = d;
        target = { dx, dy, e };
      }
    };
    for (const e of world.enemies) if (!e.dead && !e.dying && e.spawnT <= 0 && e.team !== p.team) consider(e);
    for (const o of world.players) if (o !== p && !o.dead && !o.downed && o.team !== p.team && o.spawnProt <= 0) consider(o);
    if (world.boss && !world.boss.dead && !world.boss.dying) {
      const b = world.boss;
      target = { dx: b.x + b.w / 2 - (p.x + p.w / 2), dy: b.y + b.h / 2 - (p.y + p.h / 2), e: b };
    }
    if (target) {
      inp.fire = world.tick % 2 === 0 && world.rng.next() < 0.6 + skill * 0.4;
      const ax = Math.abs(target.dx);
      if (Math.abs(target.dy) > ax * 0.45 && target.dy < 0 && ax > 20) inp.my = -1;
      else if (Math.abs(target.dy) > ax * 0.7 && target.dy < 0) inp.my = -1;
      else if (target.dy > ax * 0.7 && !p.onGround) inp.my = 1;
    }

    // Locked arena or a warzone brawl: hold ground, face the threat, strafe and dash.
    const lock = world.cam.lock;
    const brawl = world.mode === "warzone" && target && target.e.kind === "player" && bd < 150;
    if ((lock && world.mode !== "warzone") || brawl) {
      if (target) {
        const want = target.dx > 0 ? 1 : -1;
        const tooClose = Math.abs(target.dx) < 60;
        strafeT -= 1;
        if (strafeT <= 0) {
          strafeT = 20 + Math.floor(world.rng.next() * 40);
          strafeDir = world.rng.next() < 0.5 ? -1 : 1;
        }
        const b = world.playerBounds;
        const cornered = b && (p.x <= b.x0 + 6 || p.x + p.w >= b.x1 - 6);
        inp.mx = tooClose ? (cornered ? want : -want) : Math.abs(target.dx) > 120 ? want : brawl ? strafeDir : 0;
        if (tooClose && cornered && p.onGround && world.tick % 20 === 0) inp.jump = true;
        if (inp.mx === 0 || (brawl && Math.sign(inp.mx) !== want)) {
          inp.lock = true;
          if (p.facing !== want) inp.mx = want;
        }
        if (tooClose && p.onGround && world.tick % 30 === 0 && world.rng.next() < skill) inp.dash = true;
        if (brawl && p.onGround && world.tick % 45 === 0 && world.rng.next() < skill * 0.6) inp.jump = true;
      }
      if (world.tick % 200 < 4 && target) inp.gren = true;
      if (p.weapons[p.cur].ammo === 0) inp.reload = true;
      inp.act = true;
      dbg.mode = "fight";
      return inp;
    }

    // Plan a path to the goal.
    replanT -= 1;
    if (!path || replanT <= 0 || pi >= path.length) {
      const g = { tx: Math.floor(goal.x / TILE), ty: goal.y != null ? Math.floor((goal.y - 1) / TILE) : feet.ty };
      path = findPath(graphOf(world), feet, g);
      pi = 1;
      replanT = 90;
    }
    if (path && pi < path.length) {
      let wp = path[pi];
      if (feet.tx === wp.tx && feet.ty === wp.ty && pi < path.length - 1) {
        pi += 1;
        wp = path[pi];
      }
      const wx = wp.tx * TILE + 8;
      const dx = wx - (p.x + p.w / 2);
      inp.mx = Math.abs(dx) < 2 ? 0 : Math.sign(dx);
      if (wp.move === "ride") {
        inp.mx = Math.abs(dx) < 4 ? 0 : Math.sign(dx);
        jumpHold = 0;
        stuck = 0;
        if (feet.ty === wp.ty && Math.abs(dx) < 10) pi += 1;
        if (p.weapons[p.cur].ammo === 0) inp.reload = true;
        inp.act = true;
        dbg.pi = pi;
        dbg.wp = wp;
        return inp;
      }
      if (wp.move === "jump") {
        const origin = path[pi - 1] ?? feet;
        const dir = Math.sign(wp.tx - origin.tx) || p.facing;
        const edgeX = origin.tx * TILE + (dir > 0 ? TILE - 6 : 6);
        const centerX = p.x + p.w / 2;
        const short = Math.abs(wp.tx - origin.tx) <= 1;
        const atEdge = short || wp.tx === origin.tx || (dir > 0 ? centerX >= edgeX - 5 : centerX <= edgeX + 5);
        inp.mx = p.onGround ? (short ? (Math.abs(dx) < 4 ? 0 : Math.sign(dx)) : dir) : Math.abs(dx) < 5 ? 0 : Math.sign(dx);
        if ((p.onGround || p.coyote > 0) && jumpHold <= 0 && atEdge) jumpHold = wp.ty < feet.ty ? 18 : 12;
        if (wp.ty >= feet.ty && Math.abs(dx) < 10 && !p.onGround) jumpHold = 0;
      } else if (wp.move === "dropthrough" && p.onGround) {
        inp.my = 1;
        inp.jump = true;
      }
      if (wp.ty < feet.ty - 1 && p.onGround && Math.abs(dx) < 20 && wp.move !== "jump") jumpHold = 16;
      if (jumpHold > 0) {
        inp.jump = true;
        jumpHold -= 1;
      }
      if (feet.tx === wp.tx && feet.ty === wp.ty && p.onGround) {
        pi += 1;
        jumpHold = 0;
      }
    } else {
      inp.mx = goal.x > p.x ? 1 : -1;
      if (p.onGround && world.tick % 40 === 0) jumpHold = 14;
      if (jumpHold > 0) {
        inp.jump = true;
        jumpHold -= 1;
      }
    }
    // A breakable wall or a door ahead: shoot it down.
    const dirAhead = inp.mx || p.facing;
    const ax = Math.floor((p.x + (dirAhead > 0 ? p.w + 3 : -3)) / TILE);
    const ay = Math.floor((p.y + p.h / 2) / TILE);
    const tAhead = map.data[ay * map.w + ax];
    const propAhead = world.props.some((pr) => pr.def.blocks && !pr.dead && pr.x < p.x + p.w + 6 && pr.x + pr.w > p.x - 6 && pr.y < p.y + p.h && pr.y + pr.h > p.y);
    if (tAhead === 4 || tAhead === 11 || propAhead) {
      inp.fire = world.tick % 2 === 0;
      inp.mx = dirAhead;
      inp.lock = true;
      target = null;
    }
    if (target && Math.abs(target.dx) < 90 && Math.sign(target.dx) !== Math.sign(inp.mx || 1)) {
      inp.mx = Math.sign(target.dx) || 1;
      inp.lock = true;
      jumpHold = 0;
    }
    if (Math.abs(p.x - lastX) < 0.3 && inp.mx !== 0) stuck += 1;
    else stuck = 0;
    lastX = p.x;
    if (stuck > 45) {
      jumpHold = 16;
      inp.dash = true;
      stuck = 0;
      replanT = 0;
    }
    if (world.tick % 400 === 0 && target) inp.gren = true;
    if (p.weapons[p.cur].ammo === 0) inp.reload = true;
    inp.act = true;
    dbg.pi = pi;
    dbg.wp = path?.[pi];
    dbg.pathLen = path?.length;
    dbg.feet = feet;
    dbg.mx = inp.mx;
    dbg.jump = inp.jump;
    dbg.mode = "travel";
    return inp;
  };
  brain.dbg = dbg;
  return brain;
}
