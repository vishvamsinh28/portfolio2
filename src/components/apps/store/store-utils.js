/** Shared helpers for the App Store surfaces. */

export const isLive = (project) =>
  project.links.some((link) => link.type === "website");

export const primaryLink = (project) =>
  (project.links.find((link) => link.type === "website") || project.links[0])
    ?.href;

/* Screenshots with their own headline on the left get zoomed into the
   product panel on their right, so the art never repeats the card copy.
   Anything not listed here is centered art and renders full-width. */
export const ZOOM_RIGHT = new Set(["phoenix-engine", "magicpen"]);
