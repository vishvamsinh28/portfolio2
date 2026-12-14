/**
 * Resume smoke: run a level until an automatic checkpoint drops, kill
 * something, break a crate, snapshot the world, rebuild it from the
 * level and seed, apply the snapshot and check the run picks up where
 * it left off. Then the same for an endless sector.
 */
import { createWorld } from "../engine/world.js";
import { getLevel } from "../content/levels/index.js";
import { buildSector, scalingFor } from "../content/endless.js";
import { captureWorld, applyWorld } from "../engine/snapshot.js";
import { killEnemy } from "../engine/enemies.js";
import { makeInput } from "../engine/input.js";
import { floorBelow } from "../engine/tiles.js";
import { runnerBrain } from "./bot.mjs";

let failed = false;
const check = (ok, msg) => {
  console.log(`${ok ? "ok " : "FAIL"} ${msg}`);
  if (!ok) failed = true;
};
const spec = {
  id: 0,
  slot: 0,
  name: "Sim",
  skin: 0,
  loadout: { weapons: ["rifle", "smg"], grenade: "frag" },
};

function runUntilAutoCheckpoint(w, maxTicks) {
  const p = w.players[0];
  p.godMode = true; // the checkpoint rule is what we test, not survival
  w.setBrain(0, runnerBrain());
  let auto = null;
  let ticks = 0;
  const drain = () => {
    for (const ev of w.drain())
      if (ev.type === "checkpoint" && ev.auto)
        auto = { x: ev.x, y: ev.y, tick: ticks };
  };
  while (ticks < maxTicks && !auto) {
    w.step({});
    drain();
    ticks += 1;
  }
  if (auto) return auto;
  // The bot can stall on a platforming spot; the rule itself is what matters,
  // so carry the player forward along the floor until a checkpoint drops.
  w.setBrain(0, null);
  for (let x = w.startX + 520; x < w.exitX - 100 && !auto; x += 48) {
    const fy = floorBelow(w.map, x, 0);
    if (fy == null) continue;
    p.x = x - p.w / 2;
    p.y = fy - p.h;
    p.vx = 0;
    p.vy = 0;
    p.dead = false;
    for (let i = 0; i < 4 && !auto; i += 1) {
      w.step({ 0: makeInput() });
      drain();
      ticks += 1;
    }
  }
  return auto;
}

function roundTrip(label, make) {
  const w = make();
  const p = w.players[0];
  const auto = runUntilAutoCheckpoint(w, 60 * 60);
  check(
    !!auto,
    `${label}: automatic checkpoint dropped${auto ? ` at x=${Math.round(auto.x)} after ${(auto.tick / 60).toFixed(1)}s` : ""}`,
  );
  if (!auto) return;
  // Change the world: kill the nearest enemy ahead, break the nearest crate.
  const e = w.enemies.find((x) => !x.dead && x.x > p.x);
  if (e) killEnemy(w, e, p);
  const crate = w.props.find((pr) => pr.destructible && !pr.dead);
  if (crate)
    w.hurtEntity(crate, 9999, { kind: "test", x: crate.x, y: crate.y, dir: 1 });
  w.score += 1234;
  w.lives = 2;
  for (let i = 0; i < 30; i += 1) w.step({ 0: makeInput() });
  w.drain();
  const snap = JSON.parse(JSON.stringify(captureWorld(w)));
  const w2 = make();
  const ok = applyWorld(w2, snap);
  check(
    ok,
    `${label}: snapshot applied (${JSON.stringify(snap).length} bytes)`,
  );
  const p2 = w2.players[0];
  check(
    Math.abs(p2.x + p2.w / 2 - snap.cp.x) < 1 &&
      Math.abs(p2.y + p2.h - snap.cp.y) < 1,
    `${label}: player stands at the checkpoint (${Math.round(p2.x)}, ${Math.round(p2.y)})`,
  );
  check(
    w2.lives === 2 && w2.score === w.score,
    `${label}: lives ${w2.lives} and score ${w2.score} restored`,
  );
  const alive = w2.enemies.filter((x) => !x.dead).length;
  check(
    alive === snap.enemiesAlive.length,
    `${label}: ${alive} placed enemies alive (killed one is gone)`,
  );
  if (crate)
    check(
      w2.props.find((pr) => pr.id === crate.id)?.dead === true,
      `${label}: broken crate stays broken`,
    );
  check(
    w2.checkpoints[w2.cpIndex].resumed === true,
    `${label}: respawn point is the resumed checkpoint`,
  );
  // The restored world keeps running.
  let threw = false;
  try {
    for (let i = 0; i < 240; i += 1) {
      const inp = makeInput();
      inp.mx = 1;
      w2.step({ 0: inp });
      w2.drain();
    }
  } catch (err) {
    threw = true;
    console.log(err);
  }
  check(
    !threw && w2.phase === "play",
    `${label}: restored world steps on (${w2.phase})`,
  );
}

roundTrip("story level 1", () =>
  createWorld({
    level: getLevel(1),
    mode: "story",
    players: [spec],
    seed: 7,
    opts: { lives: 3 },
  }),
);
roundTrip("story level 7", () =>
  createWorld({
    level: getLevel(7),
    mode: "story",
    players: [spec],
    seed: 11,
    opts: { lives: 3 },
  }),
);
const sector = buildSector({
  n: 2,
  seed: 99,
  unlockedThemes: ["jungle", "industrial"],
});
roundTrip("endless sector 2", () =>
  createWorld({
    level: sector,
    mode: "endless",
    players: [spec],
    seed: 5,
    opts: { ...scalingFor(2), lives: 3 },
  }),
);

process.exit(failed ? 1 : 0);
