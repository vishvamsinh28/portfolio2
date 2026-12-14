"use client";

import { cn } from "@/lib/utils";

/** The store window's navigation rail: icon over label, accent pill on the active one. */

const NAV_ITEMS = [
  { key: "discover", label: "Home", Icon: HomeGlyph },
  { key: "arcade", label: "Gaming", Icon: GamingGlyph },
];

export function StoreSidebar({ view, setView }) {
  return (
    <nav className="flex w-[72px] shrink-0 flex-col items-center gap-1 pb-2 pt-1">
      {NAV_ITEMS.map(({ key, label, Icon }) => {
        const active = key === view;
        return (
          <button
            key={key}
            type="button"
            onClick={() => setView(key)}
            aria-current={active ? "page" : undefined}
            className={cn(
              "relative flex h-[58px] w-16 flex-col items-center justify-center gap-1 rounded-[6px] text-[10px] transition-colors",
              active ? "bg-white/[0.06] text-tint" : "text-ink-2 hover:bg-white/[0.04]",
            )}
          >
            {active && <span aria-hidden className="absolute left-0 h-4 w-[3px] rounded-full bg-tint" />}
            <Icon active={active} />
            <span className={active ? "sr-only" : undefined}>{label}</span>
          </button>
        );
      })}
    </nav>
  );
}

function HomeGlyph({ active }) {
  return (
    <svg viewBox="0 0 20 20" className={cn("size-5 stroke-current", active ? "fill-current" : "fill-none")} strokeWidth="1.3" strokeLinejoin="round">
      <path d="M3 9.200 10 3l7 6.200V16a1 1 0 0 1-1 1h-3.500v-5h-5v5H4a1 1 0 0 1-1-1z" />
    </svg>
  );
}

function GamingGlyph({ active }) {
  return (
    <svg viewBox="0 0 20 20" className={cn("size-5 stroke-current", active ? "fill-current" : "fill-none")} strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6.500 5.500h7a4.500 4.500 0 0 1 4.400 5.400l-.5 2.600a2 2 0 0 1-3.500 1L12.500 13h-5l-1.400 1.500a2 2 0 0 1-3.500-1l-.5-2.600a4.500 4.500 0 0 1 4.400-5.400z" />
      <path d="M6 9.200h2.400M7.200 8v2.400" stroke={active ? "#272727" : "currentColor"} />
    </svg>
  );
}
