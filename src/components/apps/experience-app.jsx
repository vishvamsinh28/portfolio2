"use client";

import { WorkList } from "@/components/apps/work-list";
import { useFullscreenApp } from "@/components/os/use-fullscreen-app";
import { DATA } from "@/data/resume";
import { cn } from "@/lib/utils";
import { useRouter } from "next/navigation";

const VIEWS = ["Day", "Week", "Month", "Year"];

/**
 * Experience as Apple Calendar, fullscreen on the Mac: traffic lights and a
 * view switcher in the toolbar, the year timeline and event list below. The
 * dock stays hidden while it's open, like the other apps.
 */
export function ExperienceApp() {
  const router = useRouter();

  useFullscreenApp();

  return (
    <div className="fixed inset-0 z-[60] hidden flex-col bg-[#161618] lg:flex">
      <header className="relative flex h-[60px] shrink-0 items-center gap-3 px-4">
        <span className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => router.push("/")}
            aria-label="Close Calendar"
            className="size-3 rounded-full bg-[#ff5f57] transition-transform hover:scale-110"
          />
          <button
            type="button"
            onClick={() => router.push("/")}
            aria-label="Minimize Calendar"
            className="size-3 rounded-full bg-[#febc2e] transition-transform hover:scale-110"
          />
          <span className="size-3 rounded-full bg-[#28c840]" />
        </span>

        <span
          aria-hidden
          className="ml-2 flex items-center rounded-xl bg-white/[0.05] shadow-[inset_0_0_0_.5px_rgba(255,255,255,.09)]"
        >
          <span className="flex h-9 items-center px-3 text-ink-2">
            <MiniCalGlyph />
          </span>
          <span className="h-5 w-px bg-white/[0.09]" />
          <span className="flex h-9 items-center px-3 text-ink-2">
            <TrayGlyph />
          </span>
        </span>
        <span
          aria-hidden
          className="flex size-9 items-center justify-center rounded-xl bg-white/[0.05] text-ink-2 shadow-[inset_0_0_0_.5px_rgba(255,255,255,.09)]"
        >
          <PlusGlyph />
        </span>

        <span
          aria-hidden
          className="pointer-events-none absolute inset-x-0 flex justify-center"
        >
          <span className="flex rounded-full bg-white/[0.05] p-1 shadow-[inset_0_0_0_.5px_rgba(255,255,255,.08)]">
            {VIEWS.map((view) => (
              <span
                key={view}
                className={cn(
                  "rounded-full px-5 py-1 text-subhead",
                  view === "Year"
                    ? "bg-white/[0.14] font-medium text-ink"
                    : "text-ink-2",
                )}
              >
                {view}
              </span>
            ))}
          </span>
        </span>

        <span
          aria-hidden
          className="ml-auto flex size-9 items-center justify-center rounded-full bg-white/[0.05] text-ink-2 shadow-[inset_0_0_0_.5px_rgba(255,255,255,.09)]"
        >
          <SearchGlyph />
        </span>
      </header>

      <div className="flex shrink-0 items-center justify-between px-6 pb-4 pt-1">
        <h1 className="text-[34px] leading-none tracking-[-0.02em]">
          <span className="font-bold">December</span>{" "}
          <span className="font-normal text-ink/90">2026</span>
        </h1>
        <span aria-hidden className="flex items-center gap-2">
          <span className="flex size-9 items-center justify-center rounded-full bg-white/[0.06] text-ink-2">
            <ChevronGlyph dir="left" />
          </span>
          <span className="rounded-full bg-white/[0.06] px-5 py-1.5 text-subhead text-ink">
            Today
          </span>
          <span className="flex size-9 items-center justify-center rounded-full bg-white/[0.06] text-ink-2">
            <ChevronGlyph dir="right" />
          </span>
        </span>
      </div>

      <div className="scroll-area min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto w-full max-w-3xl px-6 pb-16 pt-2">
          <WorkList />

          <section className="mt-9">
            <h2 className="font-mono text-cap2 uppercase tracking-[0.14em] text-ink-2">
              Stack
            </h2>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {DATA.skills.map((skill) => (
                <span
                  key={skill}
                  className="rounded-full border border-line bg-white/[0.06] px-3 py-1.5 text-foot font-medium text-ink/80"
                >
                  {skill}
                </span>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

/* --- toolbar glyphs ---------------------------------------------- */

const glyph = "size-[17px] shrink-0 fill-none stroke-current";

function MiniCalGlyph() {
  return (
    <svg viewBox="0 0 18 18" className={glyph} strokeWidth="1.4" strokeLinecap="round">
      <rect x="2.5" y="3.5" width="13" height="12" rx="2" />
      <path d="M2.5 7.5h13M6 2v3M12 2v3" />
    </svg>
  );
}

function TrayGlyph() {
  return (
    <svg viewBox="0 0 18 18" className={glyph} strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2.5 10.5V13c0 1.4.6 2 2 2h9c1.4 0 2-.6 2-2v-2.5" />
      <path d="M2.5 10.5h3.6c.4 1.2 1.4 2 2.9 2s2.5-.8 2.9-2h3.6" />
      <path d="m5.5 3.5-2.6 7M12.5 3.5l2.6 7M5.5 3.5h7" />
    </svg>
  );
}

function PlusGlyph() {
  return (
    <svg viewBox="0 0 18 18" className={glyph} strokeWidth="1.5" strokeLinecap="round">
      <path d="M9 3.5v11M3.5 9h11" />
    </svg>
  );
}

function SearchGlyph() {
  return (
    <svg viewBox="0 0 18 18" className={glyph} strokeWidth="1.6" strokeLinecap="round">
      <circle cx="8" cy="8" r="5" />
      <path d="m11.8 11.8 3.2 3.2" />
    </svg>
  );
}

function ChevronGlyph({ dir }) {
  return (
    <svg
      viewBox="0 0 10 16"
      className="h-3.5 w-2.5 fill-none stroke-current"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {dir === "left" ? <path d="M8 2 2 8l6 6" /> : <path d="m2 2 6 6-6 6" />}
    </svg>
  );
}
