"use client";

import { DATA } from "@/data/resume";
import { cn } from "@/lib/utils";
import Image from "next/image";
import { useRef, useState } from "react";

/* Apple Calendar's dark-mode event palette, one per role. */
const EVENT_COLORS = ["#30d158", "#0a84ff", "#ff9f0a", "#bf5af2"];

/* The visible span: Jan 2023 → Dec 2026, with "now" at Dec 2026. */
const DOMAIN_START = 2023 * 12;
const DOMAIN_MONTHS = 48;
const NOW = 2026 * 12 + 11;

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

function parseMonth(label) {
  const [month, year] = label.split(" ");
  return Number(year) * 12 + MONTHS.indexOf(month.slice(0, 3).toLowerCase());
}

const pct = (value) => `${((value - DOMAIN_START) / DOMAIN_MONTHS) * 100}%`;
const span = (from, to) => `${((to - from + 1) / DOMAIN_MONTHS) * 100}%`;

/**
 * The Experience app, in Apple Calendar's idiom: a year-grid timeline where
 * each role is an event bar, the red line is now, and selecting an event
 * unfolds it in the list below — month view and list view, career edition.
 */
export function WorkList() {
  const [openIndex, setOpenIndex] = useState(null);
  const rowRefs = useRef([]);

  const select = (index) => {
    const next = openIndex === index ? null : index;
    setOpenIndex(next);
    if (next !== null) {
      setTimeout(() => {
        rowRefs.current[index]?.scrollIntoView({ behavior: "smooth", block: "center" });
      }, 150);
    }
  };

  return (
    <>
      <Timeline openIndex={openIndex} onSelect={select} />
      <EventList openIndex={openIndex} onSelect={select} rowRefs={rowRefs} />
    </>
  );
}

/* ---------------------------------------------------------------- */
/* The calendar                                                      */
/* ---------------------------------------------------------------- */

