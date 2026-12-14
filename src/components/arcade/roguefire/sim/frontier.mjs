import { createWorld } from "../engine/world.js";
import { getLevel } from "../content/levels/index.js";
import { graphOf, reachable, snapDown, standable } from "../engine/nav.js";
for (const id of process.argv.slice(2).map(Number)) {
  const level = getLevel(id);
  const world = createWorld({ level, mode: "story", players: [{ id: 0 }], seed: 1 });
  const graph = graphOf(world);
  const nm = graph.nm;
  const start = snapDown(nm, Math.floor(world.startX / 16), Math.floor(world.startY / 16) - 1);
  const seen = reachable(graph, start);
  let maxX = 0;
  let maxNode = null;
  for (const k of seen) {
    const tx = k % nm.w;
    if (tx > maxX) {
      maxX = tx;
      maxNode = { tx, ty: Math.floor(k / nm.w) };
    }
  }
  // Standable tiles just beyond the frontier.
  const beyond = [];
  for (let tx = maxX + 1; tx < Math.min(nm.w, maxX + 14); tx += 1) for (let ty = 0; ty < nm.h; ty += 1) if (standable(nm, tx, ty)) beyond.push(`${tx},${ty}`);
  const col = (tx) => { let s = ""; for (let ty = 0; ty < nm.h; ty += 1) s += nm.data[ty * nm.w + tx] === 0 ? "." : nm.data[ty * nm.w + tx] === 2 ? "-" : nm.data[ty * nm.w + tx] === 3 ? "~" : "#"; return s; };
  console.log(`L${id} ${level.name}: frontier ${JSON.stringify(maxNode)} beyond: ${beyond.slice(0, 12).join(" ")}`);
  for (let tx = Math.max(0, maxX - 3); tx < Math.min(nm.w, maxX + 9); tx += 1) console.log(`  x=${String(tx).padStart(3)} ${col(tx)}`);
}
