"use client";

import { cn } from "@/lib/utils";
import { useEffect, useRef } from "react";
import { pixel } from "./kit";

/**
 * Thumb controls for phones, GBA-style: a four-arrow D-pad on the left,
 * four buttons on the right — FIRE and JUMP big under the thumb, DASH
 * and GREN small above. Everything else is automatic (melee, reloads,
 * revives, switches); swapping guns is a tap on the weapon panel.
 * Writes straight into the controls' shared touch state — no React
 * state, no re-renders while playing. When the surface is rotated into
 * landscape on a portrait phone, pointer deltas arrive in screen space
 * and are turned back into the game's axes.
 *
 * The D-pad draws as one solid plus-shaped cross but works as one
 * pointer surface: the held direction comes from the touch's angle
 * around the cross's centre, so the thumb can roll from one arm to
 * another without lifting, and the cardinal sectors are wider than the
 * diagonal ones so LEFT reliably means left. The pressed arm lights up
 * through a per-arm overlay.
 */

const ARM = 44; // arm width of the cross, px
const DPAD = ARM * 3; // full cross width/height
const DEAD = 11; // px around the centre where nothing is held
const BIAS = 0.6; // the lesser axis must beat this fraction of the greater to go diagonal

// The plus shape: outer arm corners rounded 10px, inner joints 4px.
const CROSS =
  "M44,10 Q44,0 54,0 L78,0 Q88,0 88,10 L88,40 Q88,44 92,44 L122,44 Q132,44 132,54 L132,78 Q132,88 122,88 L92,88 Q88,88 88,92 L88,122 Q88,132 78,132 L54,132 Q44,132 44,122 L44,92 Q44,88 40,88 L10,88 Q0,88 0,78 L0,54 Q0,44 10,44 L40,44 Q44,44 44,40 Z";

