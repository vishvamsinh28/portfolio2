"use client";

import { useBattery, useSignalBars } from "@/components/os/use-system-status";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

/** iOS status bar with the real clock, battery and connection. Phones only. */
export function StatusBar() {
  const pathname = usePathname();
  const [time, setTime] = useState(null);
  const battery = useBattery();
  const bars = useSignalBars();

  useEffect(() => {
    const tick = () =>
      setTime(
        new Date().toLocaleTimeString("en-US", {
          hour: "numeric",
          minute: "2-digit",
        }),
      );
    tick();
    const id = setInterval(tick, 10_000);
    return () => clearInterval(id);
  }, []);

  // Stories are immersive — no chrome over the artwork.
  if (/^\/work\//.test(pathname)) return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-50 flex h-[54px] items-center justify-between px-8 pt-2 text-[15px] font-semibold tracking-[-0.2px] text-ink lg:hidden">
      <span suppressHydrationWarning>{time ?? ""}</span>
      <span className="flex items-center gap-1.5" aria-hidden>
        <svg viewBox="0 0 20 12" className="h-[11px] w-[18px] fill-ink">
          {[0, 1, 2, 3].map((bar) => (
            <rect
              key={bar}
              x={bar * 5}
              y={9 - bar * 3}
              width="3.4"
              height={3 + bar * 3}
              rx="1.1"
              opacity={bar < bars ? 1 : 0.35}
            />
          ))}
        </svg>
        <svg viewBox="0 0 16 12" className="h-[11px] w-[16px] fill-ink">
          <path d="M8 11 5.7 8.4a3.4 3.4 0 0 1 4.6 0z" />
          <path d="M8 4.5c1.8 0 3.4.7 4.6 1.9l1.4-1.6A8.8 8.8 0 0 0 8 2.4a8.8 8.8 0 0 0-6 2.4l1.4 1.6A6.7 6.7 0 0 1 8 4.5z" />
        </svg>
        <Battery battery={battery} />
      </span>
    </div>
  );
}

function Battery({ battery }) {
  // Safari (all of iOS) withholds the Battery API; a faked "full" reads
  // as a wrong number, so show nothing rather than lie.
  if (!battery) return null;
  const level = battery.level;
  const width = Math.max(2, Math.round(level * 20));

  return (
    <svg viewBox="0 0 30 13" className="h-[13px] w-[28px]">
      <rect
        x="0.6"
        y="0.6"
        width="24.8"
        height="11.8"
        rx="3.6"
        fill="none"
        stroke="currentColor"
        strokeOpacity="0.4"
        className="text-ink"
      />
      <rect
        x="2.2"
        y="2.2"
        width={width}
        height="8.6"
        rx="2"
        className={battery?.charging ? "fill-[#30d158]" : "fill-ink"}
      />
      <path
        d="M27.4 4.4v4.2a2.2 2.2 0 0 0 0-4.2z"
        className="fill-ink"
        fillOpacity="0.4"
      />
    </svg>
  );
}
