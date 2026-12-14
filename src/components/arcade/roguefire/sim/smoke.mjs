/**
 * Headless smoke test: build a level, let the runner bot cross it, and
 * report what happened. Run with:
 *   node --no-warnings --import ./src/components/arcade/roguefire/sim/register.mjs src/components/arcade/roguefire/sim/smoke.mjs [levelId] [god]
 */
import { createWorld } from "../engine/world.js";
import { getLevel, levelIds } from "../content/levels/index.js";
import { runnerBrain } from "./bot.mjs";

const ids = process.argv[2] ? [Number(process.argv[2])] : levelIds();
const god = process.argv.includes("god");
let failed = false;

for (const id of ids) {
  const level = getLevel(id);
  if (!level) {
    console.log(`level ${id}: missing`);
    failed = true;
    continue;
  }
  const t0 = performance.now();
  const world = createWorld({ level, mode: "story", players: [{ id: 0, name: "Bot", loadout: { weapons: ["rifle", "smg"], grenade: "frag" } }], seed: 7 });
  const p = world.players[0];
  p.godMode = god;
  world.setBrain(0, runnerBrain());
  const counts = {};
  let maxProj = 0;
  let maxEnemies = 0;
  let ticks = 0;
  let err = null;
  try {
    while (world.phase === "play" && ticks < 60 * 600) {
      world.step({});
      ticks += 1;
      for (const ev of world.drain()) counts[ev.type] = (counts[ev.type] ?? 0) + 1;
      maxProj = Math.max(maxProj, world.projectiles.live);
      maxEnemies = Math.max(maxEnemies, world.enemies.length);
    }
  } catch (e) {
    err = e;
  }
  const ms = performance.now() - t0;
  const summary = {
    level: `${id} ${level.name}`,
    phase: world.phase,
    ticks,
    simSeconds: (ticks / 60).toFixed(1),
    wallMs: ms.toFixed(0),
    usPerTick: ((ms * 1000) / ticks).toFixed(1),
    x: `${Math.round(p.x)} / ${world.map.w * 16}`,
    kills: world.kills,
    deaths: p.deaths,
    lives: world.lives,
    score: world.score,
    scrap: world.scrap,
    maxProj,
    maxEnemies,
    enemiesLeft: world.enemies.filter((e) => !e.dead).length,
    cp: world.cpIndex,
    boss: world.boss ? `${world.boss.name} hp ${world.boss.hp}/${world.boss.hpMax}` : "-",
    events: Object.entries(counts).filter(([k]) => ["kill", "playerHurt", "playerDead", "wave", "waveClear", "checkpoint", "bossStart", "bossDead", "levelClear", "gameOver", "dialogue", "secret", "intel", "objective"].includes(k)).map(([k, v]) => `${k}:${v}`).join(" "),
  };
  console.log(JSON.stringify(summary));
  if (err) {
    failed = true;
    console.log(err.stack);
  }
  if (world.phase !== "cleared") failed = true;
}
process.exit(failed ? 1 : 0);
