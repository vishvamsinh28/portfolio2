"use client";

import { WorkList } from "@/components/apps/work-list";
import { AppWindow } from "@/components/os/window";
import { DATA } from "@/data/resume";
import { cn } from "@/lib/utils";

const VIEWS = ["Day", "Week", "Month", "Year"];

/**
 * Experience as a Windows 11 calendar window: a command bar with the
 * view pivot, the year timeline and the role list on the content layer.
 */
export function ExperienceApp() {
  return (
    <AppWindow title="Experience" icon="experience" className="flex-col">
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Command bar */}
        <div className="flex h-12 shrink-0 items-center gap-1 px-4" aria-hidden>
          <span className="flex h-8 items-center gap-2 rounded-[4px] bg-tint px-3 text-[13px] font-semibold text-on-tint">
            <PlusGlyph />
            New event
          </span>
          <span className="mx-2 h-5 w-px bg-white/10" />
          <span className="flex size-8 items-center justify-center rounded-[4px] text-ink-2 hover:bg-white/[0.06]">
            <ChevronGlyph dir="left" />
          </span>
          <span className="flex size-8 items-center justify-center rounded-[4px] text-ink-2 hover:bg-white/[0.06]">
            <ChevronGlyph dir="right" />
          </span>
          <span className="ml-2 text-[20px] font-semibold">December 2026</span>

          <span className="ml-auto flex h-8 items-center gap-1">
            {VIEWS.map((view) => (
              <span
                key={view}
                className={cn(
                  "relative flex h-full items-center rounded-[4px] px-3 text-[13px]",
                  view === "Year" ? "font-semibold text-ink" : "text-ink-2",
                )}
              >
                {view}
                {view === "Year" && (
                  <span className="absolute inset-x-3 bottom-0 h-[3px] rounded-full bg-tint" />
                )}
              </span>
            ))}
          </span>
        </div>

        {/* Content layer */}
        <div className="scroll-area min-h-0 flex-1 overflow-y-auto rounded-t-lg border-t border-white/[0.06] bg-[#272727]">
          <div className="mx-auto w-full max-w-3xl px-6 pb-16 pt-6">
            <WorkList />

            <section className="mt-9">
              <h2 className="text-[14px] font-semibold">Stack</h2>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {DATA.skills.map((skill) => (
                  <span
                    key={skill}
                    className="rounded-[4px] border border-white/[0.08] bg-white/[0.05] px-3 py-1 text-[13px] text-ink/90"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </section>
          </div>
        </div>
      </div>
    </AppWindow>
  );
}

/* --- command bar glyphs ------------------------------------------ */

function PlusGlyph() {
  return (
    <svg viewBox="0 0 16 16" className="size-3.5 fill-none stroke-current" strokeWidth="1.6" strokeLinecap="round">
      <path d="M8 2.5v11M2.5 8h11" />
    </svg>
  );
}

function ChevronGlyph({ dir }) {
  return (
    <svg
      viewBox="0 0 10 16"
      className="h-3 w-2 fill-none stroke-current"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {dir === "left" ? <path d="M8 2 2 8l6 6" /> : <path d="m2 2 6 6-6 6" />}
    </svg>
  );
}
