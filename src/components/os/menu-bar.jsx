"use client";

import { APPS } from "@/components/os/apps";
import { DATA } from "@/data/resume";
import { useBattery } from "@/components/os/use-system-status";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

/** The macOS menu bar: Apple mark, bold app name, menus, status items. */
export function MenuBar() {
  const pathname = usePathname();
  const active = APPS.find((app) =>
    app.href === "/" ? pathname === "/" : pathname.startsWith(app.href),
  );
  const appName = !active || active.href === "/" ? DATA.nickname : active.title;

  return (
    <header className="fixed inset-x-0 top-0 z-40 hidden h-9 items-center justify-between bg-gradient-to-b from-black/30 to-black/0 px-3 text-[13px] font-medium text-white lg:flex [text-shadow:0_1px_2px_rgba(0,0,0,.35)]">
      <div className="flex items-center">
        <Link href="/" aria-label="Home" className="menu-item">
          <AppleMark />
        </Link>
        <Link href="/" className="menu-item font-bold">
          {appName}
        </Link>
      </div>

      <div className="flex items-center">
        <a
          href={`mailto:${DATA.contact.email}`}
          aria-label="Email"
          className="menu-item rounded-lg transition-colors hover:bg-white/[0.16]"
        >
          <MailGlyph />
        </a>
        <a
          href={DATA.contact.social.GitHub.url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="GitHub"
          className="menu-item rounded-lg transition-colors hover:bg-white/[0.16]"
        >
          <GithubGlyph />
        </a>
        <a
          href={DATA.contact.social.LinkedIn.url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="LinkedIn"
          className="menu-item rounded-lg transition-colors hover:bg-white/[0.16]"
        >
          <LinkedInGlyph />
        </a>
        <a
          href={DATA.contact.social.X.url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="X"
          className="menu-item rounded-lg transition-colors hover:bg-white/[0.16]"
        >
          <XGlyph />
        </a>
        <a
          href={DATA.contact.social.Instagram.url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Instagram"
          className="menu-item rounded-lg transition-colors hover:bg-white/[0.16]"
        >
          <InstagramGlyph />
        </a>
        <span className="menu-item" aria-hidden>
          <WifiGlyph />
        </span>
        <MenuBattery />
        <Clock />
      </div>
    </header>
  );
}

function Clock() {
  const [now, setNow] = useState(null);

  useEffect(() => {
    const tick = () => setNow(new Date());
    tick();
    const id = setInterval(tick, 10_000);
    return () => clearInterval(id);
  }, []);

  return (
    <span className="menu-item tabular-nums" suppressHydrationWarning>
      {now &&
        `${now.toLocaleDateString("en-US", {
          weekday: "short",
          month: "short",
          day: "numeric",
        })}  ${now.toLocaleTimeString("en-US", {
          hour: "numeric",
          minute: "2-digit",
        })}`}
    </span>
  );
}

function AppleMark() {
  return (
    <svg viewBox="0 0 814 1000" className="h-[15px] w-auto fill-current">
      <path d="M788 341c-6 4-107 61-107 187 0 146 128 197 132 199-1 3-21 71-68 141-42 61-86 123-153 123s-84-39-161-39c-75 0-102 40-163 40s-104-57-153-127C58 785 12 651 12 524c0-204 133-312 263-312 66 0 121 43 163 43 40 0 102-46 178-46 29 0 133 3 172 132zM554 127c31-36 52-87 52-137 0-7-1-14-2-20-50 2-109 33-145 74-28 32-54 83-54 134 0 8 1 15 2 19 3 1 8 1 13 1 45 0 101-30 134-71z" />
    </svg>
  );
}

function MailGlyph() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-[17px] fill-none stroke-current"
      strokeWidth="1.8"
    >
      <rect x="2.5" y="5" width="19" height="14" rx="2.5" />
      <path d="m4 7.5 8 6 8-6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function GithubGlyph() {
  return (
    <svg viewBox="0 0 16 16" className="size-4 fill-current">
      <path d="M8 0a8 8 0 0 0-2.5 15.6c.4 0 .5-.2.5-.4v-1.4c-2.2.5-2.7-1-2.7-1-.4-.9-.9-1.2-.9-1.2-.7-.5.1-.5.1-.5.8.1 1.2.9 1.2.9.7 1.2 1.9.9 2.4.7 0-.5.3-.9.5-1.1-1.8-.2-3.6-.9-3.6-4a3 3 0 0 1 .8-2.1c0-.2-.3-1 .1-2.1 0 0 .7-.2 2.2.8a7.5 7.5 0 0 1 4 0c1.5-1 2.2-.8 2.2-.8.4 1.1.1 1.9.1 2.1a3 3 0 0 1 .8 2.1c0 3.1-1.9 3.8-3.7 4 .3.3.6.8.6 1.5v2.2c0 .2.1.5.5.4A8 8 0 0 0 8 0z" />
    </svg>
  );
}

function LinkedInGlyph() {
  return (
    <svg viewBox="0 0 24 24" className="size-4 fill-current">
      <path d="M20.4 20.5h-3.6v-5.6c0-1.3 0-3-1.9-3s-2.1 1.4-2.1 2.9v5.7H9.3V9h3.4v1.6c.5-.9 1.6-1.9 3.4-1.9 3.6 0 4.3 2.4 4.3 5.5zM5.3 7.4a2.1 2.1 0 1 1 0-4.1 2.1 2.1 0 0 1 0 4.1zM7.1 20.5H3.5V9h3.6z" />
    </svg>
  );
}

function XGlyph() {
  return (
    <svg viewBox="0 0 24 24" className="size-[15px] fill-current">
      <path d="M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z" />
    </svg>
  );
}

function InstagramGlyph() {
  return (
    <svg viewBox="0 0 24 24" className="size-4 fill-current">
      <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
    </svg>
  );
}

function WifiGlyph() {
  return (
    <svg viewBox="0 0 18 13" className="h-[13px] w-[17px] fill-current">
      <path d="M9 12.4 6.6 9.7a3.6 3.6 0 0 1 4.8 0z" />
      <path
        d="M9 6.8c1.6 0 3.1.6 4.2 1.7l1.6-1.8A8.3 8.3 0 0 0 9 4.4a8.3 8.3 0 0 0-5.8 2.3l1.6 1.8A6.1 6.1 0 0 1 9 6.8z"
        fillOpacity="0.9"
      />
      <path
        d="M9 2.4c2.7 0 5.1 1 6.9 2.7L17.5 3A10.7 10.7 0 0 0 9 0 10.7 10.7 0 0 0 .5 3.1L2.1 5A9.8 9.8 0 0 1 9 2.4z"
        fillOpacity="0.8"
      />
    </svg>
  );
}

function MenuBattery() {
  const battery = useBattery();
  // No Battery API (Safari) → no battery, rather than a fake full one.
  if (!battery) return null;
  const level = battery.level;

  return (
    <span className="menu-item gap-1.5" aria-hidden>
      <svg viewBox="0 0 27 13" className="h-[13px] w-[26px]">
        <rect
          x="0.5"
          y="0.5"
          width="22"
          height="12"
          rx="3.6"
          fill="none"
          stroke="currentColor"
          strokeOpacity="0.5"
        />
        <rect
          x="2"
          y="2"
          width={Math.max(2, Math.round(level * 19))}
          height="9"
          rx="2.2"
          fill={battery?.charging ? "#30d158" : "currentColor"}
        />
        <path
          d="M24.5 4.5v4a2.2 2.2 0 0 0 0-4z"
          fill="currentColor"
          fillOpacity="0.5"
        />
      </svg>
    </span>
  );
}
