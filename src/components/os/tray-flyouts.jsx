"use client";

import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";

/**
 * The two flyouts that hang off the right of the Windows 11 taskbar:
 * Quick Settings (from the network/volume/battery cluster) and the
 * calendar (from the clock).
 */

const PANEL =
  "acrylic fixed bottom-[60px] right-3 z-[56] hidden overflow-hidden rounded-lg !bg-[#242424]/95 text-white !shadow-[inset_0_0_0_1px_rgba(255,255,255,.08),0_32px_64px_rgba(0,0,0,.5)] lg:block";

const MOTION = {
  initial: { opacity: 0, y: 24 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: 24, transition: { duration: 0.12 } },
  transition: { type: "spring", stiffness: 420, damping: 36 },
};

/** Close on Escape or a press outside the panel and its taskbar toggle. */
export function useDismiss(ref, toggleAttr, onClose) {
  useEffect(() => {
    const onKey = (event) => event.key === "Escape" && onClose();
    const onDown = (event) => {
      if (ref.current?.contains(event.target)) return;
      if (event.target.closest?.(`[${toggleAttr}]`)) return;
      onClose();
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onDown);
    };
  }, [ref, toggleAttr, onClose]);
}

/* ---------------------------------------------------------------- */
/* Quick Settings                                                     */
/* ---------------------------------------------------------------- */

const TOGGLES = [
  { key: "wifi", label: "Wi-Fi", path: "M10 15 7.8 12.6a3.2 3.2 0 0 1 4.4 0zM10 9a6 6 0 0 1 4.3 1.8l-1 1.1A4.6 4.6 0 0 0 10 10.5c-1.3 0-2.4.5-3.3 1.4l-1-1.1A6 6 0 0 1 10 9zm0-3.6c2.700 0 5.100 1.100 6.900 2.800l-1 1.100A8.400 8.400 0 0 0 10 6.900a8.400 8.400 0 0 0-5.900 2.400l-1-1.100A9.900 9.900 0 0 1 10 5.400z" },
  { key: "bluetooth", label: "Bluetooth", stroke: "m6 6.500 8 7-4 3.500v-14l4 3.500-8 7" },
  { key: "airplane", label: "Airplane mode", path: "M11 3.500v4.700l6 3.300v1.600l-6-1.800v3.200l1.800 1.300V17L10 16.200 7.200 17v-1.200L9 14.500v-3.200l-6 1.800v-1.600l6-3.300V3.500a1 1 0 0 1 2 0z" },
  { key: "saver", label: "Energy saver", stroke: "M10 17c-3.500 0-5.500-2.300-5.500-5.200C4.500 7.500 8.500 4 15.500 3.500c.5 7-2 13.500-5.500 13.500zM10 17c0-3.500 1.500-6.500 3.500-9" },
  { key: "night", label: "Night light", stroke: "M10 3.500a6.500 6.500 0 1 0 6.500 6.500A5 5 0 0 1 10 3.500z" },
  { key: "access", label: "Accessibility", stroke: "M10 5.500a1.200 1.200 0 1 0 0-2.400 1.200 1.200 0 0 0 0 2.400zM4.500 7.500l5.500 1 5.500-1M10 8.500v4l-2.500 4.500M10 12.500l2.500 4.500" },
];

export function QuickSettings({ settings, setSettings, battery, onClose }) {
  const ref = useRef(null);
  useDismiss(ref, "data-quick-toggle", onClose);

  const flip = (key) => setSettings((s) => ({ ...s, [key]: !s[key] }));

  return (
    <motion.section ref={ref} role="dialog" aria-label="Quick settings" {...MOTION} className={cn(PANEL, "w-[360px]")}>
      <ul className="grid grid-cols-3 gap-x-2 gap-y-4 p-5 pb-2">
        {TOGGLES.map(({ key, label, path, stroke }) => {
          const on = settings[key];
          return (
            <li key={key} className="flex flex-col items-center gap-2">
              <button
                type="button"
                aria-pressed={on}
                aria-label={label}
                onClick={() => flip(key)}
                className={cn(
                  "flex h-12 w-full items-center justify-center rounded-[4px] transition-colors",
                  on
                    ? "bg-tint text-on-tint hover:opacity-90"
                    : "bg-white/[0.06] text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,.08)] hover:bg-white/[0.1]",
                )}
              >
                <svg viewBox="0 0 20 20" className="size-5" aria-hidden>
                  {path ? (
                    <path d={path} fill="currentColor" />
                  ) : (
                    <path d={stroke} fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
                  )}
                </svg>
              </button>
              <span className="text-[12px] text-white/90">{label}</span>
            </li>
          );
        })}
      </ul>

      <div className="space-y-4 px-5 pb-5 pt-4">
        <Slider
          label="Brightness"
          value={settings.brightness}
          onChange={(brightness) => setSettings((s) => ({ ...s, brightness }))}
          icon={
            <g fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round">
              <circle cx="10" cy="10" r="3.2" />
              <path d="M10 2.500v2M10 15.500v2M2.500 10h2M15.500 10h2M4.700 4.700l1.400 1.400M13.900 13.900l1.400 1.400M4.700 15.300l1.400-1.400M13.900 6.100l1.400-1.400" />
            </g>
          }
        />
        <Slider
          label="Volume"
          value={settings.volume}
          onChange={(volume) => setSettings((s) => ({ ...s, volume }))}
          icon={
            <g fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 8h2.500l4-3.200v10.400l-4-3.200H3z" />
              <path d="M12.500 7.500a3.600 3.600 0 0 1 0 5M14.800 5.400a6.600 6.600 0 0 1 0 9.200" />
            </g>
          }
        />
      </div>

      <div className="flex h-12 items-center justify-between border-t border-white/[0.08] bg-black/20 px-5 text-[12px] text-white/90">
        <span>{battery ? `${Math.round(battery.level * 100)}%${battery.charging ? " · Charging" : ""}` : "Plugged in"}</span>
        <svg viewBox="0 0 20 20" className="size-4 fill-none stroke-current" strokeWidth="1.300" aria-hidden>
          <circle cx="10" cy="10" r="2.600" />
          <path d="M10 2.500 11.200 5l2.700-.6 1.700 1.700-.6 2.700 2.500 1.200-2.500 1.200.6 2.700-1.700 1.700-2.700-.6L10 17.500 8.800 15l-2.700.6-1.700-1.700.6-2.700L2.500 10 5 8.800l-.6-2.700 1.700-1.700 2.700.6z" strokeLinejoin="round" />
        </svg>
      </div>
    </motion.section>
  );
}

