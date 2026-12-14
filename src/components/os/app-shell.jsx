"use client";

import { cn } from "@/lib/utils";
import Link from "next/link";

/**
 * Wraps a route so it reads as an app on a phone: a translucent nav bar that
 * pins to the top, a Large Title underneath, then the content. On desktop the
 * chrome disappears and only the title remains.
 */
export function AppShell({ title, subtitle, hideHeader = false, className, children }) {
  return (
    <div className={cn("w-full", className)}>
      {/* iOS nav bar */}
      <div className="fixed inset-x-0 top-0 z-40 flex h-[100px] items-end bg-paper/80 pb-2 backdrop-blur-xl lg:hidden">
        <div className="relative flex h-11 w-full items-center px-4">
          <Link
            href="/"
            className="flex items-center gap-1 text-body font-normal text-tint"
          >
            <svg viewBox="0 0 12 20" className="h-[19px] w-[11px] fill-none stroke-tint" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <path d="M10 2 2 10l8 8" />
            </svg>
            Home
          </Link>
          <span className="pointer-events-none absolute inset-x-0 text-center text-headline">
            {title}
          </span>
        </div>
      </div>

      {!hideHeader && (
      <header className="pt-9 lg:pt-0">
        <h1 className="text-[40px] font-bold leading-[1.05] tracking-[-0.03em] lg:hero-shadow lg:text-[52px] lg:text-white">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-2 text-callout text-ink-2 lg:text-body lg:text-white/80 lg:[text-shadow:0_1px_8px_rgba(0,25,70,.35)]">{subtitle}</p>
        )}
      </header>
      )}

      <div className={hideHeader ? "pt-9 lg:pt-0" : "mt-6"}>{children}</div>
    </div>
  );
}
