/** Endless: build and validate ten sectors, then let the bot play the first two. */
import { buildSector, createEndlessRun, scalingFor } from "../content/endless.js";
import { createWorld } from "../engine/world.js";
import { graphOf, reachable, snapDown } from "../engine/nav.js";
import { createBotBrain } from "../engine/bot.js";

let bad = 0;
const themes = ["jungle", "industrial", "underground", "machine", "fortress", "orbital"];
for (let n = 1; n <= 12; n += 1) {
  const def = buildSector({ n, seed: 4242, unlockedThemes: themes });
  const world = createWorld({ level: def, mode: "endless", players: [{ id: 0 }], seed: 4242 + n, opts: scalingFor(n) });
  const g = graphOf(world);
  const start = snapDown(g.nm, Math.floor(world.startX / 16), Math.floor(world.startY / 16) - 1);
  const seen = start ? reachable(g, start) : new Set();
  const exit = world.props.find((p) => p.type === "exit");
  const et = exit ? snapDown(g.nm, Math.floor((exit.x + exit.w / 2) / 16), Math.floor((exit.y + exit.h - 1) / 16)) : null;
  const ok = et && seen.has(et.ty * g.w + et.tx);
  if (!ok) bad += 1;
  console.log(`sector ${n} (${def.theme}, w=${def.w}, enemies=${world.enemies.length}, boss=${def.endless.boss ?? "-"}, mini=${def.endless.mini}): exit ${ok ? "reachable" : "UNREACHABLE"}`);
}
// Play sectors 1-2 with the run controller.
const run = createEndlessRun({ seed: 99, unlockedThemes: themes });
for (let s = 0; s < 2; s += 1) {
  const { def, opts } = run.nextSector();
  const world = createWorld({ level: def, mode: "endless", players: [{ id: 0 }], seed: 99 + s, opts });
  const p = world.players[0];
  p.godMode = true;
  world.lives = 99;
  world.playerPowerMul = 3;
  world.setBrain(0, createBotBrain());
  let ticks = 0;
  let err = null;
  try {
    while (world.phase === "play" && ticks < 60 * 400) {
      world.step({});
      ticks += 1;
      run.step(world, world.drain());
    }
  } catch (e) {
    err = e;
  }
  console.log(`play sector ${run.run.n}: phase=${world.phase} t=${(ticks / 60).toFixed(0)}s x=${Math.round(p.x)}/${world.map.w * 16} kills=${run.run.kills} score=${world.score} dist=${Math.round(run.run.dist)}m boons=${run.boonsFor().map((b) => b.id).join(",")}${err ? " ERROR " + err.stack.split("\n").slice(0, 2).join(" | ") : ""}`);
  if (world.phase !== "cleared" || err) bad += 1;
}
process.exit(bad ? 1 : 0);
