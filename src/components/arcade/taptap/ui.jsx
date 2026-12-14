"use client";

import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import { useEffect, useState } from "react";

import { DIFFS, DIFF_ORDER } from "./config";

/** TapTap's overlay primitives, HUD pieces and menu widgets. */

export function Overlay({ children, dim = false, frost = false }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.22 }}
      className={cn(
        "pointer-events-none absolute inset-0",
        dim && "bg-black/55 backdrop-blur-md",
        frost && "bg-[#05060f]/40 backdrop-blur-lg",
      )}
    >
      <div className="relative h-full">{children}</div>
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

export function GameButton({ primary = false, size = "md", onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "rounded-full font-bold transition-[transform,background-color] duration-150 hover:scale-[1.045] active:scale-95",
        size === "lg" ? "px-10 py-3.5 text-headline" : "px-7 py-2.5 text-subhead",
        primary
          ? "bg-white text-[#0b0d16] shadow-[0_10px_36px_-8px_rgba(255,255,255,.45)]"
          : "bg-white/[0.08] text-white ring-1 ring-white/[0.12] backdrop-blur-xl hover:bg-white/[0.14]",
      )}
    >
      {children}
    </button>
  );
}

/**
 * The phone score: no pill, no border — just the number, sitting on a
 * backdrop blur that is masked out radially so it dissolves into the game.
 */
export function ScoreGlow({ score }) {
  const fade =
    "radial-gradient(ellipse 62% 58% at 50% 50%, black 28%, transparent 74%)";
  return (
    <div className="relative flex items-center justify-center px-7 py-3">
      <span
        aria-hidden
        className="absolute -inset-3 backdrop-blur-md"
        style={{
          WebkitMaskImage: fade,
          maskImage: fade,
          background:
            "radial-gradient(ellipse 55% 52% at 50% 50%, rgba(5,6,15,.5), transparent 72%)",
        }}
      />
      <motion.span
        key={score}
        initial={{ scale: score > 0 ? 1.3 : 1 }}
        animate={{ scale: 1 }}
        transition={{ type: "spring", stiffness: 500, damping: 22 }}
        className="relative text-[30px] font-bold leading-none text-white tabular-nums"
        style={{
          textShadow:
            "0 0 18px rgba(124,196,255,.65), 0 2px 12px rgba(0,0,0,.7)",
        }}
      >
        {score}
      </motion.span>
    </div>
  );
}

/** The desktop score: frosted pill beside the pause control. */
export function ScorePill({ score }) {
  return (
    <motion.div
      key={score}
      initial={{ scale: score > 0 ? 1.25 : 1 }}
      animate={{ scale: 1 }}
      transition={{ type: "spring", stiffness: 500, damping: 22 }}
      className="rounded-full bg-black/30 px-5 py-1 ring-1 ring-white/[0.12] backdrop-blur-xl"
    >
      <span
        className="text-[24px] font-bold leading-8 text-white tabular-nums"
        style={{ textShadow: "0 0 16px rgba(124,196,255,.55)" }}
      >
        {score}
      </span>
    </motion.div>
  );
}

export function HudButton({ label, onClick, children }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="flex size-10 items-center justify-center rounded-full bg-black/25 text-white/85 ring-1 ring-white/[0.1] backdrop-blur-xl transition-colors hover:bg-black/45 hover:text-white"
    >
      {children}
    </button>
  );
}

