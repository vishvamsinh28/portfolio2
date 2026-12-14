"use client";

import { START_PINNED } from "@/components/os/apps";
import { FluentIcon } from "@/components/os/system-icons";
import { cn } from "@/lib/utils";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

const ICONS = START_PINNED.filter((app) =>
  ["projects", "arcade", "blogs", "experience", "mail"].includes(app.key),
);

const WALL_HUES = [0, 55, -70, 150];

/* Survives leaving the desktop and coming back within a visit. */
let savedHue = 0;

/**
 * The column of shortcuts down the left of the Windows desktop. Like the
 * real thing: one click selects, a double-click (or Enter) opens, and a
 * right-click on empty desktop brings up the context menu.
 */
export function DesktopIcons() {
  const router = useRouter();
  const [selected, setSelected] = useState(null);
  const [menu, setMenu] = useState(null); // null | { x, y }
  const [shown, setShown] = useState(true);
  const [hue, setHue] = useState(savedHue);

  // Clicking empty desktop clears the selection and any open menu.
  useEffect(() => {
    const clear = (event) => {
      if (!event.target.closest?.("[data-desktop-icon]")) setSelected(null);
      if (!event.target.closest?.("[data-desktop-menu]")) setMenu(null);
    };
    const onKey = (event) => event.key === "Escape" && setMenu(null);
    const onMenu = (event) => {
      if (!window.matchMedia("(min-width: 1024px)").matches) return;
      if (event.target.closest("a,button,input,textarea,footer,[role=dialog],[data-no-menu]")) return;
      event.preventDefault();
      setMenu({
        x: Math.min(event.clientX, window.innerWidth - 260),
        y: Math.min(event.clientY, window.innerHeight - 220),
      });
    };
    window.addEventListener("pointerdown", clear);
    window.addEventListener("keydown", onKey);
    window.addEventListener("contextmenu", onMenu);
    return () => {
      window.removeEventListener("pointerdown", clear);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("contextmenu", onMenu);
    };
  }, []);

  // Desktop state lives on <body> so the loose files follow along too.
  useEffect(() => {
    document.body.toggleAttribute("data-hide-icons", !shown);
    return () => document.body.removeAttribute("data-hide-icons");
  }, [shown]);

  useEffect(() => {
    savedHue = hue;
    document.documentElement.style.setProperty("--wall-hue", `${WALL_HUES[hue]}deg`);
  }, [hue]);

  const open = (app) => {
    if (app.external) window.open(app.href, "_blank", "noopener,noreferrer");
    else router.push(app.href);
  };

  const refresh = () => {
    document.body.setAttribute("data-refreshing", "");
    setTimeout(() => document.body.removeAttribute("data-refreshing"), 140);
  };

  const items = [
    { label: "Show desktop icons", checked: shown, onSelect: () => setShown(!shown) },
    { label: "Refresh", onSelect: refresh, icon: "M13.500 8a5.500 5.500 0 1 1-1.600-3.900M13.500 2v3h-3" },
    { divider: true },
    {
      label: "Next desktop background",
      onSelect: () => setHue((hue + 1) % WALL_HUES.length),
      icon: "M2.500 3.500h11v9h-11zM2.500 10.500l3-3 2.500 2.500 2-2 3.500 3.500",
    },
  ];

  return (
    <>
      <ul data-desktop-icons className="fixed left-1.5 top-2 z-10 hidden flex-col gap-1 lg:flex">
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
              <span className="relative">
                <FluentIcon name={app.icon} className="size-11 drop-shadow-[0_2px_4px_rgba(0,0,0,.35)]" />
                {/* The shortcut arrow every desktop shortcut wears. */}
                <span aria-hidden className="absolute bottom-0 left-0 flex size-[14px] items-center justify-center rounded-[3px] bg-white shadow-[0_0_0_1px_rgba(0,0,0,.25)]">
                  <svg viewBox="0 0 10 10" className="size-2.5 fill-none stroke-[#0067c0]" strokeWidth="1.500" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M2 8c0-3 1.500-4.500 5-4.500M5 1.500l2.500 2L5 5.500" />
                  </svg>
                </span>
              </span>
              <span className="text-[12px] leading-4 text-white [text-shadow:0_1px_2px_rgba(0,0,0,.8)]">
                {app.title}
              </span>
            </button>
          </li>
        ))}
      </ul>

      {menu && (
        <ul
          data-desktop-menu
          role="menu"
          style={{ left: menu.x, top: menu.y }}
          className="flyout-in acrylic fixed z-[57] hidden w-[250px] rounded-lg !bg-[#2c2c2c]/95 p-1 text-[13px] text-white !shadow-[inset_0_0_0_1px_rgba(255,255,255,.08),0_16px_32px_rgba(0,0,0,.45)] lg:block"
        >
          {items.map((item, index) =>
            item.divider ? (
              <li key={index} className="my-1 h-px bg-white/[0.08]" />
            ) : (
              <li key={item.label}>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    item.onSelect();
                    setMenu(null);
                  }}
                  className="flex h-8 w-full items-center gap-3 rounded-[4px] px-2.5 text-left hover:bg-white/[0.07] active:bg-white/[0.05]"
                >
                  <svg viewBox="0 0 16 16" aria-hidden className="size-4 shrink-0 fill-none stroke-current" strokeWidth="1.200" strokeLinecap="round" strokeLinejoin="round">
                    <path d={item.icon ?? (item.checked ? "m3 8.500 3 3 7-7.500" : "")} />
                  </svg>
                  {item.label}
                </button>
              </li>
            ),
          )}
        </ul>
      )}
    </>
  );
}
