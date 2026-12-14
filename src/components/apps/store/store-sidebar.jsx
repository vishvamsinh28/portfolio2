"use client";

import { DATA } from "@/data/resume";
import { cn } from "@/lib/utils";
import Image from "next/image";

/** The Mac store's floating sidebar: traffic lights, search, two sections. */

const NAV_ITEMS = [
  { key: "discover", label: "Discover", Icon: DiscoverGlyph },
  { key: "arcade", label: "Arcade", Icon: ArcadeGlyph },
];

export function StoreSidebar({ query, setQuery, onClose, view, setView }) {
  return (
    <aside className="m-2.5 mr-0 flex w-[248px] shrink-0 flex-col rounded-2xl bg-[#212124] p-3 shadow-[inset_0_0_0_.5px_rgba(255,255,255,.09)]">
      <div className="flex h-10 shrink-0 items-center gap-2 px-1">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close App Store"
          className="size-3 rounded-full bg-[#ff5f57] transition-transform hover:scale-110"
        />
        <button
          type="button"
          onClick={onClose}
          aria-label="Minimize App Store"
          className="size-3 rounded-full bg-[#febc2e] transition-transform hover:scale-110"
        />
        <span className="size-3 rounded-full bg-[#28c840]" />
      </div>

      <label className="flex items-center gap-2 rounded-lg bg-white/[0.07] px-3 py-2">
        <svg
          viewBox="0 0 16 16"
          className="size-3.5 shrink-0 fill-none stroke-ink-2"
          strokeWidth="1.8"
          strokeLinecap="round"
        >
          <circle cx="7" cy="7" r="4.5" />
          <path d="m10.5 10.5 3 3" />
        </svg>
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search"
          className="w-full bg-transparent text-subhead text-ink outline-none placeholder:text-ink-2"
        />
      </label>

      <nav className="mt-4 space-y-0.5">
        {NAV_ITEMS.map(({ key, label, Icon }) => (
          <button
            key={key}
            type="button"
            onClick={() => setView(key)}
            className={cn(
              "flex w-full items-center gap-2.5 rounded-lg px-3 py-[7px] text-subhead font-medium transition-colors",
              key === view
                ? "bg-white/[0.09] text-tint"
                : "text-ink/85 hover:bg-white/[0.05]",
            )}
          >
            <Icon />
            {label}
          </button>
        ))}
      </nav>

      <div className="mt-auto flex items-center gap-2.5 px-2 pb-1 pt-6">
        <Image
          src={DATA.avatarUrl}
          alt=""
          width={56}
          height={56}
          className="size-8 rounded-full object-cover"
        />
        <span className="min-w-0 leading-tight">
          <span className="block truncate text-foot font-semibold">
            {DATA.name}
          </span>
          <span className="block text-cap2 text-ink-2">₹ 250</span>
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
