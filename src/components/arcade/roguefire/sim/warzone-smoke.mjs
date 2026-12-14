/** A full 2v2 bot match on each map, headless; prints the scoreboard. */
import { createWarzone, scoreboard } from "../engine/warzone.js";
import { WARZONE_MAPS } from "../content/warzone-maps.js";
import { createWorld } from "../engine/world.js";
import { graphOf, reachable, snapDown } from "../engine/nav.js";
import { TEAM } from "../core/constants.js";

let bad = 0;
for (const m of WARZONE_MAPS) {
  // Reachability: every flag from each base.
  const lvl = m.build();
  const probe = createWorld({ level: lvl, mode: "warzone", players: [{ id: 0, team: 2 }], seed: 1 });
  const g = graphOf(probe);
  const bases = [[3, lvl.h - 2], [lvl.w - 4, lvl.h - 2]];
  const flags = probe.props.filter((p) => p.capture);
  const unreachable = [];
  for (const [bx, by] of bases) {
    const s = snapDown(g.nm, bx, by);
    const seen = s ? reachable(g, s) : new Set();
    for (const f of flags) {
      const ft = snapDown(g.nm, Math.floor((f.x + f.w / 2) / 16), Math.floor((f.y + f.h - 1) / 16));
      if (!ft || !seen.has(ft.ty * g.w + ft.tx)) unreachable.push(`${f.label} from base ${bx}`);
    }
  }
  const t0 = performance.now();
  const { world } = createWarzone({ mapId: m.id, teamSize: 2, players: [], seed: 5, localId: 0 });
  const counts = {};
  let ticks = 0;
  let err = null;
  try {
    while (world.matchPhase !== "over" && ticks < 60 * 320) {
      world.step({});
      ticks += 1;
      for (const ev of world.drain()) counts[ev.type] = (counts[ev.type] ?? 0) + 1;
    }
  } catch (e) {
    err = e;
  }
  const sb = scoreboard(world);
  const ms = performance.now() - t0;
  console.log(`${m.name}: phase=${world.matchPhase} ticks=${ticks} (${(ms / ticks * 1000).toFixed(0)}us/tick) scores A${sb.scores[0]} B${sb.scores[1]} winner=${sb.winner === TEAM.ALPHA ? "ALPHA" : sb.winner === TEAM.BRAVO ? "BRAVO" : "draw"} captures=${counts.capture ?? 0} kills=${counts.playerDead ?? 0} elites=${counts.enemySpawn ?? 0} events=${Object.keys(counts).length} ${unreachable.length ? "UNREACHABLE " + unreachable.join(", ") : "reach OK"}${err ? " ERROR " + err.stack.split("\n").slice(0, 2).join(" | ") : ""}`);
  for (const r of [...sb.alpha, ...sb.bravo]) console.log(`   ${r.team === 2 ? "A" : "B"} ${r.name.padEnd(8)} pts=${r.points} k=${r.kills} d=${r.deaths} cap=${r.captures}`);
  if (err || world.matchPhase !== "over" || unreachable.length) bad += 1;
}
process.exit(bad ? 1 : 0);
