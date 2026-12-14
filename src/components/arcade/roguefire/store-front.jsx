"use client";

import { cn } from "@/lib/utils";
import { useEffect, useState } from "react";
import { KEYS } from "./keys";

/** RogueFire's face on the store shelf: app icon, desktop banner, phone card. */

export function RoguefireIcon({ className }) {
  return (
    <span aria-hidden className={cn("relative block shrink-0 overflow-hidden rounded-[24%]", className)} style={{ background: "linear-gradient(160deg, #ff8a3a 0%, #c23a2a 48%, #2a1030 100%)" }}>
      <svg viewBox="0 0 56 56" className="size-full">
        <rect x="0" y="40" width="56" height="16" fill="rgba(0,0,0,.35)" />
        <rect x="10" y="12" width="6" height="6" fill="#ffd23e" />
        <rect x="8" y="18" width="10" height="12" fill="#f4f4ff" />
        <rect x="18" y="20" width="14" height="4" fill="#0d0a14" />
        <rect x="30" y="19" width="6" height="6" fill="#ffd23e" />
        <rect x="9" y="30" width="3" height="10" fill="#0d0a14" />
        <rect x="14" y="30" width="3" height="10" fill="#0d0a14" />
        <circle cx="44" cy="22" r="6" fill="rgba(255,255,255,.18)" />
        <circle cx="44" cy="22" r="3" fill="#fff3a0" />
      </svg>
    </span>
  );
}

function useProgress() {
  const [p, setP] = useState(null);
  useEffect(() => {
    try {
      const s = JSON.parse(localStorage.getItem(KEYS.save) || "null");
      if (s) setP({ done: Object.keys(s.completed || {}).length, best: s.endless?.best || 0 });
    } catch {}
  }, []);
  return p;
}

const GRADIENT = "linear-gradient(105deg, #2a1030 0%, #7a2a1e 46%, #d4552a 100%)";

function Decor({ large = false }) {
  return (
    <span aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <span className={cn("arcade-float absolute -right-2 top-[18%] rounded-[3px] bg-white/[0.12]", large ? "size-4" : "size-3")} />
      <span className="arcade-float absolute right-[24%] top-[40%] size-2.5 rounded-full bg-[#ffd23e] shadow-[0_0_14px_5px_rgba(255,210,62,.35)]" style={{ animationDelay: "0.6s" }} />
      <span className={cn("arcade-float absolute left-[16%] top-[64%] rounded-full bg-[#ff6b35]/60", large ? "size-3" : "size-2")} style={{ animationDelay: "1.2s" }} />
      <span className={cn("arcade-float absolute -left-3 top-[30%] rounded-full bg-white/[0.1]", large ? "h-3 w-28" : "h-2.5 w-20")} style={{ animationDelay: "2s" }} />
    </span>
  );
}

export function RoguefireBanner({ onPlay }) {
  const p = useProgress();
  return (
    <button type="button" onClick={onPlay} className="group relative block w-full overflow-hidden rounded-[22px] text-left shadow-[0_24px_60px_-28px_rgba(0,0,0,.9)]" style={{ background: GRADIENT }}>
      <Decor />
      <span className="relative flex items-center gap-5 px-8 py-6">
        <RoguefireIcon className="size-14 shadow-[0_10px_26px_-8px_rgba(0,0,0,.6)]" />
        <span className="min-w-0 flex-1">
          <span className="block text-foot font-semibold uppercase tracking-[0.08em] text-white/65">Arcade · New</span>
          <span className="mt-0.5 block text-[24px] font-bold tracking-[-0.02em] text-white">RogueFire</span>
          <span className="mt-0.5 block truncate text-subhead text-white/75">Run, gun, dash. A 30-mission pixel campaign, endless runs, online co-op and Warzone.</span>
        </span>
        <span className="shrink-0 text-center">
          <span className="block rounded-full bg-white px-7 py-1.5 text-subhead font-bold text-black transition-transform group-hover:scale-[1.05]">Play</span>
          <span className="mt-1 block text-[9px] text-white/60">{p?.done ? `${p.done}/30 missions` : "Free · In-browser"}</span>
        </span>
      </span>
    </button>
  );
}

export function RoguefireCard({ onPlay }) {
  const p = useProgress();
  return (
    <button type="button" onClick={onPlay} className="relative block w-full overflow-hidden rounded-[28px] text-left shadow-[0_20px_50px_-20px_rgba(0,0,0,.8)] transition-transform duration-200 hover:-translate-y-1 active:scale-[0.99]" style={{ background: GRADIENT }}>
      <Decor large />
      <span className="absolute left-0 top-0 rounded-br-2xl bg-[#ff5d5d] px-4 py-2 text-foot font-bold uppercase tracking-wide text-white">New</span>
      <span className="relative block px-5 pb-6 pt-14">
        <span className="block text-[30px] font-bold leading-[34px] tracking-[-0.02em] text-white">RogueFire</span>
        <span className="mt-1.5 block text-subhead text-white/85">Run. Gun. Dash. Bring down the Concord.</span>
      </span>
      <span className="relative flex items-center gap-3 bg-black/25 p-3.5">
        <RoguefireIcon className="size-9 text-subhead" />
        <span className="min-w-0 flex-1 leading-tight">
          <span className="block truncate text-subhead font-semibold text-white">RogueFire</span>
          <span className="block truncate text-foot text-white/70">Run-and-gun · {p?.done ? `${p.done}/30 done` : "Free"}</span>
        </span>
        <span className="shrink-0 text-center">
          <span className="block rounded-full bg-white px-5 py-1.5 text-foot font-bold text-black">PLAY</span>
          <span className="mt-1 block text-[9px] text-white/60">Landscape on phones</span>
        </span>
      </span>
    </button>
  );
}