function Slider({ label, value, onChange, icon }) {
  return (
    <label className="flex items-center gap-3">
      <svg viewBox="0 0 20 20" className="size-5 shrink-0" aria-hidden>
        {icon}
      </svg>
      <input
        type="range"
        min="0"
        max="100"
        value={value}
        aria-label={label}
        onChange={(event) => onChange(Number(event.target.value))}
        className="fluent-slider w-full"
        style={{ "--fill": `${value}%` }}
      />
    </label>
  );
}

/* ---------------------------------------------------------------- */
/* Calendar                                                           */
/* ---------------------------------------------------------------- */

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

export function CalendarFlyout({ onClose }) {
  const ref = useRef(null);
  useDismiss(ref, "data-calendar-toggle", onClose);

  const today = new Date();
  const [cursor, setCursor] = useState(
    () => new Date(today.getFullYear(), today.getMonth(), 1),
  );

  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const lead = cursor.getDay();
  const days = new Date(year, month + 1, 0).getDate();
  const prevDays = new Date(year, month, 0).getDate();

  // Six full weeks, padded with the neighbouring months like Windows does.
  const cells = Array.from({ length: 42 }, (_, index) => {
    const day = index - lead + 1;
    if (day < 1) return { day: prevDays + day, muted: true };
    if (day > days) return { day: day - days, muted: true };
    return {
      day,
      today:
        day === today.getDate() &&
        month === today.getMonth() &&
        year === today.getFullYear(),
    };
  });

  const move = (delta) => setCursor(new Date(year, month + delta, 1));

  return (
    <motion.section ref={ref} role="dialog" aria-label="Calendar" {...MOTION} className={cn(PANEL, "w-[336px]")}>
      <p className="border-b border-white/[0.08] px-5 py-4 text-[14px]">
        {today.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}
      </p>

      <div className="px-3 pb-4 pt-3">
        <div className="flex items-center justify-between px-2">
          <span className="text-[14px] font-semibold">
            {cursor.toLocaleDateString("en-US", { month: "long", year: "numeric" })}
          </span>
          <span className="flex">
            <ArrowButton label="Previous month" onClick={() => move(-1)} d="m3 7 4-4 4 4" />
            <ArrowButton label="Next month" onClick={() => move(1)} d="m3 4 4 4 4-4" />
          </span>
        </div>

        <div className="mt-2 grid grid-cols-7 text-center text-[12px]">
          {WEEKDAYS.map((day) => (
            <span key={day} className="flex h-10 items-center justify-center font-semibold">
              {day}
            </span>
          ))}
          {cells.map((cell, index) => (
            <span key={index} className="flex h-10 items-center justify-center">
              <span
                className={cn(
                  "flex size-9 items-center justify-center rounded-full",
                  cell.today && "bg-tint font-semibold text-on-tint",
                  cell.muted && "text-white/40",
                )}
              >
                {cell.day}
              </span>
            </span>
          ))}
        </div>
      </div>
    </motion.section>
  );
}

function ArrowButton({ label, onClick, d }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="flex size-8 items-center justify-center rounded-[4px] text-white/80 transition-colors hover:bg-white/[0.08]"
    >
      <svg viewBox="0 0 14 11" className="h-[11px] w-3.5 fill-none stroke-current" strokeWidth="1.300" strokeLinecap="round" strokeLinejoin="round">
        <path d={d} />
      </svg>
    </button>
  );
}
