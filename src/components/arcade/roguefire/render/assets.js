/**
 * Downloaded art: the CC0/CC-BY packs under /public/roguefire/img (see
 * ASSET_CREDITS.md). Loaded once in the background; every consumer asks
 * for an image by key and falls back to procedural art while it is
 * missing, so the game never blocks on the network.
 */

const BASE = "/roguefire/img";

export const IMAGE_LIST = {
  // Forest parallax — MatiasVME, CC0.
  "forest/sky": "forest/sky.png",
  "forest/clouds": "forest/clouds.png",
  "forest/sun": "forest/sun.png",
  "forest/mountains1": "forest/mountains1.png",
  "forest/mountains2": "forest/mountains2.png",
  "forest/mountains3": "forest/mountains3.png",
  "forest/trees": "forest/trees.png",
  "forest/rocks": "forest/rocks.png",
  // Industrial parallax — ansimuz, CC0.
  "industrial/bg": "industrial/bg.png",
  "industrial/far": "industrial/far.png",
  "industrial/buildings": "industrial/buildings.png",
  "industrial/foreground": "industrial/foreground.png",
  // Space parallax — ansimuz, CC0.
  "space/bg": "space/bg.png",
  "space/stars": "space/stars.png",
  "space/far-planets": "space/far-planets.png",
  "space/big-planet": "space/big-planet.png",
  "space/ring-planet": "space/ring-planet.png",
  // Cave rock walls — Emcee Flesher, CC0.
  "cave/rocks1": "cave/rocks1.png",
  "cave/rocks2": "cave/rocks2.png",
  "cave/rocks3": "cave/rocks3.png",
  "cave/rocks4": "cave/rocks4.png",
  // Warped City — Luis Zuno (ansimuz), CC0.
  "warped/skyline-a": "warped/skyline-a.png",
  "warped/skyline-b": "warped/skyline-b.png",
  "warped/buildings": "warped/buildings.png",
  "warped/near": "warped/near.png",
  "warped/antenna": "warped/antenna.png",
  "warped/hotel-sign": "warped/hotel-sign.png",
  "warped/control-box": "warped/control-box.png",
  "warped/banner-big-1": "warped/banner-big-1.png",
  "warped/banner-big-2": "warped/banner-big-2.png",
  "warped/banner-big-3": "warped/banner-big-3.png",
  "warped/banner-big-4": "warped/banner-big-4.png",
  "warped/banner-neon-1": "warped/banner-neon-1.png",
  "warped/banner-neon-2": "warped/banner-neon-2.png",
  "warped/banner-neon-3": "warped/banner-neon-3.png",
  "warped/banner-neon-4": "warped/banner-neon-4.png",
  "warped/shot-1": "warped/shot-1.png",
  "warped/shot-2": "warped/shot-2.png",
  "warped/shot-3": "warped/shot-3.png",
  "warped/shot-hit-1": "warped/shot-hit-1.png",
  "warped/shot-hit-2": "warped/shot-hit-2.png",
  "warped/shot-hit-3": "warped/shot-hit-3.png",
  "warped/enemy-explosion-1": "warped/enemy-explosion-1.png",
  "warped/enemy-explosion-2": "warped/enemy-explosion-2.png",
  "warped/enemy-explosion-3": "warped/enemy-explosion-3.png",
  "warped/enemy-explosion-4": "warped/enemy-explosion-4.png",
  "warped/enemy-explosion-5": "warped/enemy-explosion-5.png",
  "warped/enemy-explosion-6": "warped/enemy-explosion-6.png",
  // Tilesets — RottingPixels / Luis Zuno, CC0.
  "tiles/scifi": "tiles/scifi.png",
  "tiles/cave": "tiles/cave.png",
  // Explosion sheet — JROB774, CC-BY 3.0.
  "fx/explosion12": "fx/explosion12.png",
};

export const assets = {
  ready: false,
  loaded: 0,
  total: Object.keys(IMAGE_LIST).length,
  images: new Map(),
  failed: [],
};

let loading = null;

/** Start loading everything; resolves when every image has succeeded or failed. */
export function loadAssets(onProgress) {
  if (loading) return loading;
  if (typeof window === "undefined") return Promise.resolve();
  loading = Promise.all(
    Object.entries(IMAGE_LIST).map(
      ([key, file]) =>
        new Promise((resolve) => {
          const im = new Image();
          im.decoding = "async";
          im.onload = () => {
            assets.images.set(key, im);
            assets.loaded += 1;
            onProgress?.(assets.loaded, assets.total);
            resolve();
          };
          im.onerror = () => {
            assets.failed.push(key);
            assets.loaded += 1;
            onProgress?.(assets.loaded, assets.total);
            resolve();
          };
          im.src = `${BASE}/${file}`;
        }),
    ),
  ).then(() => {
    assets.ready = true;
    assets.version = (assets.version ?? 0) + 1;
  });
  return loading;
}

/** The image for a key, or null while it is still loading or if it failed. */
export const img = (key) => assets.images.get(key) ?? null;

/** Frames of an animation stored as separate files: "warped/enemy-explosion-{n}". */
export const frames = (prefix, n) => {
  const out = [];
  for (let i = 1; i <= n; i += 1) {
    const im = img(`${prefix}-${i}`);
    if (!im) return null;
    out.push(im);
  }
  return out;
};
