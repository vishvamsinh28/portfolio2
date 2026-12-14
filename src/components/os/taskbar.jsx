"use client";

import { isOn, START_PINNED, TASKBAR_APPS } from "@/components/os/apps";
import { LockScreen } from "@/components/os/lock-screen";
import { FluentIcon, StartGlyph } from "@/components/os/system-icons";
import { CalendarFlyout, QuickSettings, useDismiss } from "@/components/os/tray-flyouts";
import { useBattery } from "@/components/os/use-system-status";
import { DATA } from "@/data/resume";
import { cn } from "@/lib/utils";
import { AnimatePresence, motion } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

/**
 * The Windows 11 taskbar: centred Start, Search and pinned apps with the
 * running-app pill; hidden icons, Quick Settings, clock and notifications
 * on the right. Desktop only — phones get the Pixel home screen instead.
 */
export function Taskbar({ posts = [] }) {
  const pathname = usePathname();
  const battery = useBattery();
  const [panel, setPanel] = useState(null); // null | start | quick | calendar
  const [focusSearch, setFocusSearch] = useState(false);
  const [locked, setLocked] = useState(false);
  const unlock = useCallback(() => setLocked(false), []);
  const [settings, setSettings] = useState({
    wifi: true,
    bluetooth: true,
    airplane: false,
    saver: false,
    night: false,
    access: false,
    brightness: 100,
    volume: 60,
  });

  const close = useCallback(() => setPanel(null), []);
  const toggle = (name) => setPanel((open) => (open === name ? null : name));

  // Navigating anywhere closes whatever is open, like launching an app.
  useEffect(() => setPanel(null), [pathname]);

  // The Windows key on its own toggles Start (only on Windows, so a Mac's
  // ⌘ never does anything surprising).
  useEffect(() => {
    if (!/win/i.test(navigator.userAgent)) return;
    let alone = false;
    const down = (event) => {
      alone = event.key === "Meta";
    };
    const up = (event) => {
      if (event.key === "Meta" && alone) {
        setFocusSearch(true);
        setPanel((open) => (open === "start" ? null : "start"));
      }
      alone = false;
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, []);

  const activeKey = (() => {
    if (/^\/work\//.test(pathname)) return "projects";
    return TASKBAR_APPS.find((app) => isOn(pathname, app.href))?.key;
  })();

  return (
    <>
      {/* Brightness and Night light really do tint the screen. */}
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 z-[200] hidden bg-black lg:block"
        style={{ opacity: ((100 - settings.brightness) / 100) * 0.6 }}
      />
      {settings.night && (
        <div
          aria-hidden
          className="pointer-events-none fixed inset-0 z-[200] hidden bg-[#ff8a1f] opacity-20 mix-blend-multiply lg:block"
        />
      )}

      <AnimatePresence>{locked && <LockScreen onUnlock={unlock} />}</AnimatePresence>

      <AnimatePresence>
        {panel === "start" && (
          <StartMenu
            key="start"
            posts={posts}
            autoFocus={focusSearch}
            onClose={close}
            onLock={() => {
              setPanel(null);
              setLocked(true);
            }}
          />
        )}
        {panel === "quick" && (
          <QuickSettings
            key="quick"
            settings={settings}
            setSettings={setSettings}
            battery={battery}
            onClose={close}
          />
        )}
        {panel === "calendar" && <CalendarFlyout key="calendar" onClose={close} />}
      </AnimatePresence>

      <footer className="acrylic fixed inset-x-0 bottom-0 z-[55] hidden h-12 items-center !shadow-[inset_0_1px_0_rgba(255,255,255,.08)] lg:flex">
        <div className="flex-1" />

        <nav aria-label="Taskbar" className="flex h-full items-center gap-1">
          <TaskButton
            label="Start"
            onClick={() => {
              setFocusSearch(false);
              toggle("start");
            }}
            pressed={panel === "start"}
            data-start-toggle
          >
            <StartGlyph className="size-6" />
          </TaskButton>

          <button
            type="button"
            data-start-toggle
            onClick={() => {
              setFocusSearch(true);
              setPanel("start");
            }}
            className="mx-1 flex h-8 w-[200px] items-center gap-2.5 rounded-full bg-white/[0.06] px-3 text-[13px] text-white/70 shadow-[inset_0_0_0_1px_rgba(255,255,255,.07)] transition-colors hover:bg-white/[0.1]"
          >
            <SearchGlyph className="size-4" />
            Search
          </button>

          {TASKBAR_APPS.map((app) => {
            const active = activeKey === app.key;
            return (
              <TaskButton
                key={app.key}
                // Clicking the app that's already open minimises it.
                href={active ? "/" : app.href}
                label={app.title}
                active={active}
              >
                <FluentIcon name={app.icon} className="size-7" />
              </TaskButton>
            );
          })}
        </nav>

        <div className="flex h-full flex-1 items-center justify-end gap-0.5 pr-0.5">
          <span
            aria-hidden
            className="flex h-10 w-7 items-center justify-center rounded-[4px] text-white transition-colors hover:bg-white/[0.08]"
          >
            <svg viewBox="0 0 12 8" className="h-2 w-3 fill-none stroke-current" strokeWidth="1.200" strokeLinecap="round" strokeLinejoin="round">
              <path d="m1.500 6.500 4.500-4.500 4.500 4.500" />
            </svg>
          </span>

          <button
            type="button"
            data-quick-toggle
            aria-label="Quick settings"
            aria-expanded={panel === "quick"}
            onClick={() => toggle("quick")}
            className={cn(
              "flex h-10 items-center gap-2.5 rounded-[4px] px-2.5 text-white transition-colors hover:bg-white/[0.08]",
              panel === "quick" && "bg-white/[0.06]",
            )}
          >
            <Tray battery={battery} settings={settings} />
          </button>

          <button
            type="button"
            data-calendar-toggle
            aria-label="Date and time"
            aria-expanded={panel === "calendar"}
            onClick={() => toggle("calendar")}
            className={cn(
              "flex h-10 items-center gap-2.5 rounded-[4px] pl-2.5 pr-2 text-white transition-colors hover:bg-white/[0.08]",
              panel === "calendar" && "bg-white/[0.06]",
            )}
          >
            <Clock />
            <svg viewBox="0 0 16 16" aria-hidden className="size-4 fill-none stroke-current" strokeWidth="1.100" strokeLinejoin="round">
              <path d="M8 2a4 4 0 0 0-4 4v2.600L2.800 11v.800h10.400V11L12 8.600V6a4 4 0 0 0-4-4zM6.500 13.300a1.600 1.600 0 0 0 3 0" />
            </svg>
          </button>

          {/* "Show desktop" sliver */}
          <Link
            href="/"
            aria-label="Show desktop"
            className="ml-1 h-full w-1.5 border-l border-white/15 transition-colors hover:bg-white/10"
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

function StartMenu({ posts, autoFocus, onClose, onLock }) {
  const [query, setQuery] = useState("");
  const [allApps, setAllApps] = useState(false);
  const [power, setPower] = useState(false);
  const panelRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (autoFocus) inputRef.current?.focus();
  }, [autoFocus]);

  useDismiss(panelRef, "data-start-toggle", onClose);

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

      {allApps && !q ? (
        <div key="all" className="doc-in px-8 pb-6 pt-6">
          <div className="flex items-center justify-between px-3">
            <h2 className="text-[14px] font-semibold">All</h2>
            <StartChip onClick={() => setAllApps(false)} back>
              Back
            </StartChip>
          </div>
          <ul className="scroll-area mt-3 h-[292px] overflow-y-auto">
            {[...START_PINNED]
              .sort((a, b) => a.title.localeCompare(b.title))
              .map((app, index, list) => (
                <li key={app.key}>
                  {app.title[0] !== list[index - 1]?.title[0] && (
                    <p className="flex h-9 items-center px-4 text-[14px] font-semibold">{app.title[0]}</p>
                  )}
                  <Link
                    href={app.href}
                    onClick={onClose}
                    {...(app.external && { target: "_blank", rel: "noopener noreferrer" })}
                    className="flex h-10 items-center gap-4 rounded-[4px] px-3 text-[13px] transition-colors hover:bg-white/[0.06]"
                  >
                    <FluentIcon name={app.icon} className="size-6" />
                    {app.title}
                  </Link>
                </li>
              ))}
          </ul>
        </div>
      ) : (
        <div key="pinned" className="doc-in">
          <div className="px-8 pt-6">
            <div className="flex items-center justify-between px-3">
              <h2 className="text-[14px] font-semibold">Pinned</h2>
              {!q && <StartChip onClick={() => setAllApps(true)}>All</StartChip>}
            </div>
            {apps.length ? (
              <ul className="mt-3 grid grid-cols-6">
                {apps.map((app) => (
                  <li key={app.key}>
                    <Link
                      href={app.href}
                      onClick={onClose}
                      {...(app.external && { target: "_blank", rel: "noopener noreferrer" })}
                      className="flex h-[84px] flex-col items-center justify-center gap-2 rounded-[4px] transition-[background-color,transform] hover:bg-white/[0.06] active:scale-95 active:bg-white/[0.04]"
                    >
                      <FluentIcon name={app.icon} className="size-8" />
                      <span className="max-w-full truncate px-1 text-[12px] text-white/90">{app.title}</span>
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
        </div>
      )}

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
        <div className="relative">
          {power && (
            <ul className="flyout-in absolute bottom-12 right-0 w-40 rounded-lg border border-white/[0.08] bg-[#2c2c2c] p-1 text-[13px] shadow-[0_8px_24px_rgba(0,0,0,.45)]">
              <li>
                <button type="button" onClick={onLock} className="flex h-8 w-full items-center rounded-[4px] px-3 hover:bg-white/[0.07]">
                  Lock
                </button>
              </li>
              <li>
                <button type="button" onClick={() => window.location.reload()} className="flex h-8 w-full items-center rounded-[4px] px-3 hover:bg-white/[0.07]">
                  Restart
                </button>
              </li>
            </ul>
          )}
          <button
            type="button"
            aria-label="Power"
            aria-expanded={power}
            onClick={() => setPower(!power)}
            className={cn(
              "flex size-10 items-center justify-center rounded-[4px] text-white/85 transition-colors hover:bg-white/[0.06]",
              power && "bg-white/[0.06]",
            )}
          >
            <svg viewBox="0 0 16 16" aria-hidden className="size-4 fill-none stroke-current" strokeWidth="1.200" strokeLinecap="round">
              <path d="M8 1.500v6M4.600 3.600a5.500 5.500 0 1 0 6.800 0" />
            </svg>
          </button>
        </div>
      </div>
    </motion.section>
  );
}

function StartChip({ onClick, back = false, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex h-7 items-center gap-2 rounded-[4px] border border-white/[0.08] bg-white/[0.06] px-2.5 text-[12px] transition-colors hover:bg-white/[0.1]"
    >
      {back && <ChevronGlyph className="rotate-180" />}
      {children}
      {!back && <ChevronGlyph />}
    </button>
  );
}

function ChevronGlyph({ className }) {
  return (
    <svg viewBox="0 0 6 10" aria-hidden className={cn("h-2 w-[5px] fill-none stroke-current", className)} strokeWidth="1.300" strokeLinecap="round" strokeLinejoin="round">
      <path d="m1 1 4 4-4 4" />
    </svg>
  );
}

/* ---------------------------------------------------------------- */
/* Tray and clock                                                    */
/* ---------------------------------------------------------------- */

function Tray({ battery, settings }) {
  return (
    <>
      {settings.airplane ? (
        <svg viewBox="0 0 20 20" aria-hidden className="size-[17px] fill-current">
          <path d="M11 3.500v4.700l6 3.300v1.600l-6-1.800v3.200l1.800 1.300V17L10 16.200 7.200 17v-1.200L9 14.500v-3.200l-6 1.800v-1.600l6-3.300V3.500a1 1 0 0 1 2 0z" />
        </svg>
      ) : (
        <svg viewBox="0 0 20 16" aria-hidden className="h-4 w-[18px] fill-current" opacity={settings.wifi ? 1 : 0.4}>
          <path d="M10 15.200 7.600 12.600a3.400 3.400 0 0 1 4.800 0z" />
          <path d="M10 8.400a6.400 6.400 0 0 1 4.500 1.800l-1.100 1.200A4.800 4.800 0 0 0 10 10a4.800 4.800 0 0 0-3.400 1.400L5.500 10.200A6.400 6.400 0 0 1 10 8.400z" />
          <path d="M10 4.600c2.800 0 5.300 1.100 7.200 2.900l-1.100 1.200A8.700 8.700 0 0 0 10 6.200a8.700 8.700 0 0 0-6.100 2.500L2.800 7.500A10.300 10.300 0 0 1 10 4.600z" />
          <path d="M10 .800c3.900 0 7.400 1.500 10 4l-1.100 1.200A12.600 12.600 0 0 0 10 2.400 12.600 12.600 0 0 0 1.100 6L0 4.800A14.200 14.200 0 0 1 10 .800z" />
        </svg>
      )}
      <svg viewBox="0 0 20 16" aria-hidden className="h-4 w-[18px] fill-none stroke-current" strokeWidth="1.500" strokeLinejoin="round" strokeLinecap="round">
        <path d="M2.500 6h3l4-3.200v10.400l-4-3.200h-3z" />
        {settings.volume === 0 ? (
          <path d="m13 6 4 4M17 6l-4 4" />
        ) : (
          <>
            <path d="M12.500 5.500a3.600 3.600 0 0 1 0 5" />
            {settings.volume > 50 && <path d="M14.800 3.400a6.600 6.600 0 0 1 0 9.200" />}
          </>
        )}
      </svg>
      {battery && (
        <svg viewBox="0 0 24 14" aria-hidden className="h-[14px] w-6">
          <rect x=".75" y=".75" width="19.500" height="12.500" rx="3" fill="none" stroke="currentColor" strokeWidth="1.400" />
          <rect
            x="2.600"
            y="2.600"
            width={Math.max(1.5, Math.round(battery.level * 15.8 * 10) / 10)}
            height="8.800"
            rx="1.400"
            fill={battery.charging ? "#6ccb5f" : "currentColor"}
          />
          <path d="M21.800 5v4a1.600 1.600 0 0 0 0-4z" fill="currentColor" />
        </svg>
      )}
    </>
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
      className="flex flex-col items-end text-right text-[12px] leading-[16px] tabular-nums"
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
