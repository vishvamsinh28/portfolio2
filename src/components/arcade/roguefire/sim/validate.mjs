/**
 * Level validator: every campaign level must build, every checkpoint and
 * the exit must be reachable from the start over the nav graph (props
 * counted as ledges), and a god-mode bot must clear it in bounded time.
 *   node --no-warnings --import ./src/components/arcade/roguefire/sim/register.mjs src/components/arcade/roguefire/sim/validate.mjs [id] [nobot]
 */
import { createWorld } from "../engine/world.js";
import { getLevel, levelIds } from "../content/levels/index.js";
import { graphOf, reachable, snapDown } from "../engine/nav.js";
import { runnerBrain } from "./bot.mjs";

const ids = process.argv[2] && process.argv[2] !== "nobot" ? [Number(process.argv[2])] : levelIds();
const bot = !process.argv.includes("nobot");
let bad = 0;

for (const id of ids) {
  let level;
  try {
    level = getLevel(id);
  } catch (e) {
    console.log(`L${id}: BUILD ERROR ${e.message}`);
    bad += 1;
    continue;
  }
  if (!level) {
    console.log(`L${id}: missing`);
    bad += 1;
    continue;
  }
  let world;
  try {
    world = createWorld({ level, mode: "story", players: [{ id: 0, name: "Bot" }], seed: 11 });
  } catch (e) {
    console.log(`L${id} ${level.name}: WORLD ERROR ${e.stack.split("\n").slice(0, 3).join(" | ")}`);
    bad += 1;
    continue;
  }
  const graph = graphOf(world);
  const start = snapDown(graph.nm, Math.floor(world.startX / 16), Math.floor(world.startY / 16) - 1);
  const seen = start ? reachable(graph, start) : new Set();
  const probs = [];
  const checkTile = (label, tx, ty) => {
    const s = snapDown(graph.nm, tx, ty);
    if (!s || !seen.has(s.ty * graph.w + s.tx)) probs.push(`${label}@${tx},${ty}`);
  };
  for (const pr of world.props) if (pr.type === "checkpoint" || pr.type === "exit") checkTile(pr.type, Math.floor((pr.x + pr.w / 2) / 16), Math.floor((pr.y + pr.h - 1) / 16));
  for (const s of level.spawns) if (s.kind === "pickup") checkTile(`pickup:${s.type}`, Math.floor(s.x), Math.floor(s.y) - 1);
  for (const tr of world.triggers) if (tr.kind === "boss" || tr.kind === "miniboss" || tr.kind === "wave") checkTile(tr.kind, Math.floor(tr.x / 16), Math.floor(world.startY / 16) - 1);
  let botNote = "";
  if (bot) {
    const p = world.players[0];
    p.godMode = true;
    world.lives = 99;
    world.livesMax = 99;
    world.playerPowerMul = 3;
    world.setBrain(0, runnerBrain());
    let ticks = 0;
    let err = null;
    const counts = {};
    try {
      while (world.phase === "play" && ticks < 60 * 900) {
        world.step({});
        ticks += 1;
        for (const ev of world.drain()) counts[ev.type] = (counts[ev.type] ?? 0) + 1;
      }
    } catch (e) {
      err = e;
    }
    botNote = ` bot:${world.phase}@${(ticks / 60).toFixed(0)}s x=${Math.round(p.x)}/${world.map.w * 16} kills=${world.kills} cp=${world.cpIndex} boss=${counts.bossDead ?? 0}/${counts.bossStart ?? 0} waves=${counts.waveClear ?? 0}/${counts.wave ?? 0}${err ? ` ERROR ${err.stack.split("\n").slice(0, 2).join(" | ")}` : ""}`;
    if (world.phase !== "cleared" || err) bad += 1;
  }
  const ok = probs.length === 0;
  if (!ok) bad += 1;
  console.log(`L${id} ${level.name}: ${ok ? "reach OK" : "UNREACHABLE " + probs.join(" ")} nodes=${graph.adj.size} enemies=${world.enemies.length} props=${world.props.length}${botNote}`);
}
console.log(bad ? `${bad} problem(s)` : "all levels OK");
process.exit(bad ? 1 : 0);
