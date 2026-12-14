"use client";

import { START_PINNED } from "@/components/os/apps";
import { FluentIcon } from "@/components/os/system-icons";
import { cn } from "@/lib/utils";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

const ICONS = START_PINNED.filter((app) =>
  ["projects", "arcade", "blogs", "experience", "mail"].includes(app.key),
);

/**
 * The column of shortcuts down the left of the Windows desktop. Like the
 * real thing: one click selects, a double-click (or Enter) opens.
 */
export function DesktopIcons() {
  const router = useRouter();
  const [selected, setSelected] = useState(null);

  // Clicking empty desktop clears the selection.
  useEffect(() => {
    const clear = (event) => {
      if (!event.target.closest?.("[data-desktop-icon]")) setSelected(null);
    };
    window.addEventListener("pointerdown", clear);
    return () => window.removeEventListener("pointerdown", clear);
  }, []);

  const open = (app) => {
    if (app.external) window.open(app.href, "_blank", "noopener,noreferrer");
    else router.push(app.href);
  };

  return (
    <ul className="fixed left-1.5 top-2 z-10 hidden flex-col gap-1 lg:flex">
      {ICONS.map((app) => (
        <li key={app.key}>
          <button
            type="button"
            data-desktop-icon
            onClick={() => setSelected(app.key)}
            onDoubleClick={() => open(app)}
            onKeyDown={(event) => event.key === "Enter" && open(app)}
            aria-label={`Open ${app.title}`}
            className={cn(
              "flex w-[78px] flex-col items-center gap-1 rounded-[4px] border px-1 pb-1.5 pt-2 outline-none transition-colors",
              selected === app.key
                ? "border-white/25 bg-white/[0.16]"
                : "border-transparent hover:bg-white/[0.08] focus-visible:border-white/40",
            )}
          >
            <FluentIcon name={app.icon} className="size-11 drop-shadow-[0_2px_4px_rgba(0,0,0,.35)]" />
            <span className="text-[12px] leading-4 text-white [text-shadow:0_1px_2px_rgba(0,0,0,.8)]">
              {app.title}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