export function TouchControls({ touch, visible, rotated = false }) {
  const padRef = useRef(null);
  const armsRef = useRef({});
  const rotRef = useRef(rotated);
  rotRef.current = rotated;

  useEffect(() => {
    if (!visible) {
      touch.active = false;
      return undefined;
    }
    touch.active = true;
    const el = padRef.current;
    if (!el) return undefined;
    let pid = null;
    let ox = 0;
    let oy = 0;
    const press = (node, on) => {
      if (!node) return;
      if (on) node.setAttribute("data-pressed", "");
      else node.removeAttribute("data-pressed");
    };
    const apply = (mx, my) => {
      touch.mx = mx;
      touch.my = my;
      const arms = armsRef.current;
      press(arms.left, mx < 0);
      press(arms.right, mx > 0);
      press(arms.up, my < 0);
      press(arms.down, my > 0);
    };
    const set = (sx, sy) => {
      // Screen delta → surface delta. Rotated: surface x runs down the screen, surface y runs left.
      const dx = rotRef.current ? sy : sx;
      const dy = rotRef.current ? -sx : sy;
      if (Math.hypot(dx, dy) < DEAD) {
        apply(0, 0);
        return;
      }
      const ax = Math.abs(dx);
      const ay = Math.abs(dy);
      let mx = 0;
      let my = 0;
      if (ax >= ay) {
        mx = Math.sign(dx);
        if (ay > ax * BIAS) my = Math.sign(dy);
      } else {
        my = Math.sign(dy);
        if (ax > ay * BIAS) mx = Math.sign(dx);
      }
      apply(mx, my);
    };
    const down = (e) => {
      if (pid != null) return;
      pid = e.pointerId;
      const r = el.getBoundingClientRect();
      ox = r.left + r.width / 2;
      oy = r.top + r.height / 2;
      try {
        el.setPointerCapture?.(pid);
      } catch {}
      set(e.clientX - ox, e.clientY - oy);
    };
    const move = (e) => {
      if (e.pointerId !== pid) return;
      set(e.clientX - ox, e.clientY - oy);
    };
    const up = (e) => {
      if (e.pointerId !== pid) return;
      pid = null;
      apply(0, 0);
    };
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    return () => {
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
      touch.active = false;
      touch.mx = 0;
      touch.my = 0;
    };
  }, [touch, visible]);

  if (!visible) return null;
  // Held touches are cancelled at touchstart (see use-arcade-shell), which
  // also suppresses CSS :active — so the pressed look rides the pointer
  // handlers through a data attribute instead.
  const btn = (key, label, cls, size = "size-11") => (
    <button
      key={key}
      type="button"
      aria-label={label}
      className={cn(
        pixel.className,
        size,
        "pointer-events-auto flex items-center justify-center rounded-full border-2 border-[#0d0a14] text-[8px] uppercase text-white/90 shadow-[0_3px_0_0_#0d0a14] active:translate-y-[2px] data-[pressed]:translate-y-[2px]",
        cls,
      )}
      onPointerDown={(e) => {
        e.preventDefault();
        try {
          e.currentTarget.setPointerCapture?.(e.pointerId);
        } catch {}
        e.currentTarget.setAttribute("data-pressed", "");
        touch[key] = true;
      }}
      onPointerUp={(e) => {
        e.currentTarget.removeAttribute("data-pressed");
        touch[key] = false;
      }}
      onPointerCancel={(e) => {
        e.currentTarget.removeAttribute("data-pressed");
        touch[key] = false;
      }}
      onPointerLeave={(e) => {
        e.currentTarget.removeAttribute("data-pressed");
        touch[key] = false;
      }}
      onContextMenu={(e) => e.preventDefault()}
    >
      {label}
    </button>
  );
  // Invisible per-arm overlays on the cross: they hold the pressed tint
  // and the tactile dash each arm carries, and the pointer logic flips
  // their data-pressed attribute.
  const arm = (key, place, shape, dash) => (
    <div
      key={key}
      ref={(node) => {
        armsRef.current[key] = node;
      }}
      className={cn(
        place,
        shape,
        "absolute flex size-[44px] items-center justify-center data-[pressed]:bg-white/20",
      )}
    >
      <div className={cn("rounded-full bg-white/55", dash)} />
    </div>
  );
  // Rotated, the phone's notch sits along the surface's left edge.
  const edge = rotated
    ? "max(1rem, env(safe-area-inset-top))"
    : "max(1rem, env(safe-area-inset-left))";
  const bottom = rotated
    ? "max(1rem, env(safe-area-inset-right))"
    : "max(1rem, env(safe-area-inset-bottom))";
  return (
    <>
      <div
        ref={padRef}
        data-hold-control=""
        role="group"
        aria-label="Move"
        className="pointer-events-auto absolute select-none"
        style={{ bottom, left: edge, touchAction: "none", width: DPAD, height: DPAD }}
      >
        <svg viewBox={`0 0 ${DPAD} ${DPAD}`} width={DPAD} height={DPAD} aria-hidden className="absolute inset-0">
          <path d={CROSS} transform="translate(0 3)" fill="#0d0a14" />
          <path d={CROSS} fill="rgba(21,24,36,0.82)" stroke="#0d0a14" strokeWidth="2" />
        </svg>
        {arm("up", "left-[44px] top-0", "rounded-t-[10px]", "h-2.5 w-[3px]")}
        {arm("left", "left-0 top-[44px]", "rounded-l-[10px]", "h-[3px] w-2.5")}
        {arm("right", "left-[88px] top-[44px]", "rounded-r-[10px]", "h-[3px] w-2.5")}
        {arm("down", "left-[44px] top-[88px]", "rounded-b-[10px]", "h-2.5 w-[3px]")}
      </div>
      <div
        data-hold-control=""
        className="absolute flex flex-col items-end gap-2"
        style={{
          bottom,
          right: rotated
            ? "max(1.25rem, env(safe-area-inset-bottom))"
            : "max(1.25rem, env(safe-area-inset-right))",
          touchAction: "none",
        }}
      >
        <div className="flex items-end gap-2 pr-1">
          {btn("dash", "DASH", "bg-[#1e3a44]/70", "size-11")}
          {btn("gren", "GREN", "bg-[#3a4a2a]/70", "size-11")}
        </div>
        <div className="flex items-end gap-2">
          {btn("jump", "JUMP", "bg-[#2a2a44]/75", "size-14")}
          {btn("fire", "FIRE", "bg-[#6a2a1a]/80", "size-16")}
        </div>
      </div>
    </>
  );
}
