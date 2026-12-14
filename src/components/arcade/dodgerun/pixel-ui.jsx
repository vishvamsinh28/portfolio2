"use client";

import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import { Press_Start_2P } from "next/font/google";

/**
 * The pixel UI kit every Dodgerun menu is built from: the arcade face
 * (self-hosted at build, no CDN), chunky buttons and panels with hard
 * corners and press-down shadows, tab rows and toggles — plus the shared
 * Screen shell so every menu has identical geometry.
 */

export const pixel = Press_Start_2P({
  weight: "400",
  subsets: ["latin"],
  display: "swap",
});

export const pixelLabel = "text-[8px] uppercase text-white/45";

/**
 * Every menu is the same screen: a fade, a centered column of fixed
 * width, safe-area padding. Content changes; geometry never does.
 * Menus own the pointer entirely (the canvas beneath is just a backdrop
 * while they're up), which also keeps them scrollable on short screens.
 */
export function Screen({ children }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className="pointer-events-auto absolute inset-0 touch-pan-y overflow-y-auto"
    >
      <div
        className="mx-auto flex min-h-full w-full max-w-[360px] flex-col items-center px-6"
        style={{
          paddingTop: "max(1.5rem, env(safe-area-inset-top))",
          paddingBottom: "max(1.5rem, env(safe-area-inset-bottom))",
        }}
      >
        {children}
      </div>
    </motion.div>
  );
}

export function Reveal({ children, delay = 0, className }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.35, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function PixelButton({ primary = false, small = false, full = false, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        pixel.className,
        "uppercase transition-[filter] duration-100",
        "border-2 border-[#10122b] active:translate-y-[3px]",
        small ? "px-4 py-2.5 text-[8px]" : "px-6 py-3.5 text-[10px]",
        full && "w-full text-center",
        primary
          ? "bg-[#ffd23e] text-[#1a1200] shadow-[0_4px_0_0_#8a6b00,inset_0_2px_0_rgba(255,255,255,.5)] hover:brightness-110 active:shadow-[0_1px_0_0_#8a6b00]"
          : "bg-[#232848] text-[#e8ecff] shadow-[0_4px_0_0_#10122b,inset_0_2px_0_rgba(255,255,255,.14)] hover:brightness-125 active:shadow-[0_1px_0_0_#10122b]",
      )}
    >
      {children}
    </button>
  );
}

export function PixelPanel({ children, className, ...rest }) {
  return (
    <div
      className={cn(
        "border-2 border-[#10122b] bg-[#141830]/95",
        "shadow-[0_5px_0_0_#10122b,inset_0_2px_0_rgba(255,255,255,.08)]",
        className,
      )}
      {...rest}
    >
      {children}
    </div>
  );
}

/** A row of pixel tabs — rivals count, difficulty, anything enumerable. */
export function PixelTabs({ options, value, onChange }) {
  return (
    <div className="flex gap-1.5">
      {options.map((opt) => (
        <button
          key={opt.key}
          type="button"
          onClick={() => onChange(opt.key)}
          className={cn(
            pixel.className,
            "min-w-[38px] border-2 border-[#10122b] px-2.5 py-2 text-[9px] uppercase transition-[filter]",
            opt.key === value
              ? "bg-[#ffd23e] text-[#1a1200] shadow-[0_3px_0_0_#8a6b00]"
              : "bg-[#232848] text-white/65 shadow-[0_3px_0_0_#10122b] hover:brightness-125",
          )}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}

export function PixelToggle({ on, onClick, label }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        pixel.className,
        "flex items-center gap-2 border-2 border-[#10122b] bg-[#232848] px-3.5 py-2.5 text-[8px] uppercase shadow-[0_3px_0_0_#10122b] transition-[filter] hover:brightness-125 active:translate-y-[2px] active:shadow-[0_1px_0_0_#10122b]",
        on ? "text-white" : "text-white/45",
      )}
    >
      <span
        className={cn("block size-2", on ? "bg-[#43dd85]" : "bg-white/20")}
        style={on ? { boxShadow: "0 0 6px rgba(67,221,133,.8)" } : undefined}
      />
      {label}
    </button>
  );
}

export function PixelHeading({ children, className }) {
  return (
    <h2
      className={cn(pixel.className, "uppercase text-white", className)}
      style={{ textShadow: "3px 3px 0 #10122b" }}
    >
      {children}
    </h2>
  );
}

export function HudButton({ label, onClick, children }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="flex size-10 items-center justify-center border-2 border-[#10122b] bg-[#141830]/80 text-white/85 shadow-[0_3px_0_0_#10122b] backdrop-blur-sm transition-[filter] hover:brightness-125 active:translate-y-[2px] active:shadow-[0_1px_0_0_#10122b]"
    >
      {children}
    </button>
  );
}

export function SoundGlyph({ muted }) {
  return muted ? (
    <svg
      viewBox="0 0 16 16"
      className="size-4 fill-none stroke-current"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M2.5 6.2h2.6L9 3v10L5.1 9.8H2.5zM11.5 6l3.5 4M15 6l-3.5 4" />
    </svg>
  ) : (
    <svg
      viewBox="0 0 16 16"
      className="size-4 fill-none stroke-current"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M2.5 6.2h2.6L9 3v10L5.1 9.8H2.5z" />
      <path d="M11.4 5.6a3.4 3.4 0 0 1 0 4.8M13.3 3.9a6 6 0 0 1 0 8.2" />
    </svg>
  );
}
