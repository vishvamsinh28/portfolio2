/**
 * Shared pixel-art plumbing: the universal outline ink, tiny offscreen
 * canvases, color shading, and the sprite cache every sheet draws into.
 * Browser-only — the engine never imports the sprite stack.
 */

export const INK = "#10122b"; // universal outline — keeps the set cohesive

export const makeCanvas = (w, h) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return { c, g: c.getContext("2d") };
};

export const shade = (hex, f) => {
  const n = parseInt(hex.slice(1), 16);
  const ch = (s) => Math.max(0, Math.min(255, Math.round(((n >> s) & 255) * f)));
  return `rgb(${ch(16)},${ch(8)},${ch(0)})`;
};

/** Draw-once cache: sprites render to a canvas the first time a key is
 *  asked for and blit forever after. */
export const createCache = () => {
  const cache = new Map();
  return (key, w, h, paint) => {
    let c = cache.get(key);
    if (!c) {
      const s = makeCanvas(w, h);
      paint(s.g);
      c = s.c;
      cache.set(key, c);
    }
    return c;
  };
};
