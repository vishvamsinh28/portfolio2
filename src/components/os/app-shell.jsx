"use client";

import { cn } from "@/lib/utils";
import Link from "next/link";
import { useEffect, useState } from "react";

/**
 * Wraps a route so it reads as an Android app on a phone: a Material 3
 * top app bar (back arrow, title that fades in once the large headline
 * scrolls away), then the headline and content. On desktop the page's
 * Windows app window covers all of this.
 */
export function AppShell({ title, subtitle, hideHeader = false, className, children }) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 48);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div className={cn("w-full", className)}>
      {/* Material top app bar, under the status bar */}
      <div
        className={cn(
          "fixed inset-x-0 top-0 z-40 flex h-[104px] items-end pb-2 transition-colors duration-200 lg:hidden",
          scrolled ? "bg-surface-2" : "bg-paper",
        )}
      >
        <div className="flex h-14 w-full items-center gap-1 px-1">
          <Link
            href="/"
            aria-label="Back to home"
            className="flex size-12 items-center justify-center rounded-full text-ink transition-colors active:bg-white/10"
          >
            <svg viewBox="0 0 24 24" className="size-6 fill-current">
              <path d="M20 11H7.8l5.6-5.6L12 4l-8 8 8 8 1.4-1.4L7.8 13H20z" />
            </svg>
          </Link>
          <span
            className={cn(
              "text-title2 font-normal transition-opacity duration-200",
              scrolled || hideHeader ? "opacity-100" : "opacity-0",
            )}
          >
            {title}
          </span>
        </div>
      </div>

      {!hideHeader && (
        <header className="px-1 pt-9 lg:pt-0">
          <h1 className="text-[36px] font-normal leading-[44px]">{title}</h1>
          {subtitle && <p className="mt-1.5 text-body text-ink-2">{subtitle}</p>}
        </header>
      )}

      <div className={hideHeader ? "pt-10 lg:pt-0" : "mt-6"}>{children}</div>
    </div>
  );
}