function Timeline({ openIndex, onSelect }) {
  const years = [2023, 2024, 2025, 2026];

  return (
    <section
      aria-label="Career timeline"
      className="overflow-hidden rounded-2xl bg-[#1c1c1e] p-4 shadow-[inset_0_0_0_.5px_rgba(255,255,255,.08)]"
    >
      <div className="flex items-baseline justify-between">
        <p className="text-headline">2023 – 2026</p>
        <p className="flex items-center gap-1.5 text-cap1 font-semibold text-[#ff453a]">
          <span className="size-1.5 rounded-full bg-[#ff453a]" />
          Dec 2026
        </p>
      </div>

      {/* year axis */}
      <div className="relative mt-3 h-5">
        {years.map((year) => (
          <span
            key={year}
            style={{ left: pct(year * 12 + 6) }}
            className="absolute -translate-x-1/2 text-cap2 font-medium tabular-nums text-ink-2"
          >
            {year}
          </span>
        ))}
      </div>

      {/* the grid */}
      <div className="relative">
        {years.slice(1).map((year) => (
          <span
            key={year}
            aria-hidden
            style={{ left: pct(year * 12) }}
            className="absolute inset-y-0 w-px bg-white/[0.07]"
          />
        ))}

        {/* now */}
        <span
          aria-hidden
          style={{ left: pct(NOW + 0.5) }}
          className="absolute inset-y-0 z-10 w-px bg-[#ff453a]"
        >
          <span className="absolute -left-[3px] -top-[3px] size-[7px] rounded-full bg-[#ff453a]" />
        </span>

        <div className="space-y-2 py-2">
          {DATA.work.map((work, index) => {
            const start = parseMonth(work.start);
            const end = parseMonth(work.end ?? DATA.lastUpdated);
            const color = EVENT_COLORS[index % EVENT_COLORS.length];
            const active = openIndex === index;

            return (
              <div key={work.company} className="relative h-8">
                <button
                  type="button"
                  onClick={() => onSelect(index)}
                  aria-label={`${work.company}, ${work.start} to ${work.end ?? "present"}`}
                  style={{
                    left: pct(start),
                    width: span(start, end),
                    backgroundColor: `${color}3d`,
                    borderColor: color,
                    animationDelay: `${120 + index * 80}ms`,
                  }}
                  className={cn(
                    "rise absolute inset-y-0 min-w-[14px] rounded-md border-l-[3px] transition-[filter,transform] duration-150 hover:brightness-125 active:scale-[0.98]",
                    active && "brightness-125 ring-1 ring-white/40"
                  )}
                />
                {/* label rides the bar but may run past short ones */}
                <span
                  style={{ left: `calc(${pct(start)} + 8px)`, right: "4px" }}
                  className="pointer-events-none absolute top-1/2 flex -translate-y-1/2 items-center gap-1.5"
                >
                  <Image
                    src={work.logoUrl}
                    alt=""
                    width={28}
                    height={28}
                    className="size-4 shrink-0 rounded-[4px] bg-white object-contain p-px"
                  />
                  <span className="truncate text-cap1 font-medium text-white [text-shadow:0_1px_2px_rgba(0,0,0,.6)]">
                    {work.company}
                  </span>
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- */
/* The list                                                          */
/* ---------------------------------------------------------------- */

function EventList({ openIndex, onSelect, rowRefs }) {
  return (
    <ul className="mt-4 overflow-hidden rounded-2xl bg-[#1c1c1e] shadow-[inset_0_0_0_.5px_rgba(255,255,255,.08)]">
      {DATA.work.map((work, index) => {
        const open = openIndex === index;
        const color = EVENT_COLORS[index % EVENT_COLORS.length];

        return (
          <li
            key={work.company}
            ref={(node) => (rowRefs.current[index] = node)}
            className={cn(index > 0 && "border-t border-white/[0.06]")}
          >
            <button
              type="button"
              onClick={() => onSelect(index)}
              aria-expanded={open}
              className="flex w-full items-start gap-3 p-4 text-left transition-colors active:bg-white/[0.04]"
            >
              <span
                aria-hidden
                style={{ backgroundColor: color }}
                className="w-1 self-stretch rounded-full"
              />
              <Image
                src={work.logoUrl}
                alt=""
                width={80}
                height={80}
                className="size-10 shrink-0 rounded-[10px] bg-white object-contain p-1"
              />
              <span className="min-w-0 flex-1">
                <span className="block text-headline leading-snug">{work.company}</span>
                <span className="mt-0.5 block text-foot text-ink-2">{work.title}</span>
                <span className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-cap1">
                  <span className="tabular-nums text-ink-2">
                    {work.start} – {work.end ?? "Present"}
                  </span>
                  <span className="flex items-center gap-1 font-medium text-tint">
                    {open ? "Hide details" : "View details"}
                    <svg
                      viewBox="0 0 10 16"
                      className={cn(
                        "h-3 w-2 fill-none stroke-current transition-transform duration-200",
                        open && "rotate-90"
                      )}
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="m2 2 6 6-6 6" />
                    </svg>
                  </span>
                </span>
              </span>
            </button>

            <div
              className={cn(
                "grid transition-[grid-template-rows] duration-300 [transition-timing-function:cubic-bezier(0.3,0.9,0.3,1)]",
                open ? "[grid-template-rows:1fr]" : "[grid-template-rows:0fr]"
              )}
            >
              <div className="overflow-hidden">
                <div className="px-4 pb-4">
                  <ul className="list-disc space-y-2 pl-4 text-subhead leading-[21px] text-ink-2">
                    {work.description.map((point) => (
                      <li key={point}>{point}</li>
                    ))}
                  </ul>
                  {work.href && (
                    <a
                      href={work.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-3.5 inline-flex items-center gap-1.5 rounded-full bg-tint px-4 py-2 text-foot font-semibold text-white transition-transform hover:scale-[1.03] active:scale-95"
                    >
                      Visit site
                      <svg viewBox="0 0 14 14" className="size-3 fill-none stroke-current" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M4 10 10 4M5.5 4H10v4.5" />
                      </svg>
                    </a>
                  )}
                </div>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
