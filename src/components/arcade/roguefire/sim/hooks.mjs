// Node loader hooks: RogueFire's engine files are ESM written as .js in a
// CommonJS package; mark them as modules so the headless sims can import
// them directly.
export async function load(url, context, next) {
  const r = await next(url, context);
  if (url.includes("/roguefire/") && url.endsWith(".js")) return { ...r, format: "module" };
  return r;
}
