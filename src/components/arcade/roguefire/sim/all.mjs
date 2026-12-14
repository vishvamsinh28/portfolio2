/** Every RogueFire sim in one go: level validation, network, warzone, endless. */
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
const here = path.dirname(fileURLToPath(import.meta.url));
let failed = false;
for (const script of ["validate.mjs", "net-sim.mjs", "warzone-smoke.mjs", "endless-smoke.mjs", "resume-smoke.mjs"]) {
  console.log(`\n=== ${script}`);
  const r = spawnSync(process.execPath, ["--no-warnings", "--import", path.join(here, "register.mjs"), path.join(here, script)], { stdio: "inherit" });
  if (r.status !== 0) failed = true;
}
process.exit(failed ? 1 : 0);
