"use client";

import { cn } from "@/lib/utils";
import { useEffect, useState } from "react";

import { PixelPanel, pixel } from "./pixel-ui";

/** Small shared menu pieces: the best-score badge with its two-step
 *  clear, and the how-to-steer guide tiles. */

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
          className={cn(
            pixel.className,
            "border-2 border-[#10122b] bg-[#3a1512] px-3 py-2 text-[8px] uppercase text-[#ff6961] shadow-[0_3px_0_0_#10122b] hover:brightness-125",
          )}
        >
          Clear best?
        </button>
        <button
          type="button"
          onClick={() => setArming(false)}
          className={cn(
            pixel.className,
            "border-2 border-[#10122b] bg-[#232848] px-3 py-2 text-[8px] uppercase text-white/80 shadow-[0_3px_0_0_#10122b] hover:brightness-125",
          )}
        >
          Keep
        </button>
      </div>
    );
  }

  return (
    <span
      className={cn(
        pixel.className,
        "flex items-center gap-2 border-2 border-[#10122b] bg-[#141830]/95 py-2 pl-3 pr-1 text-[8px] uppercase text-[#ffd23e] shadow-[0_3px_0_0_#10122b]",
      )}
    >
      ★ Best {best.toLocaleString()}
      <button
        type="button"
        aria-label="Clear best score"
        onClick={() => setArming(true)}
        className="flex size-6 items-center justify-center text-white/40 transition-colors hover:text-white/80"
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
    </span>
  );
}

export function GuideTiles() {
  return (
    <div className="flex w-full flex-col items-center [@media(max-height:560px)]:hidden">
      <div className="flex w-full items-stretch gap-2.5">
        <PixelPanel className="flex flex-1 items-center gap-2.5 px-3 py-3">
          <span className="flex size-8 shrink-0 items-center justify-center bg-[#ff9d6f]/[0.14]">
            <SteerGlyph className="-scale-x-100" />
          </span>
          <span className="min-w-0 leading-tight">
            <span className={cn(pixel.className, "block whitespace-nowrap text-[8px] uppercase text-white")}>
              Hold left
            </span>
            <span className="mt-1 block whitespace-nowrap text-cap2 text-white/55">
              steer left
            </span>
          </span>
        </PixelPanel>
        <PixelPanel className="flex flex-1 items-center justify-end gap-2.5 px-3 py-3 text-right">
          <span className="min-w-0 leading-tight">
            <span className={cn(pixel.className, "block whitespace-nowrap text-[8px] uppercase text-white")}>
              Hold right
            </span>
            <span className="mt-1 block whitespace-nowrap text-cap2 text-white/55">
              steer right
            </span>
          </span>
          <span className="flex size-8 shrink-0 items-center justify-center bg-[#ff9d6f]/[0.14]">
            <SteerGlyph />
          </span>
        </PixelPanel>
      </div>
      <div className="mt-4 hidden items-center gap-1.5 text-foot text-white/45 lg:flex">
        <Keycap>←</Keycap>
        <Keycap>→</Keycap>
        <span className="px-1">or</span>
        <Keycap>A</Keycap>
        <Keycap>D</Keycap>
        <span className="px-1">· hold to steer</span>
      </div>
    </div>
  );
}

function SteerGlyph({ className }) {
  return (
    <svg
      viewBox="0 0 16 16"
      className={cn("size-4 fill-none stroke-[#ffbe9c]", className)}
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M3 8h10M9.5 4.5 13 8l-3.5 3.5" />
    </svg>
  );
}

function Keycap({ children }) {
  return (
    <span
      className={cn(
        pixel.className,
        "inline-flex h-6 min-w-6 items-center justify-center border-2 border-[#10122b] bg-[#232848] px-1.5 text-[8px] text-white/75 shadow-[0_2px_0_0_#10122b]",
      )}
    >
      {children}
    </span>
  );
}
