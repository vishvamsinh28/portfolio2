/**
 * Pixel-art plumbing. Sprites are authored as rows of characters
 * mapped to a palette, painted once into tiny canvases with a shared
 * outline ink, and cached forever. Flips, tints and silhouettes are
 * derived lazily and cached too. Browser-only.
 */

export const INK = "#0d0a14";

/** The pixel face, set by the shell once the web font is known. */
export const FONT = { family: "monospace" };
export const setFont = (family) => {
  FONT.family = family;
};

export const makeCanvas = (w, h) => {
  const c = document.createElement("canvas");
  c.width = Math.max(1, w | 0);
  c.height = Math.max(1, h | 0);
  const g = c.getContext("2d");
  g.imageSmoothingEnabled = false;
  return { c, g };
};

const hexToRgb = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

export const shade = (hex, f) => {
  const [r, g, b] = hexToRgb(hex);
  const ch = (v) => Math.max(0, Math.min(255, Math.round(v * f)));
  return `rgb(${ch(r)},${ch(g)},${ch(b)})`;
};

export const rgba = (hex, a) => {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r},${g},${b},${a})`;
};

export const mix = (a, b, t) => {
  const A = hexToRgb(a);
  const B = hexToRgb(b);
  const c = A.map((v, i) => Math.round(v + (B[i] - v) * t));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
};

/** Add a one-pixel ink outline around every opaque pixel (4-neighbourhood). */
export function outline(canvas, ink = INK) {
  const g = canvas.getContext("2d");
  const { width: w, height: h } = canvas;
  const img = g.getImageData(0, 0, w, h);
  const d = img.data;
  const opaque = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i += 1) opaque[i] = d[i * 4 + 3] > 40 ? 1 : 0;
  const [ir, ig, ib] = hexToRgb(ink);
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const i = y * w + x;
      if (opaque[i]) continue;
      const near =
        (x > 0 && opaque[i - 1]) ||
        (x < w - 1 && opaque[i + 1]) ||
        (y > 0 && opaque[i - w]) ||
        (y < h - 1 && opaque[i + w]);
      if (near) {
        d[i * 4] = ir;
        d[i * 4 + 1] = ig;
        d[i * 4 + 2] = ib;
        d[i * 4 + 3] = 255;
      }
    }
  }
  g.putImageData(img, 0, 0);
  return canvas;
}

/**
 * Paint rows of characters. Legend maps a char to a color; "." is
 * transparent. `pad` leaves room for the outline (default 1px).
 */
export function fromStrings(rows, legend, o = {}) {
  const pad = o.outline === false ? 0 : 1;
  const w = Math.max(...rows.map((r) => r.length)) + pad * 2;
  const h = rows.length + pad * 2;
  const { c, g } = makeCanvas(w, h);
  for (let y = 0; y < rows.length; y += 1) {
    const row = rows[y];
    for (let x = 0; x < row.length; x += 1) {
      const ch = row[x];
      if (ch === "." || ch === " ") continue;
      const color = legend[ch];
      if (!color) continue;
      g.fillStyle = color;
      g.fillRect(x + pad, y + pad, 1, 1);
    }
  }
  if (o.outline !== false) outline(c, o.ink);
  return c;
}

/** Programmatic sprites: a list of [x, y, w, h, color] rects, then outlined. */
export function fromRects(w, h, rects, o = {}) {
  const pad = o.outline === false ? 0 : 1;
  const { c, g } = makeCanvas(w + pad * 2, h + pad * 2);
  for (const [x, y, rw, rh, color] of rects) {
    g.fillStyle = color;
    g.fillRect(x + pad, y + pad, rw, rh);
  }
  if (o.outline !== false) outline(c, o.ink);
  return c;
}

/** Draw-once cache keyed by string. */
export function createCache() {
  const map = new Map();
  return {
    get(key, make) {
      let v = map.get(key);
      if (!v) {
        v = make();
        map.set(key, v);
      }
      return v;
    },
    has: (k) => map.has(k),
    clear: () => map.clear(),
    get size() {
      return map.size;
    },
  };
}

export const sprites = createCache();

const flipCache = new WeakMap();
/** A horizontally mirrored copy, cached per source canvas. */
export function flipped(canvas) {
  let f = flipCache.get(canvas);
  if (!f) {
    const { c, g } = makeCanvas(canvas.width, canvas.height);
    g.translate(canvas.width, 0);
    g.scale(-1, 1);
    g.drawImage(canvas, 0, 0);
    f = c;
    flipCache.set(canvas, f);
  }
  return f;
}

const tintCache = new WeakMap();
/** A solid-colour silhouette (hit flashes, cloaks, telegraphs), cached per source+color. */
export function silhouette(canvas, color) {
  let m = tintCache.get(canvas);
  if (!m) {
    m = new Map();
    tintCache.set(canvas, m);
  }
  let s = m.get(color);
  if (!s) {
    const { c, g } = makeCanvas(canvas.width, canvas.height);
    g.drawImage(canvas, 0, 0);
    g.globalCompositeOperation = "source-in";
    g.fillStyle = color;
    g.fillRect(0, 0, c.width, c.height);
    s = c;
    m.set(color, s);
  }
  return s;
}

/** Blit with an optional flip; x,y is the top-left in world/buffer space. */
export function blit(g, canvas, x, y, flip = false, alpha = 1) {
  if (alpha <= 0) return;
  if (alpha !== 1) g.globalAlpha = alpha;
  g.drawImage(flip ? flipped(canvas) : canvas, Math.round(x), Math.round(y));
  if (alpha !== 1) g.globalAlpha = 1;
}

/** Rotate-blit around a pivot (radians), nearest-neighbour. */
export function blitRot(
  g,
  canvas,
  x,
  y,
  angle,
  px = canvas.width / 2,
  py = canvas.height / 2,
  flipY = false,
  flipX = false,
) {
  g.save();
  g.translate(Math.round(x), Math.round(y));
  g.rotate(angle);
  if (flipY) g.scale(1, -1);
  if (flipX) g.scale(-1, 1);
  g.drawImage(canvas, -px, -py);
  g.restore();
}
