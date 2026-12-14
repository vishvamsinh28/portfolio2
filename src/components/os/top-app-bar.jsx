"use client";

import { cn } from "@/lib/utils";
import Link from "next/link";
import { useEffect, useState } from "react";

/**
 * The Material 3 top app bar for phone screens: opaque under the status
 * bar, a back arrow, and a title that fades in (with the bar tinting to
 * the scrolled surface colour) once the page's own headline scrolls away.
 */
export function TopAppBar({ title, backHref = "/", backLabel = "Back to home", alwaysTitle = false }) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 48);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div
      className={cn(
        "fixed inset-x-0 top-0 z-40 flex h-[104px] items-end pb-2 transition-colors duration-200 lg:hidden",
        scrolled ? "bg-surface-2" : "bg-paper",
      )}
    >
      <div className="flex h-14 w-full items-center gap-1 px-1">
        <Link
          href={backHref}
          aria-label={backLabel}
          className="flex size-12 shrink-0 items-center justify-center rounded-full text-ink transition-colors active:bg-white/10"
        >
          <svg viewBox="0 0 24 24" className="size-6 fill-current" aria-hidden>
            <path d="M20 11H7.8l5.6-5.6L12 4l-8 8 8 8 1.4-1.4L7.8 13H20z" />
          </svg>
        </Link>
        <span
          className={cn(
            "min-w-0 truncate pr-4 text-title2 font-normal transition-opacity duration-200",
            scrolled || alwaysTitle ? "opacity-100" : "opacity-0",
          )}
        >
          {title}
        </span>
      </div>
    </div>
  );
}
