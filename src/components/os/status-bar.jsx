"use client";

import { useBattery, useSignalBars } from "@/components/os/use-system-status";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

/**
 * The Pixel status bar: clock on the left, signal, Wi-Fi and battery on
 * the right, with the real time and battery where the browser shares them.
 * Phones only.
 */
export function StatusBar() {
  const pathname = usePathname();
  const [time, setTime] = useState(null);
  const battery = useBattery();
  const bars = useSignalBars();

  useEffect(() => {
    const tick = () =>
      setTime(
        new Date()
          .toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })
          .replace(/\s?[AP]M$/, ""),
      );
    tick();
    const id = setInterval(tick, 10_000);
    return () => clearInterval(id);
  }, []);

  // Stories are immersive — no chrome over the artwork.
  if (/^\/work\//.test(pathname)) return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-50 flex h-10 items-center justify-between px-6 pt-1 text-[14px] font-medium tabular-nums text-ink lg:hidden">
      <span suppressHydrationWarning>{time ?? ""}</span>
      <span className="flex items-center gap-[5px]" aria-hidden>
        {/* Wi-Fi: the filled Material wedge */}
        <svg viewBox="0 0 24 24" className="size-[17px] fill-current">
          <path d="M12 20.5 1 8.3A16.4 16.4 0 0 1 12 4.2c4.2 0 8 1.5 11 4.1z" />
        </svg>
        {/* Cellular: the triangle, filled from the left by strength */}
        <svg viewBox="0 0 24 24" className="size-[16px] fill-current">
          <defs>
            <clipPath id="pixel-signal">
              <rect x="0" y="0" width={2.5 + (19 * bars) / 4} height="24" />
            </clipPath>
          </defs>
          <path d="M21.5 2.5v19h-19z" opacity=".3" />
          <path d="M21.5 2.5v19h-19z" clipPath="url(#pixel-signal)" />
        </svg>
        <Battery battery={battery} />
      </span>
    </div>
  );
}

function Battery({ battery }) {
  // Safari withholds the Battery API; show nothing rather than a guess.
  if (!battery) return null;
  const percent = Math.round(battery.level * 100);
  const fill = Math.max(1, Math.round(battery.level * 13));

  return (
    <span className="ml-0.5 flex items-center gap-1 text-[13px]">
      {percent}%
      <svg viewBox="0 0 10 18" className="h-[15px] w-[9px]">
        <rect x="3" y="0" width="4" height="2" rx=".6" className="fill-current opacity-40" />
        <rect x="0.6" y="1.6" width="8.8" height="15.8" rx="1.8" className="fill-current opacity-30" />
        <rect
          x="0.6"
          y={17.4 - fill - 1.2}
          width="8.8"
          height={fill + 1.2}
          rx="1.8"
          className={battery.charging ? "fill-[#7fd1ae]" : "fill-current"}
        />
      </svg>
    </span>
  );
}
