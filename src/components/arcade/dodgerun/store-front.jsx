"use client";

import { cn } from "@/lib/utils";
import { useEffect, useState } from "react";

import { KEYS } from "./keys";

/** Dodgerun's face on the store shelf: app icon, desktop banner, phone card. */

export function DodgerunIcon({ className }) {
  return (
    <span
      aria-hidden
      className={cn("relative block shrink-0 overflow-hidden rounded-[24%]", className)}
      style={{
        background: "linear-gradient(160deg, #ff7a59 0%, #d33f74 48%, #4a2a9e 100%)",
      }}
    >
      <svg viewBox="0 0 56 56" className="size-full">
        <rect x="7" y="0" width="3" height="56" rx="1.5" fill="rgba(255,255,255,.35)" />
        <rect x="46" y="0" width="3" height="56" rx="1.5" fill="rgba(255,255,255,.35)" />
        <path d="M14 14h10l-5 8z" fill="rgba(255,255,255,.9)" />
        <path d="M32 14h10l-5 8z" fill="rgba(255,255,255,.9)" />
        <rect x="24" y="30" width="8" height="8" rx="2" fill="#ffd23e" />
        <circle cx="28" cy="46" r="5" fill="#fff" />
        <rect x="25.5" y="43.5" width="5" height="2.4" rx="1" fill="#3b2b8f" />
      </svg>
    </span>
  );
}

function useDodgerunBest() {
  const [bestScore, setBestScore] = useState(0);
  useEffect(() => {
    setBestScore(Number(localStorage.getItem(KEYS.best)) || 0);
  }, []);
  return bestScore;
}

const DODGERUN_GRADIENT =
  "linear-gradient(105deg, #58164e 0%, #7d1f45 46%, #b03a2e 100%)";

function DodgerunDecor({ large = false }) {
  return (
    <span aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <span
        className={cn(
          "arcade-float absolute -right-2 top-[20%] rounded-[3px] bg-white/[0.14]",
          large ? "size-4" : "size-3",
        )}
      />
      <span
        className={cn(
          "arcade-float absolute left-[18%] top-[62%] rounded-[3px] bg-white/[0.1]",
          large ? "size-3" : "size-2.5",
        )}
        style={{ animationDelay: "1.4s" }}
      />
      <span
        className="arcade-float absolute right-[26%] top-[44%] size-2.5 rounded-full bg-[#ffd23e] shadow-[0_0_14px_5px_rgba(255,210,62,.35)]"
        style={{ animationDelay: "0.6s" }}
      />
      <span
        className={cn(
          "arcade-float absolute -left-3 top-[30%] rounded-full bg-white/[0.12]",
          large ? "h-3 w-28" : "h-2.5 w-20",
        )}
        style={{ animationDelay: "2s" }}
      />
    </span>
  );
}

/** The featured banner on the desktop store's Arcade page. */
export function DodgerunBanner({ onPlay }) {
  const bestScore = useDodgerunBest();

  return (
    <button
      type="button"
      onClick={onPlay}
      className="group relative block w-full overflow-hidden rounded-[22px] text-left shadow-[0_24px_60px_-28px_rgba(0,0,0,.9)]"
      style={{ background: DODGERUN_GRADIENT }}
    >
      <DodgerunDecor />
      <span className="relative flex items-center gap-5 px-8 py-6">
        <DodgerunIcon className="size-14 shadow-[0_10px_26px_-8px_rgba(0,0,0,.6)]" />
        <span className="min-w-0 flex-1">
          <span className="block text-foot font-semibold uppercase tracking-[0.08em] text-white/65">
            Arcade · New
          </span>
          <span className="mt-0.5 block text-[24px] font-bold tracking-[-0.02em] text-white">DodgeRun</span>
          <span className="mt-0.5 block truncate text-subhead text-white/75">
            Hold left or right, dodge everything, race the bots. An endless
            pixel sprint.
          </span>
        </span>
        <span className="shrink-0 text-center">
          <span className="block rounded-full bg-white px-7 py-1.5 text-subhead font-bold text-black transition-transform group-hover:scale-[1.05]">
            Play
          </span>
          <span className="mt-1 block text-[9px] text-white/60">
            {bestScore > 0 ? `Best · ${bestScore.toLocaleString()}` : "Free · In-browser"}
          </span>
        </span>
      </span>
    </button>
  );
}

/** The Today-stack card on the phone store. */
export function DodgerunCard({ onPlay }) {
  const bestScore = useDodgerunBest();

  return (
    <button
      type="button"
      onClick={onPlay}
      className="relative block w-full overflow-hidden rounded-[28px] text-left shadow-[0_20px_50px_-20px_rgba(0,0,0,.8)] transition-transform duration-200 hover:-translate-y-1 active:scale-[0.99]"
      style={{ background: DODGERUN_GRADIENT }}
    >
      <DodgerunDecor large />
      <span className="absolute left-0 top-0 rounded-br-2xl bg-[#ff5d5d] px-4 py-2 text-foot font-bold uppercase tracking-wide text-white">
        New
      </span>

      <span className="relative block px-5 pb-6 pt-14">
        <span className="block text-[30px] font-bold leading-[34px] tracking-[-0.02em] text-white">DodgeRun</span>
        <span className="mt-1.5 block text-subhead text-white/85">
          Run. Dodge. Survive. Race the bots.
        </span>
      </span>

      <span className="relative flex items-center gap-3 bg-black/25 p-3.5">
        <DodgerunIcon className="size-9 text-subhead" />
        <span className="min-w-0 flex-1 leading-tight">
          <span className="block truncate text-subhead font-semibold text-white">DodgeRun</span>
          <span className="block truncate text-foot text-white/70">
            Pixel racer · {bestScore > 0 ? `Best ${bestScore.toLocaleString()}` : "Free"}
          </span>
        </span>
        <span className="shrink-0 text-center">
          <span className="block rounded-full bg-white px-5 py-1.5 text-foot font-bold text-black">
            PLAY
          </span>
          <span className="mt-1 block text-[9px] text-white/60">No ads, ever</span>
        </span>
      </span>
    </button>
  );
}
