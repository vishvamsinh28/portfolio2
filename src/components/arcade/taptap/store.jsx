"use client";

import { cn } from "@/lib/utils";
import { useEffect, useState } from "react";

import { BEST_KEY } from "./config";

/** TapTap's face on the store shelf: app icon, desktop banner, phone card. */

/** The game's app icon: two ledges and the climbing ball. */
export function TapTapIcon({ className }) {
  return (
    <span
      aria-hidden
      className={cn("relative block shrink-0 overflow-hidden rounded-[24%]", className)}
      style={{
        background:
          "linear-gradient(160deg, #7b6cff 0%, #3d7bff 52%, #22d3ee 100%)",
      }}
    >
      <svg viewBox="0 0 56 56" className="size-full">
        <rect x="-8" y="14" width="27" height="7" rx="3.5" fill="rgba(255,255,255,.94)" />
        <rect x="37" y="27" width="27" height="7" rx="3.5" fill="rgba(255,255,255,.94)" />
        <circle cx="21" cy="52" r="2.4" fill="rgba(255,255,255,.25)" />
        <circle cx="24" cy="48" r="3.4" fill="rgba(255,255,255,.5)" />
        <circle cx="28" cy="42.5" r="6.5" fill="#fff" />
      </svg>
    </span>
  );
}

function useBestScore() {
  const [bestScore, setBestScore] = useState(0);
  useEffect(() => {
    setBestScore(Number(localStorage.getItem(BEST_KEY)) || 0);
  }, []);
  return bestScore;
}

const ARCADE_GRADIENT =
  "linear-gradient(105deg, #2b1e5e 0%, #20296e 44%, #0e3f66 100%)";

function ArcadeDecor({ large = false }) {
  return (
    <span aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <span
        className={cn(
          "arcade-float absolute -left-3 top-[24%] rounded-full bg-white/[0.14]",
          large ? "h-3 w-32" : "h-2.5 w-24",
        )}
      />
      <span
        className={cn(
          "arcade-float absolute -right-3 top-[55%] rounded-full bg-white/[0.12]",
          large ? "h-3 w-40" : "h-2.5 w-32",
        )}
        style={{ animationDelay: "1.1s" }}
      />
      <span
        className={cn(
          "arcade-float absolute -left-2 top-[82%] rounded-full bg-white/[0.08]",
          large ? "h-3 w-24" : "h-2.5 w-16",
        )}
        style={{ animationDelay: "2s" }}
      />
      <span
        className="arcade-float absolute right-[30%] top-[38%] size-2.5 rounded-full bg-white shadow-[0_0_14px_5px_rgba(124,196,255,.45)]"
        style={{ animationDelay: "0.5s" }}
      />
    </span>
  );
}

/** The featured banner on the desktop store's Arcade page. */
export function ArcadeBanner({ onPlay }) {
  const bestScore = useBestScore();

  return (
    <button
      type="button"
      onClick={onPlay}
      className="group relative block w-full overflow-hidden rounded-lg text-left shadow-[inset_0_0_0_1px_rgba(255,255,255,.08),0_8px_20px_rgba(0,0,0,.3)]"
      style={{ background: ARCADE_GRADIENT }}
    >
      <ArcadeDecor />
      <span className="relative flex items-center gap-5 px-8 py-6">
        <TapTapIcon className="size-14 shadow-[0_10px_26px_-8px_rgba(0,0,0,.6)]" />
        <span className="min-w-0 flex-1">
          <span className="block text-[12px] font-semibold text-white/70">
            Arcade
          </span>
          <span className="mt-0.5 block text-[22px] font-semibold text-white">
            TapTap
          </span>
          <span className="mt-0.5 block truncate text-subhead text-white/75">
            Hop the draft, dodge the ledges. An endless climb, playable right
            here.
          </span>
        </span>
        <span className="shrink-0 text-center">
          <span className="block rounded-[4px] bg-tint px-7 py-1.5 text-[13px] font-semibold text-on-tint transition-opacity group-hover:opacity-90">
            Play
          </span>
          <span className="mt-1 block text-[9px] text-white/60">
            {bestScore > 0 ? `Best · ${bestScore}` : "Free · In-browser"}
          </span>
        </span>
      </span>
    </button>
  );
}

/** The Today-stack card that leads the phone store. */
export function ArcadeCard({ onPlay }) {
  const bestScore = useBestScore();

  return (
    <button
      type="button"
      onClick={onPlay}
      className="relative block w-full overflow-hidden rounded-[28px] text-left transition-transform duration-200 active:scale-[0.99]"
      style={{ background: ARCADE_GRADIENT }}
    >
      <ArcadeDecor large />
      <span className="absolute left-4 top-4 rounded-lg bg-white/20 px-3 py-1.5 text-cap1 font-medium text-white backdrop-blur">
        Arcade
      </span>

      <span className="relative block px-5 pb-6 pt-14">
        <span className="block text-[30px] font-medium leading-[36px] text-white">
          TapTap
        </span>
        <span className="mt-1.5 block text-subhead text-white/85">
          Tap left or right. Climb forever.
        </span>
      </span>

      <span className="relative flex items-center gap-3 bg-black/25 p-3.5">
        <TapTapIcon className="size-9 text-subhead" />
        <span className="min-w-0 flex-1 leading-tight">
          <span className="block truncate text-subhead font-semibold text-white">
            TapTap
          </span>
          <span className="block truncate text-foot text-white/70">
            Endless arcade · {bestScore > 0 ? `Best ${bestScore}` : "Free"}
          </span>
        </span>
        <span className="shrink-0 text-center">
          <span className="flex h-10 items-center rounded-full bg-tint px-6 text-subhead font-medium text-on-tint">
            Play
          </span>
          <span className="mt-1 block text-[9px] text-white/60">No ads, ever</span>
        </span>
      </span>
    </button>
  );
}
