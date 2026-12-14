"use client";

import { MONTH_NAMES, NOW, ROLES, YEARS } from "@/components/apps/experience/roles";
import { AppWindow } from "@/components/os/window";
import { DATA } from "@/data/resume";
import { cn } from "@/lib/utils";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

/* Roles run for months, so Month and Year are the views that show them. */
const VIEWS = ["Month", "Year"];
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const FIRST = Math.min(...ROLES.map((role) => role.from));
const NOW_YEAR = Math.floor(NOW / 12);

/**
 * Experience as the Windows Calendar app: the navigation pane with a mini
 * month and one "calendar" per role, and a year view whose twelve cells
 * carry each role as a multi-month event bar. Selecting a bar opens the
 * role in the details pane.
 */
export function CalendarWindow() {
  const [view, setView] = useState("Year");
  const [month, setMonth] = useState(NOW); // months since year 0, for Month view
  const [year, setYear] = useState(NOW_YEAR);
  const [hidden, setHidden] = useState([]);
  const [openId, setOpenId] = useState(null);

  const open = ROLES.find((role) => role.id === openId);
  const visible = ROLES.filter((role) => !hidden.includes(role.id));
  // Lanes keep a role on the same row in every month cell of the year.
  const lanes = visible.filter((role) => role.from <= year * 12 + 11 && role.to >= year * 12);

  const canGo = (delta) =>
    view === "Year" ? YEARS.includes(year + delta) : month + delta >= FIRST && month + delta <= NOW;
  const go = (delta) => {
    if (view === "Year") return setYear(year + delta);
    setMonth(month + delta);
    setYear(Math.floor((month + delta) / 12));
  };
  const openMonth = (index) => {
    setMonth(index);
    setYear(Math.floor(index / 12));
    setView("Month");
  };
  const select = (role) => {
    setOpenId(role.id);
    if (view === "Month" && (month < role.from || month > role.to)) openMonth(role.to);
    if (Math.floor(role.to / 12) < year || Math.floor(role.from / 12) > year) {
      setYear(Math.floor(role.to / 12));
    }
  };

  return (
    <AppWindow title="Experience" icon="experience">
      {/* Navigation pane */}
      <aside className="scroll-area flex w-[280px] shrink-0 flex-col overflow-y-auto px-3 pb-3">
        <Link
          href="/mail?compose=Let%E2%80%99s%20talk"
          className="mt-1 flex h-9 items-center gap-3 rounded-[4px] bg-tint px-3 text-[14px] font-semibold text-on-tint transition-colors hover:bg-tint/90"
        >
          <svg viewBox="0 0 12 12" className="size-3 fill-none stroke-current" strokeWidth="1.3">
            <path d="M6 1v10M1 6h10" />
          </svg>
          New event
        </Link>

        <MiniMonth />

        <h3 className="mt-5 px-1 text-[13px] font-semibold">{DATA.name}</h3>
        <ul className="mt-1">
          {ROLES.map((role) => {
            const shown = !hidden.includes(role.id);
            return (
              <li key={role.id} className="flex items-center">
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={shown}
                  aria-label={`Show ${role.company}`}
                  onClick={() =>
                    setHidden((list) => (shown ? [...list, role.id] : list.filter((id) => id !== role.id)))
                  }
                  style={shown ? { backgroundColor: role.color, borderColor: role.color } : undefined}
                  className="m-1.5 flex size-[18px] shrink-0 items-center justify-center rounded-[3px] border border-white/60 transition-colors"
                >
                  {shown && (
                    <svg viewBox="0 0 12 12" className="size-3 fill-none stroke-black" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                      <path d="m2.500 6.200 2.300 2.300 4.700-5" />
                    </svg>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => select(role)}
                  className={cn(
                    "min-w-0 flex-1 truncate rounded-[4px] px-2 py-1.5 text-left text-[13px] hover:bg-white/[0.06]",
                    openId === role.id && "bg-white/[0.06]",
                  )}
                >
                  {role.company}
                </button>
              </li>
            );
          })}
        </ul>

        <h3 className="mt-5 px-1 text-[13px] font-semibold">Stack</h3>
        <div className="mt-2 flex flex-wrap gap-1.5 px-1">
          {DATA.skills.map((skill) => (
            <span key={skill} className="rounded-[4px] border border-white/[0.08] bg-white/[0.05] px-2 py-0.5 text-[12px] text-ink/90">
              {skill}
            </span>
          ))}
        </div>
      </aside>

      {/* Calendar surface */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-tl-lg border-l border-t border-white/[0.06] bg-[#272727]">
        <div className="flex h-12 shrink-0 items-center gap-1 px-3">
          <ArrowButton label={`Next ${view.toLowerCase()}`} disabled={!canGo(1)} onClick={() => go(1)} up />
          <ArrowButton label={`Previous ${view.toLowerCase()}`} disabled={!canGo(-1)} onClick={() => go(-1)} />
          <h2 key={view + (view === "Year" ? year : month)} className="doc-in ml-2 text-[20px] font-semibold tabular-nums">
            {view === "Year" ? year : `${MONTH_NAMES[month % 12]} ${Math.floor(month / 12)}`}
          </h2>

          <div className="ml-auto flex h-8 items-center">
            <button
              type="button"
              onClick={() => {
                setYear(NOW_YEAR);
                setMonth(NOW);
              }}
              className="mr-2 flex h-8 items-center gap-2 rounded-[4px] px-3 text-[13px] hover:bg-white/[0.06]"
            >
              <svg viewBox="0 0 16 16" className="size-4 fill-none stroke-current" strokeWidth="1.1">
                <rect x="2" y="3" width="12" height="11" rx="1.500" />
                <path d="M2 6.500h12M5 1.500v3M11 1.500v3" strokeLinecap="round" />
                <rect x="7" y="9" width="2" height="2" fill="currentColor" stroke="none" />
              </svg>
              Today
            </button>
            {VIEWS.map((name) => (
              <button
                key={name}
                type="button"
                aria-pressed={view === name}
                onClick={() => {
                  if (name === "Month") setMonth(Math.min(NOW, Math.max(FIRST, year * 12 + (month % 12))));
                  setView(name);
                }}
                className={cn(
                  "relative flex h-8 items-center rounded-[4px] px-3 text-[13px] hover:bg-white/[0.06]",
                  view === name ? "font-semibold text-ink" : "text-ink-2",
                )}
              >
                {name}
                {view === name && <span className="absolute inset-x-3 bottom-0 h-[3px] rounded-full bg-tint" />}
              </button>
            ))}
          </div>
        </div>

        <div className="flex min-h-0 flex-1">
          {view === "Month" ? (
            <MonthView key={month} month={month} roles={visible} openId={openId} onSelect={select} />
          ) : (
          <div key={year} className="doc-in grid min-w-0 flex-1 grid-cols-4 grid-rows-3 border-t border-white/[0.08]">
            {MONTH_NAMES.map((name, month) => {
              const index = year * 12 + month;
              const today = index === NOW;
              return (
                <div
                  key={name}
                  className={cn(
                    "min-w-0 border-b border-r border-white/[0.08] pt-2 [&:nth-child(4n)]:border-r-0",
                    index > NOW && "bg-black/10",
                  )}
                >
                  <button
                    type="button"
                    onClick={() => openMonth(index)}
                    disabled={index < FIRST || index > NOW}
                    className={cn(
                      "mx-1 mb-2 flex items-center rounded-[4px] px-1 text-[13px] enabled:hover:bg-white/[0.06] enabled:hover:text-ink",
                      today ? "font-semibold text-tint" : "text-ink-2",
                    )}
                  >
                    {today && <span className="-ml-1 mr-1.5 h-4 w-[3px] rounded-full bg-tint" />}
                    {name}
                  </button>
                  <div className="space-y-1">
                    {lanes.map((role) => {
                      if (index < role.from || index > role.to) return <div key={role.id} className="h-6" />;
                      const starts = index === role.from;
                      const ends = index === role.to;
                      const labelled = starts || month === 0;
                      return (
                        <button
                          key={role.id}
                          type="button"
                          onClick={() => select(role)}
                          aria-label={`${role.company}, ${role.when}`}
                          style={{ backgroundColor: `${role.color}${openId === role.id ? "66" : "38"}`, borderColor: role.color }}
                          className={cn(
                            "relative block h-6 w-full text-left transition-[background-color,filter] hover:brightness-125",
                            starts && "ml-1.5 w-[calc(100%-6px)] rounded-l-[3px] border-l-[3px]",
                            ends && "rounded-r-[3px]",
                            ends && (starts ? "w-[calc(100%-12px)]" : "w-[calc(100%-6px)]"),
                          )}
                        >
                          {labelled && (
                            <span className="absolute inset-y-0 left-2 z-10 flex w-max max-w-[220px] items-center truncate text-[12px] text-white">
                              {role.company.replace(/ \(.*\)/, "")}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
          )}

          {/* Details pane */}
          {open && (
            <aside key={open.id} className="pane-in scroll-area w-[360px] shrink-0 overflow-y-auto border-l border-t border-white/[0.08] bg-[#2b2b2b] p-5">
              <div className="flex items-start gap-3">
                <span style={{ backgroundColor: open.color }} className="mt-1.5 h-10 w-1 shrink-0 rounded-full" />
                <div className="min-w-0 flex-1">
                  <h3 className="text-[18px] font-semibold leading-6">{open.title}</h3>
                  <p className="mt-0.5 text-[13px] text-ink-2">{open.when}</p>
                </div>
                <button
                  type="button"
                  aria-label="Close details"
                  onClick={() => setOpenId(null)}
                  className="flex size-8 shrink-0 items-center justify-center rounded-[4px] hover:bg-white/[0.06]"
                >
                  <svg viewBox="0 0 10 10" className="size-2.5 fill-none stroke-current" strokeWidth="1.1">
                    <path d="m1 1 8 8M9 1 1 9" />
                  </svg>
                </button>
              </div>

              <div className="mt-5 flex items-center gap-3">
                <Image src={open.logoUrl} alt="" width={64} height={64} className="size-8 rounded-[4px] bg-white object-contain p-0.5" />
                <span className="text-[14px]">{open.company}</span>
              </div>

              <ul className="mt-5 list-disc space-y-2.5 pl-4 text-[13px] leading-5 text-ink/90">
                {open.description.map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>

              {open.href && (
                <a
                  href={open.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-5 inline-flex h-8 items-center rounded-[4px] border border-white/[0.09] bg-white/[0.06] px-4 text-[13px] transition-colors hover:bg-white/[0.09]"
                >
                  Visit site
                </a>
              )}
            </aside>
          )}
        </div>
      </div>
    </AppWindow>
  );
}

function ArrowButton({ label, onClick, disabled, up = false }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      className="flex size-8 items-center justify-center rounded-[4px] text-ink hover:bg-white/[0.06] disabled:text-white/25 disabled:hover:bg-transparent"
    >
      <svg viewBox="0 0 12 12" className={cn("size-3 fill-none stroke-current", !up && "rotate-180")} strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M6 10.500V1.500M2 5.500l4-4 4 4" />
      </svg>
    </button>
  );
}

/** The pane's month-at-a-glance, fixed on the résumé's current month. */
function MiniMonth() {
  const year = NOW_YEAR;
  const month = NOW % 12;
  const first = new Date(year, month, 1).getDay();
  const days = new Date(year, month + 1, 0).getDate();
  const today = new Date();
  const isThisMonth = today.getFullYear() === year && today.getMonth() === month;

  return (
    <div className="mt-4 px-1" suppressHydrationWarning>
      <p className="text-[13px] font-semibold">
        {MONTH_NAMES[month]} {year}
      </p>
      <div className="mt-2 grid grid-cols-7 text-center text-[12px]">
        {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((day) => (
          <span key={day} className="flex h-7 items-center justify-center text-ink-2">{day}</span>
        ))}
        {Array.from({ length: first }, (_, i) => (
          <span key={`pad-${i}`} />
        ))}
        {Array.from({ length: days }, (_, i) => (
          <span
            key={i}
            suppressHydrationWarning
            className={cn(
              "mx-auto flex size-7 items-center justify-center rounded-full tabular-nums",
              isThisMonth && today.getDate() === i + 1 && "bg-tint font-semibold text-on-tint",
            )}
          >
            {i + 1}
          </span>
        ))}
      </div>
    </div>
  );
}

/**
 * One month as Windows Calendar draws it: weekday headers and a six-week
 * grid, each role an all-day bar across the days of the month it covers.
 */
function MonthView({ month, roles, openId, onSelect }) {
  const year = Math.floor(month / 12);
  const lead = new Date(year, month % 12, 1).getDay();
  const days = new Date(year, (month % 12) + 1, 0).getDate();
  const active = roles.filter((role) => month >= role.from && month <= role.to);
  const weeks = Math.ceil((lead + days) / 7);

  return (
    <div className="doc-in flex min-w-0 flex-1 flex-col border-t border-white/[0.08]">
      <div className="grid shrink-0 grid-cols-7">
        {WEEKDAYS.map((day) => (
          <span key={day} className="px-2 py-1.5 text-[12px] text-ink-2">{day}</span>
        ))}
      </div>
      <div className="grid min-h-0 flex-1" style={{ gridTemplateRows: `repeat(${weeks}, minmax(0, 1fr))` }}>
        {Array.from({ length: weeks }, (_, week) => {
          const first = Math.max(1, week * 7 - lead + 1);
          const last = Math.min(days, week * 7 - lead + 7);
          return (
            <div key={week} className="relative grid grid-cols-7 border-t border-white/[0.08]">
              {Array.from({ length: 7 }, (_, col) => {
                const date = week * 7 + col - lead + 1;
                const inMonth = date >= 1 && date <= days;
                return (
                  <span
                    key={col}
                    className={cn(
                      "border-r border-white/[0.08] px-2 pt-1.5 text-[12px] last:border-r-0",
                      inMonth ? "text-ink-2" : "bg-black/10",
                    )}
                  >
                    {inMonth && date}
                  </span>
                );
              })}
              {/* The roles, as bars over this week's days. */}
              <div className="pointer-events-none absolute inset-x-0 top-7 grid grid-cols-7 gap-y-1">
                {active.map((role) => (
                  <button
                    key={role.id}
                    type="button"
                    onClick={() => onSelect(role)}
                    aria-label={`${role.company}, ${role.when}`}
                    style={{
                      gridColumn: `${((lead + first - 1) % 7) + 1} / ${((lead + last - 1) % 7) + 2}`,
                      backgroundColor: `${role.color}${openId === role.id ? "66" : "38"}`,
                      borderColor: role.color,
                    }}
                    className="pointer-events-auto mx-1 flex h-6 items-center truncate rounded-[3px] border-l-[3px] px-2 text-left text-[12px] text-white transition-[background-color,filter] hover:brightness-125"
                  >
                    {role.company.replace(/ \(.*\)/, "")}
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
