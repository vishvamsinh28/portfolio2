"use client";

import { cn } from "@/lib/utils";
import { useEffect, useState } from "react";

import { loadRecord } from "./keys";

/** Ludo's face on the store shelf: app icon, desktop banner, phone card. */

export function LudoIcon({ className }) {
  return (
    <span
      aria-hidden
      className={cn("relative block shrink-0 overflow-hidden rounded-[24%]", className)}
      style={{ background: "linear-gradient(160deg, #a3552b 0%, #6b3518 55%, #3b1c0c 100%)" }}
    >
      <svg viewBox="0 0 56 56" className="size-full">
        <path d="M22 8h12v14h14v12H34v14H22V34H8V22h14z" fill="#f3e6c9" />
        <path d="M22 8h12v14h14v12H34v14H22V34H8V22h14z" fill="none" stroke="#5a3a22" strokeWidth="1.2" opacity="0.6" />
        <rect x="26" y="10" width="4" height="12" fill="#c9a24a" opacity="0.9" />
        <rect x="34" y="26" width="12" height="4" fill="#c9a24a" opacity="0.9" />
        <rect x="26" y="34" width="4" height="12" fill="#c9a24a" opacity="0.9" />
        <rect x="10" y="26" width="12" height="4" fill="#c9a24a" opacity="0.9" />
        <rect x="8" y="8" width="12" height="12" rx="2" fill="#b5382b" />
        <rect x="36" y="8" width="12" height="12" rx="2" fill="#d4a02a" />
        <rect x="8" y="36" width="12" height="12" rx="2" fill="#3d7a52" />
        <rect x="36" y="36" width="12" height="12" rx="2" fill="#2f5d8a" />
        <circle cx="28" cy="28" r="4" fill="#c9a24a" />
        <circle cx="28" cy="28" r="1.5" fill="#3b1c0c" />
      </svg>
    </span>
  );
}

function useLudoRecord() {
  const [record, setRecord] = useState({ games: 0, wins: 0 });
  useEffect(() => {
    setRecord(loadRecord());
  }, []);
  return record;
}

const LUDO_GRADIENT = "linear-gradient(105deg, #4a1f0e 0%, #8a3d1c 48%, #c47a2a 100%)";

/** A soft streak of light across the lacquer; nothing sits over the name. */
function LudoDecor() {
  return (
    <span aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <span className="arcade-float absolute -left-3 top-[30%] h-3 w-24 rounded-full bg-white/[0.1]" style={{ animationDelay: "2s" }} />
      <span className="absolute -right-10 -top-10 size-40 rounded-full bg-white/[0.06]" />
    </span>
  );
}

/** The featured banner on the desktop store's Arcade page. */
export function LudoBanner({ onPlay }) {
  const record = useLudoRecord();
  return (
    <button
      type="button"
      onClick={onPlay}
      className="group relative block w-full overflow-hidden rounded-[22px] text-left shadow-[0_24px_60px_-28px_rgba(0,0,0,.9)]"
      style={{ background: LUDO_GRADIENT }}
    >
      <LudoDecor />
      <span className="relative flex items-center gap-5 px-8 py-6">
        <LudoIcon className="size-14 shadow-[0_10px_26px_-8px_rgba(0,0,0,.6)]" />
        <span className="min-w-0 flex-1">
          <span className="block text-foot font-semibold uppercase tracking-[0.08em] text-white/65">Arcade · New</span>
          <span className="mt-0.5 block text-[24px] font-bold tracking-[-0.02em] text-white">Ludo</span>
          <span className="mt-0.5 block truncate text-subhead text-white/75">
            Throw four cowries and race four pieces home. Play at your table or online with friends.
          </span>
        </span>
        <span className="shrink-0 text-center">
          <span className="block rounded-full bg-white px-7 py-1.5 text-subhead font-bold text-black transition-transform group-hover:scale-[1.05]">
            Play
          </span>
          <span className="mt-1 block text-[9px] text-white/60">{record.wins > 0 ? `Wins · ${record.wins}` : "Free · In-browser"}</span>
        </span>
      </span>
    </button>
  );
}

/** The Today-stack card on the phone store. */
export function LudoCard({ onPlay }) {
  const record = useLudoRecord();
  return (
    <button
      type="button"
      onClick={onPlay}
      className="relative block w-full overflow-hidden rounded-[28px] text-left shadow-[0_20px_50px_-20px_rgba(0,0,0,.8)] transition-transform duration-200 hover:-translate-y-1 active:scale-[0.99]"
      style={{ background: LUDO_GRADIENT }}
    >
      <LudoDecor />
      <span className="absolute left-0 top-0 rounded-br-2xl bg-[#d4a02a] px-4 py-2 text-foot font-bold uppercase tracking-wide text-[#2a1708]">
        New
      </span>

      <span className="relative block px-5 pb-6 pt-14">
        <span className="block text-[30px] font-bold leading-[34px] tracking-[-0.02em] text-white">Ludo</span>
        <span className="mt-1.5 block text-subhead text-white/85">Four kodi. Four pieces. First one home wins.</span>
      </span>

      <span className="relative flex items-center gap-3 bg-black/25 p-3.5">
        <LudoIcon className="size-9 text-subhead" />
        <span className="min-w-0 flex-1 leading-tight">
          <span className="block truncate text-subhead font-semibold text-white">Ludo</span>
          <span className="block truncate text-foot text-white/70">
            Board game · {record.wins > 0 ? `${record.wins} ${record.wins === 1 ? "win" : "wins"}` : "Free"}
          </span>
        </span>
        <span className="shrink-0 text-center">
          <span className="block rounded-full bg-white px-5 py-1.5 text-foot font-bold text-black">PLAY</span>
          <span className="mt-1 block text-[9px] text-white/60">No ads, ever</span>
        </span>
      </span>
    </button>
  );
}
