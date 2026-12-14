"use client";

import { isOn, START_PINNED, TASKBAR_APPS } from "@/components/os/apps";
import { FluentIcon, Glyph, StartGlyph } from "@/components/os/system-icons";
import { useBattery } from "@/components/os/use-system-status";
import { DATA } from "@/data/resume";
import { cn } from "@/lib/utils";
import { AnimatePresence, motion } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

/**
 * The Windows 11 taskbar: centred Start, Search and pinned apps with the
 * running-app pill, the system tray and clock on the right. Desktop only —
 * phones get the Pixel home screen instead.
 */
export function Taskbar({ posts = [] }) {
  const pathname = usePathname();
  const [startOpen, setStartOpen] = useState(false);
  const [focusSearch, setFocusSearch] = useState(false);

  // Navigating anywhere closes Start, like launching an app does.
  useEffect(() => setStartOpen(false), [pathname]);

  // The Windows key on its own toggles Start (only on Windows, so a Mac's
  // ⌘ never does anything surprising).
  useEffect(() => {
    if (!/win/i.test(navigator.userAgent)) return;
    let alone = false;
    const down = (event) => {
      alone = event.key === "Meta";
    };
    const up = (event) => {
      if (event.key === "Meta" && alone) setStartOpen((open) => !open);
      alone = false;
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, []);

  const openStart = (withSearch) => {
    setFocusSearch(withSearch);
    setStartOpen((open) => !open || withSearch);
  };

  const activeKey = (() => {
    if (/^\/work\//.test(pathname)) return "projects";
    return TASKBAR_APPS.find((app) => isOn(pathname, app.href))?.key;
  })();

  return (
    <>
      <AnimatePresence>
        {startOpen && (
          <StartMenu
            posts={posts}
            autoFocus={focusSearch}
            onClose={() => setStartOpen(false)}
          />
        )}
      </AnimatePresence>

      <footer className="acrylic fixed inset-x-0 bottom-0 z-[55] hidden h-12 items-center !shadow-[inset_0_1px_0_rgba(255,255,255,.08)] lg:flex">
        <div className="flex-1" />

        <nav aria-label="Taskbar" className="flex h-full items-center gap-1">
          <TaskButton
            label="Start"
            onClick={() => openStart(false)}
            pressed={startOpen}
            data-start-toggle
          >
            <StartGlyph className="size-6" />
          </TaskButton>

          <button
            type="button"
            data-start-toggle
            onClick={() => openStart(true)}
            className="mx-1 flex h-8 w-[200px] items-center gap-2.5 rounded-full bg-white/[0.06] px-3 text-[13px] text-white/70 shadow-[inset_0_0_0_1px_rgba(255,255,255,.07)] transition-colors hover:bg-white/[0.1]"
          >
            <SearchGlyph className="size-4" />
            Search
          </button>

          {TASKBAR_APPS.map((app) => (
            <TaskButton
              key={app.key}
              href={app.href}
              label={app.title}
              active={activeKey === app.key}
            >
              <FluentIcon name={app.icon} className="size-7" />
            </TaskButton>
          ))}
        </nav>

        <div className="flex flex-1 items-center justify-end gap-0.5 pr-2">
          <Tray />
          <Clock />
          {/* "Show desktop" sliver */}
          <Link
            href="/"
            aria-label="Show desktop"
            className="ml-1 h-9 w-1.5 border-l border-white/15 transition-colors hover:bg-white/10"
          />
        </div>
      </footer>
    </>
  );
}

function TaskButton({ href, label, active, pressed, onClick, children, ...rest }) {
  const body = (
    <>
      <span className="transition-transform duration-150 group-active:scale-[0.85]">
        {children}
      </span>
      {href && (
        <span
          aria-hidden
          className={cn(
            "absolute bottom-0.5 h-[3px] rounded-full transition-all duration-200",
            active ? "w-4 bg-tint" : "w-0 bg-white/50",
          )}
        />
      )}
      <span className="pointer-events-none absolute -top-10 whitespace-nowrap rounded-[4px] border border-white/10 bg-[#2c2c2c] px-2 py-1 text-[12px] text-white opacity-0 shadow-lg transition-opacity delay-500 duration-100 group-hover:opacity-100">
        {label}
      </span>
    </>
  );

  const className = cn(
    "group relative flex size-10 items-center justify-center rounded-[4px] transition-colors hover:bg-white/[0.08]",
    (active || pressed) && "bg-white/[0.06]",
  );

  return href ? (
    <Link
      href={href}
      aria-label={label}
      aria-current={active ? "page" : undefined}
      className={className}
    >
      {body}
    </Link>
  ) : (
    <button
      type="button"
      aria-label={label}
      aria-expanded={pressed}
      onClick={onClick}
      className={className}
      {...rest}
    >
      {body}
    </button>
  );
}

/* ---------------------------------------------------------------- */
/* Start                                                              */
/* ---------------------------------------------------------------- */

function StartMenu({ posts, autoFocus, onClose }) {
  const [query, setQuery] = useState("");
  const panelRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (autoFocus) inputRef.current?.focus();
  }, [autoFocus]);

  useEffect(() => {
    const onKey = (event) => event.key === "Escape" && onClose();
    const onDown = (event) => {
      if (panelRef.current?.contains(event.target)) return;
      if (event.target.closest?.("[data-start-toggle]")) return;
      onClose();
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onDown);
    };
  }, [onClose]);

  const q = query.trim().toLowerCase();
  const apps = START_PINNED.filter((app) => !q || app.title.toLowerCase().includes(q));
  const recommended = posts
    .filter((post) => !q || post.title.toLowerCase().includes(q))
    .slice(0, q ? 6 : 4);

  return (
    <motion.section
      ref={panelRef}
      role="dialog"
      aria-label="Start"
      initial={{ opacity: 0, y: 40 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 40, transition: { duration: 0.12 } }}
      transition={{ type: "spring", stiffness: 420, damping: 36 }}
      className="acrylic fixed bottom-[60px] left-1/2 z-[56] hidden w-[640px] overflow-hidden rounded-lg !bg-[#242424]/90 text-white !shadow-[inset_0_0_0_1px_rgba(255,255,255,.08),0_32px_64px_rgba(0,0,0,.5)] lg:block"
      style={{ x: "-50%" }}
    >
      <div className="px-8 pt-7">
        <label className="flex h-9 items-center gap-3 rounded-full border-b-2 border-transparent bg-[#1c1c1c] px-4 shadow-[inset_0_0_0_1px_rgba(255,255,255,.08)] focus-within:border-tint">
          <SearchGlyph className="size-4 text-white/70" />
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search for apps, settings, and documents"
            className="w-full bg-transparent text-[13px] outline-none placeholder:text-white/50"
          />
        </label>
      </div>

      <div className="px-8 pt-6">
        <h2 className="px-3 text-[14px] font-semibold">Pinned</h2>
        {apps.length ? (
          <ul className="mt-3 grid grid-cols-6">
            {apps.map((app) => (
              <li key={app.key}>
                <Link
                  href={app.href}
                  onClick={onClose}
                  {...(app.external && { target: "_blank", rel: "noopener noreferrer" })}
                  className="flex h-[84px] flex-col items-center justify-center gap-2 rounded-[4px] transition-colors hover:bg-white/[0.06] active:bg-white/[0.04]"
                >
                  <FluentIcon name={app.icon} className="size-8" />
                  <span className="max-w-full truncate px-1 text-[12px] text-white/90">
                    {app.title}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="px-3 py-6 text-[13px] text-white/60">No apps match “{query}”.</p>
        )}
      </div>

      <div className="px-8 pb-6 pt-5">
        <h2 className="px-3 text-[14px] font-semibold">Recommended</h2>
        <ul className="mt-2 grid grid-cols-2 gap-x-2">
          {recommended.map((post) => (
            <li key={post.slug}>
              <Link
                href={`/blogs/${post.slug}`}
                onClick={onClose}
                className="flex items-center gap-3 rounded-[4px] px-3 py-2 transition-colors hover:bg-white/[0.06]"
              >
                <FluentIcon name="blogs" className="size-8 shrink-0" />
                <span className="min-w-0 leading-tight">
                  <span className="block truncate text-[12px]">{post.title}</span>
                  <span className="mt-0.5 block text-[12px] text-white/60">
                    {new Date(post.publishedAt).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>

      <div className="flex h-16 items-center justify-between border-t border-white/[0.08] bg-black/20 px-12">
        <Link
          href="/experience"
          onClick={onClose}
          className="-ml-3 flex items-center gap-3 rounded-[4px] px-3 py-1.5 transition-colors hover:bg-white/[0.06]"
        >
          <Image
            src={DATA.avatarUrl}
            alt=""
            width={64}
            height={64}
            className="size-8 rounded-full object-cover"
          />
          <span className="text-[12px]">{DATA.name}</span>
        </Link>
        <a
          href={`mailto:${DATA.contact.email}`}
          aria-label="Email me"
          className="flex size-10 items-center justify-center rounded-[4px] text-white/85 transition-colors hover:bg-white/[0.06]"
        >
          <Glyph name="mail" className="size-[18px]" />
        </a>
      </div>
    </motion.section>
  );
}

/* ---------------------------------------------------------------- */
/* Tray and clock                                                    */
/* ---------------------------------------------------------------- */

function Tray() {
  const battery = useBattery();

  return (
    <span
      aria-hidden
      className="flex h-10 items-center gap-2.5 rounded-[4px] px-2.5 text-white transition-colors hover:bg-white/[0.08]"
    >
      <svg viewBox="0 0 20 16" className="h-4 w-[18px] fill-current">
        <path d="M10 15.2 7.6 12.6a3.4 3.4 0 0 1 4.8 0z" />
        <path opacity=".95" d="M10 8.4a6.4 6.4 0 0 1 4.5 1.8l-1.1 1.2A4.8 4.8 0 0 0 10 10a4.8 4.8 0 0 0-3.4 1.4L5.5 10.2A6.4 6.4 0 0 1 10 8.4z" />
        <path opacity=".95" d="M10 4.6c2.8 0 5.3 1.1 7.2 2.9l-1.1 1.2A8.7 8.7 0 0 0 10 6.2a8.7 8.7 0 0 0-6.1 2.5L2.8 7.5A10.3 10.3 0 0 1 10 4.6z" />
        <path opacity=".95" d="M10 .8c3.9 0 7.4 1.5 10 4l-1.1 1.2A12.6 12.6 0 0 0 10 2.4 12.6 12.6 0 0 0 1.1 6L0 4.8A14.2 14.2 0 0 1 10 .8z" />
      </svg>
      <svg viewBox="0 0 20 16" className="h-4 w-[18px] fill-none stroke-current" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round">
        <path d="M2.5 6h3l4-3.2v10.4l-4-3.2h-3z" />
        <path d="M12.5 5.5a3.6 3.6 0 0 1 0 5M14.8 3.4a6.6 6.6 0 0 1 0 9.2" />
      </svg>
      {battery && (
        <svg viewBox="0 0 24 14" className="h-[14px] w-6">
          <rect x=".75" y=".75" width="19.5" height="12.5" rx="3" fill="none" stroke="currentColor" strokeWidth="1.4" />
          <rect
            x="2.6"
            y="2.6"
            width={Math.max(1.5, Math.round(battery.level * 15.8 * 10) / 10)}
            height="8.8"
            rx="1.4"
            fill={battery.charging ? "#6ccb5f" : "currentColor"}
          />
          <path d="M21.8 5v4a1.6 1.6 0 0 0 0-4z" fill="currentColor" />
        </svg>
      )}
    </span>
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
    <span
      className="flex h-10 flex-col items-end justify-center rounded-[4px] px-2.5 text-right text-[12px] leading-[16px] text-white tabular-nums transition-colors hover:bg-white/[0.08]"
      suppressHydrationWarning
    >
      {now && (
        <>
          <span>
            {now.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}
          </span>
          <span>{now.toLocaleDateString("en-US")}</span>
        </>
      )}
    </span>
  );
}

function SearchGlyph({ className }) {
  return (
    <svg
      viewBox="0 0 16 16"
      aria-hidden
      className={cn("shrink-0 fill-none stroke-current", className)}
      strokeWidth="1.5"
      strokeLinecap="round"
    >
      <circle cx="6.8" cy="6.8" r="4.8" />
      <path d="m10.4 10.4 4 4" />
    </svg>
  );
}