/** Best score chip with a two-step clear control. */
export function BestBadge({ best, onClear }) {
  const [arming, setArming] = useState(false);

  useEffect(() => {
    if (!arming) return undefined;
    const timer = setTimeout(() => setArming(false), 3200);
    return () => clearTimeout(timer);
  }, [arming]);

  if (arming) {
    return (
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => {
            onClear();
            setArming(false);
          }}
          className="rounded-full bg-[#ff453a]/[0.16] px-4 py-1.5 text-foot font-bold text-[#ff6961] transition-colors hover:bg-[#ff453a]/[0.26]"
        >
          Clear best score?
        </button>
        <button
          type="button"
          onClick={() => setArming(false)}
          className="rounded-full bg-white/[0.08] px-3.5 py-1.5 text-foot font-semibold text-white/80 transition-colors hover:bg-white/[0.14]"
        >
          Keep
        </button>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-0.5 rounded-full bg-white/[0.07] py-1 pl-4 pr-1.5 ring-1 ring-white/[0.08] backdrop-blur-xl">
      <span className="text-foot font-bold uppercase tracking-[0.12em] text-[#ffd60a]">
        ★ Best {best}
      </span>
      <button
        type="button"
        aria-label="Clear best score"
        onClick={() => setArming(true)}
        className="flex size-7 items-center justify-center rounded-full text-white/40 transition-colors hover:bg-white/[0.1] hover:text-white/80"
      >
        <svg
          viewBox="0 0 16 16"
          className="size-3.5 fill-none stroke-current"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M2.8 4.5h10.4M6.2 4.2V3a.8.8 0 0 1 .8-.8h2a.8.8 0 0 1 .8.8v1.2M4.4 4.8l.7 8a1 1 0 0 0 1 .9h3.8a1 1 0 0 0 1-.9l.7-8M6.7 7.2l.2 4M9.3 7.2l-.2 4" />
        </svg>
      </button>
    </div>
  );
}

/** Easy / Medium / Hard, with the current pick's one-liner underneath. */
export function DifficultyPicker({ value, onChange }) {
  return (
    <div className="flex flex-col items-center">
      <span className="text-cap2 font-semibold uppercase tracking-[0.3em] text-white/40">
        Difficulty
      </span>
      <div className="mt-2 flex rounded-full bg-white/[0.07] p-1 ring-1 ring-white/[0.1] backdrop-blur-xl">
        {DIFF_ORDER.map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => onChange(key)}
            className={cn(
              "rounded-full px-4 py-1.5 text-foot font-semibold transition-colors",
              key === value
                ? "bg-white text-[#0b0d16]"
                : "text-white/70 hover:text-white",
            )}
          >
            {DIFFS[key].label}
          </button>
        ))}
      </div>
      <span className="mt-2 text-cap1 text-white/45">{DIFFS[value].blurb}</span>
    </div>
  );
}

/** The tap guide: two mirrored zones, plus keycaps on desktop. */
export function GuideTiles() {
  return (
    <div className="flex w-full flex-col items-center [@media(max-height:520px)]:hidden">
      <div className="flex w-full max-w-[400px] items-stretch gap-2.5 px-6">
        <div className="flex flex-1 items-center gap-2.5 rounded-2xl bg-white/[0.055] px-3.5 py-3 ring-1 ring-white/[0.08] backdrop-blur-xl">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#7cc4ff]/[0.14]">
            <ArrowGlyph className="-scale-x-100" />
          </span>
          <span className="min-w-0 leading-tight">
            <span className="block whitespace-nowrap text-subhead font-semibold text-white">
              Tap left
            </span>
            <span className="block whitespace-nowrap text-foot text-white/55">
              up-left
            </span>
          </span>
        </div>
        <div className="flex flex-1 items-center justify-end gap-2.5 rounded-2xl bg-white/[0.055] px-3.5 py-3 text-right ring-1 ring-white/[0.08] backdrop-blur-xl">
          <span className="min-w-0 leading-tight">
            <span className="block whitespace-nowrap text-subhead font-semibold text-white">
              Tap right
            </span>
            <span className="block whitespace-nowrap text-foot text-white/55">
              up-right
            </span>
          </span>
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#7cc4ff]/[0.14]">
            <ArrowGlyph />
          </span>
        </div>
      </div>
      <div className="mt-4 hidden items-center gap-1.5 text-foot text-white/45 lg:flex">
        <Keycap>←</Keycap>
        <Keycap>→</Keycap>
        <span className="px-1">or</span>
        <Keycap>A</Keycap>
        <Keycap>D</Keycap>
      </div>
    </div>
  );
}

function ArrowGlyph({ className }) {
  return (
    <svg
      viewBox="0 0 16 16"
      className={cn("size-4 fill-none stroke-[#9cd2ff]", className)}
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M4 12 12 4M6.5 4H12v5.5" />
    </svg>
  );
}

function Keycap({ children }) {
  return (
    <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-md bg-white/[0.08] px-1.5 text-cap1 font-semibold text-white/75 shadow-[0_1.5px_0_rgba(255,255,255,.12)] ring-1 ring-white/[0.14]">
      {children}
    </span>
  );
}

