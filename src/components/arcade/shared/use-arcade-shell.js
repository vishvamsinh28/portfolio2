"use client";

import { useEffect, useState } from "react";

/**
 * The guards every arcade surface shares.
 *
 * A game is a control pad, not a document: holding a side of the screen
 * to steer must never raise the long-press selection callout (iOS) or
 * the context menu (Android). CSS handles the callout — see
 * `.game-surface` in globals.css — and these listeners swallow the
 * events the browser would still fire.
 *
 * Phones also play upright only: landscape leaves no road ahead, so the
 * orientation is reported back and the game blocks behind a rotate
 * prompt. Tablets and desktops are untouched — the query asks for a
 * coarse pointer AND a phone-height landscape viewport.
 */

const PHONE_LANDSCAPE =
  "(hover: none) and (pointer: coarse) and (orientation: landscape) and (max-height: 520px)";

export function useArcadeShell() {
  const [landscape, setLandscape] = useState(false);

  useEffect(() => {
    // Text fields (a player's name, a room code) keep their native
    // selection and menus; everything else is a control surface.
    const isField = (event) => !!event.target?.closest?.("input, textarea, [data-selectable]");
    const swallow = (event) => {
      if (!isField(event)) event.preventDefault();
    };
    document.addEventListener("contextmenu", swallow);
    document.addEventListener("selectstart", swallow);
    // Controls held for seconds (a stick, a fire button) cancel the
    // touch itself — the surest way to keep iOS's magnifier and
    // Android's long-press menu away. Scoped to [data-hold-control] so
    // browser-synthesized clicks (menus use onClick) survive elsewhere.
    // Non-passive on purpose; the surface never scrolls while playing.
    const holdSwallow = (event) => {
      if (event.target?.closest?.("[data-hold-control]")) event.preventDefault();
    };
    document.addEventListener("touchstart", holdSwallow, { passive: false });

    const mq = window.matchMedia(PHONE_LANDSCAPE);
    const sync = () => setLandscape(mq.matches);
    sync();
    // matchMedia's own event is the precise signal, but some mobile
    // browsers only reliably announce a rotation through resize /
    // orientationchange — re-reading `matches` on all three costs
    // nothing and can't disagree with itself.
    mq.addEventListener("change", sync);
    window.addEventListener("resize", sync);
    window.addEventListener("orientationchange", sync);

    return () => {
      document.removeEventListener("contextmenu", swallow);
      document.removeEventListener("selectstart", swallow);
      document.removeEventListener("touchstart", holdSwallow);
      mq.removeEventListener("change", sync);
      window.removeEventListener("resize", sync);
      window.removeEventListener("orientationchange", sync);
    };
  }, []);

  return { landscape };
}
