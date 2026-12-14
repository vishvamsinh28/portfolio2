/**
 * The run in progress, kept in localStorage so a refresh, a closed tab
 * or a phone that reloaded the page picks up at the last checkpoint.
 * Written at level start and at every checkpoint; cleared when the
 * mission is finished or the run is over.
 */

import { KEYS } from "../keys.js";

export const RESUME_VERSION = 1;

export function loadResume() {
  try {
    const raw = localStorage.getItem(KEYS.resume);
    if (!raw) return null;
    const s = JSON.parse(raw);
    return s && s.v === RESUME_VERSION ? s : null;
  } catch {
    return null;
  }
}

export function writeResume(s) {
  try {
    localStorage.setItem(
      KEYS.resume,
      JSON.stringify({ ...s, v: RESUME_VERSION, at: Date.now() }),
    );
  } catch {}
}

export function clearResume() {
  try {
    localStorage.removeItem(KEYS.resume);
  } catch {}
}
