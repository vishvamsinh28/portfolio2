"use client";

import { useEffect } from "react";

/**
 * Keeps the page behind a maximised desktop app window from scrolling. Reacts to the
 * breakpoint, so resizing a phone-sized window up to desktop (or back)
 * locks and unlocks correctly instead of only checking once on mount.
 */
export function useFullscreenApp() {
  useEffect(() => {
    const media = window.matchMedia("(min-width: 1024px)");
    const previous = document.body.style.overflow;
    const apply = () => {
      document.body.style.overflow = media.matches ? "hidden" : previous;
    };
    apply();
    media.addEventListener("change", apply);
    return () => {
      media.removeEventListener("change", apply);
      document.body.style.overflow = previous;
    };
  }, []);
}
