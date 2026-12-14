"use client";

import { DATA } from "@/data/resume";
import { cn } from "@/lib/utils";
import Image from "next/image";

/** The store window's navigation pane: search, two sections, the account. */

const NAV_ITEMS = [
  { key: "discover", label: "Home", Icon: DiscoverGlyph },
  { key: "arcade", label: "Arcade", Icon: ArcadeGlyph },
];

export function StoreSidebar({ query, setQuery, view, setView }) {
  return (
    <aside className="flex w-[260px] shrink-0 flex-col px-2 pb-3 pt-1">
      <label className="mx-1 flex h-8 items-center gap-2 rounded-[4px] border-b border-white/40 bg-white/[0.06] px-3 shadow-[inset_0_0_0_1px_rgba(255,255,255,.06)] focus-within:border-b-2 focus-within:border-tint focus-within:bg-[#1c1c1c]">
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search projects"
          className="w-full bg-transparent text-[13px] text-ink outline-none placeholder:text-ink-2"
        />
        <svg
          viewBox="0 0 16 16"
          className="size-3.5 shrink-0 fill-none stroke-ink-2"
          strokeWidth="1.5"
          strokeLinecap="round"
        >
          <circle cx="7" cy="7" r="4.5" />
          <path d="m10.5 10.5 3 3" />
        </svg>
      </label>

      <nav className="mt-3 space-y-0.5">
        {NAV_ITEMS.map(({ key, label, Icon }) => (
          <button
            key={key}
            type="button"
            onClick={() => setView(key)}
            aria-current={key === view ? "page" : undefined}
            className={cn(
              "relative flex h-9 w-full items-center gap-3 rounded-[4px] px-3 text-[14px] transition-colors",
              key === view ? "bg-white/[0.06]" : "hover:bg-white/[0.04]",
            )}
          >
            {key === view && (
              <span aria-hidden className="absolute left-0 h-4 w-[3px] rounded-full bg-tint" />
            )}
            <Icon />
            {label}
          </button>
        ))}
      </nav>

      <div className="mt-auto flex items-center gap-3 rounded-[4px] px-3 py-2">
        <Image
          src={DATA.avatarUrl}
          alt=""
          width={56}
          height={56}
          className="size-8 rounded-full object-cover"
        />
        <span className="min-w-0 leading-tight">
          <span className="block truncate text-[13px]">{DATA.name}</span>
          <span className="block text-[12px] text-ink-2">{DATA.role}</span>
        </span>
      </div>
    </aside>
  );
}

const glyphClass = "size-4 shrink-0 fill-none stroke-current";

function DiscoverGlyph() {
  return (
    <svg
      viewBox="0 0 16 16"
      className={glyphClass}
      strokeWidth="1.4"
      strokeLinejoin="round"
    >
      <path d="M8 1.8 9.9 5.6l4.2.6-3 3 .7 4.2L8 11.4l-3.8 2 .7-4.2-3-3 4.2-.6z" />
    </svg>
  );
}

function ArcadeGlyph() {
  return (
    <svg
      viewBox="0 0 16 16"
      className={glyphClass}
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="8" cy="4" r="2.2" />
      <path d="M8 6.2v4M3.5 10.2h9a1.5 1.5 0 0 1 1.5 1.5v.8a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 2 12.5v-.8a1.5 1.5 0 0 1 1.5-1.5z" />
    </svg>
  );
}
