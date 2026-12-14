// Node loader hooks for the sim: "react" becomes the fake, the board art
// (JSX) a stub, the wire an in-memory room; extensionless imports resolve.
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url)) + "/";

export async function resolve(specifier, context, next) {
  if (specifier === "react") return { url: pathToFileURL(HERE + "fake-react.mjs").href, shortCircuit: true };
  const parent = context.parentURL || "";
  if (parent.includes("/ludo/") && specifier.startsWith("./")) {
    if (specifier === "./board-art") return { url: pathToFileURL(HERE + "stub-board-art.mjs").href, shortCircuit: true };
    if (specifier === "./net" && parent.endsWith("use-online.js")) return { url: pathToFileURL(HERE + "fake-net.mjs").href, shortCircuit: true };
    const base = path.dirname(fileURLToPath(parent));
    for (const ext of ["", ".js", ".mjs"]) {
      const p = path.join(base, specifier + ext);
      if (existsSync(p)) return { url: pathToFileURL(p).href, shortCircuit: true };
    }
  }
  return next(specifier, context);
}

export async function load(url, context, next) {
  const r = await next(url, context);
  if (url.includes("/ludo/") && url.endsWith(".js")) return { ...r, format: "module" };
  return r;
}
