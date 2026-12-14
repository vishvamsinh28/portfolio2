import { createWorld } from "../engine/world.js";
import { getLevel, levelIds } from "../content/levels/index.js";
import { graphOf, standable } from "../engine/nav.js";
for (const id of levelIds()) {
  const level = getLevel(id);
  const world = createWorld({ level, mode: "story", players: [{ id: 0 }], seed: 1 });
  const nm = graphOf(world).nm;
  const runs = [];
  let run = null;
  for (let tx = 0; tx < nm.w; tx += 1) {
    let any = false;
    for (let ty = 1; ty < nm.h; ty += 1) if (standable(nm, tx, ty)) { any = true; break; }
    if (!any) {
      if (!run) run = { x0: tx, x1: tx };
      else run.x1 = tx;
    } else if (run) {
      runs.push(run);
      run = null;
    }
  }
  if (run) runs.push(run);
  const bad = runs.filter((r) => r.x1 - r.x0 + 1 > 6);
  if (bad.length) console.log(`L${id} ${level.name}: void runs ${bad.map((r) => `${r.x0}-${r.x1}(${r.x1 - r.x0 + 1})`).join(" ")}`);
}
