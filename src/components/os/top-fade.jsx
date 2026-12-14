"use client";

import { usePathname } from "next/navigation";

/**
 * Phone-only scrim under the status bar so scrolling article text fades
 * out beneath the clock. Blog articles only — stories hide the status
 * bar entirely and the fixed home screen never scrolls.
 */
export function TopFade() {
  const pathname = usePathname();
  if (!/^\/blogs\/./.test(pathname)) return null;

  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-x-0 top-0 z-40 h-24 bg-gradient-to-b from-paper via-paper/85 to-transparent lg:hidden"
    />
  );
}
