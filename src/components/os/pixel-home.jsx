"use client";

import { DRAWER_APPS, PIXEL_DOCK, PIXEL_HOME } from "@/components/os/apps";
import { ScreenTimeCard } from "@/components/os/screen-time";
import { ThemedIcon } from "@/components/os/system-icons";
import { DATA } from "@/data/resume";
import { cn } from "@/lib/utils";
import { AnimatePresence, motion } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

/**
 * The Pixel home screen, top to bottom: At a Glance, a flip widget
 * (Digital Wellbeing ⇄ intro), a media widget that fills spare height,
 * a row of themed icons, the favourites row and the search bar. Swipe up
 * (or tap search) for the app drawer. Phones only.
 */
export function PixelHome() {
  const [drawer, setDrawer] = useState(null); // null | "browse" | "search"
  const touch = useRef(null);

  // The home screen is fixed, like a real launcher: no scroll, no bounce.
  useEffect(() => {
    window.scrollTo(0, 0);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  return (
    <div
      onTouchStart={(event) => (touch.current = event.touches[0].clientY)}
      onTouchEnd={(event) => {
        const start = touch.current;
        touch.current = null;
        if (start == null) return;
        if (start - event.changedTouches[0].clientY > 70) setDrawer("browse");
      }}
      className="fixed inset-0 flex flex-col overflow-hidden pixel-wall px-4 pb-[max(28px,env(safe-area-inset-bottom))] pt-12 lg:hidden"
    >
      <AtAGlance />

      <FlipCard />

      <MediaWidget />

      <ul className="rise mt-5 grid shrink-0 grid-cols-4 gap-x-2 [animation-delay:140ms]">
        {PIXEL_HOME.map((app) => (
          <li key={app.key}>
            <AppTile app={app} />
          </li>
        ))}
      </ul>

      <ul className="rise mt-4 grid shrink-0 grid-cols-4 gap-x-2 [animation-delay:180ms]">
        {PIXEL_DOCK.map((app) => (
          <li key={app.key}>
            <AppTile app={app} hideLabel />
          </li>
        ))}
      </ul>

      {/* The search bar: no label, just the glyphs, like the real one. */}
      <button
        type="button"
        aria-label="Search apps"
        onClick={() => setDrawer("search")}
        className="rise mt-4 flex h-[52px] shrink-0 items-center justify-between rounded-full bg-surface-2 px-4 text-ink-2 transition-transform duration-150 active:scale-[0.98] [animation-delay:220ms]"
      >
        <SearchGlyph className="size-6 text-tint" />
        <span className="flex items-center gap-4">
          <svg viewBox="0 0 24 24" aria-hidden className="size-6 fill-current">
            <path d="M12 14.500a3 3 0 0 0 3-3v-6a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3zm5.300-3a.800.800 0 0 1 1.600 0 6.900 6.900 0 0 1-6.100 6.800V21h-1.600v-2.700a6.900 6.900 0 0 1-6.100-6.800.800.800 0 0 1 1.600 0 5.300 5.300 0 0 0 10.600 0z" />
          </svg>
          <svg viewBox="0 0 24 24" aria-hidden className="size-6 fill-none stroke-current" strokeWidth="2" strokeLinecap="round">
            <path d="M4 9V7a3 3 0 0 1 3-3h2M15 4h2a3 3 0 0 1 3 3v2M4 15v2a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3v-.5" />
            <circle cx="12" cy="12" r="3" />
            <circle cx="18.500" cy="13" r=".5" fill="currentColor" />
          </svg>
        </span>
      </button>

      <AnimatePresence>
        {drawer && (
          <AppDrawer
            autoFocus={drawer === "search"}
            onClose={() => setDrawer(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function AppTile({ app, hideLabel = false }) {
  return (
    <Link
      href={app.href}
      aria-label={app.label}
      {...(app.external && { target: "_blank", rel: "noopener noreferrer" })}
      className="flex flex-col items-center gap-1.5"
    >
      <span className="block size-14 transition-transform duration-150 active:scale-90">
        <ThemedIcon name={app.icon} />
      </span>
      {!hideLabel && (
        <span className="home-label w-full truncate text-center text-cap1 text-ink">
          {app.label}
        </span>
      )}
    </Link>
  );
}

/* ---------------------------------------------------------------- */
/* At a Glance                                                        */
/* ---------------------------------------------------------------- */

function AtAGlance() {
  const [now, setNow] = useState(null);

  useEffect(() => {
    const tick = () => setNow(new Date());
    tick();
    const id = setInterval(tick, 60_000);
    return () => clearInterval(id);
  }, []);

  const hour = now?.getHours() ?? 12;
  const greeting = hour < 5 ? "Up late" : hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  return (
    <div className="rise shrink-0 px-2 pb-5 pt-3" suppressHydrationWarning>
      <p className="text-[22px] leading-7 text-ink">
        {now
          ? now.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })
          : " "}
      </p>
      <p className="mt-0.5 text-subhead text-ink-2">
        {greeting} · I&apos;m {DATA.nickname}, {DATA.role.toLowerCase()}
      </p>
    </div>
  );
}

/* ---------------------------------------------------------------- */
/* Media widget: fills whatever height is left between the flip card */
/* and the icons. Rows are added one by one as room allows; with no  */
/* room for even one, the card stays hidden.                          */
/* ---------------------------------------------------------------- */

/* Each song gets a tinted tile in place of album art, which isn't ours to host. */
const SONGS = [
  { title: "Bad", artist: "Michael Jackson", tile: ["#5b3a1e", "#c98b47"] },
  { title: "Perfect", artist: "Ed Sheeran", tile: ["#1f3b4d", "#6fa3c4"] },
  { title: "Jalebi Baby", artist: "Tesher", tile: ["#4a1f3d", "#d1679f"] },
  { title: "Careless Whisper", artist: "George Michael", tile: ["#2c2a4a", "#8f86d6"] },
];

const ROW = 58;
const CHROME = 32;

function MediaWidget() {
  const slotRef = useRef(null);
  const [rows, setRows] = useState(0);

  useEffect(() => {
    const slot = slotRef.current;
    const measure = () => {
      const fit = Math.floor((slot.getBoundingClientRect().height - CHROME) / ROW);
      setRows(Math.max(0, Math.min(SONGS.length, fit)));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(slot);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={slotRef} className="flex min-h-0 flex-1 flex-col">
      {rows > 0 && (
        <div className="rise mt-4 flex min-h-0 flex-1 flex-col overflow-hidden rounded-[28px] bg-surface p-2.5 [animation-delay:100ms]">
          {SONGS.slice(0, rows).map(({ title, artist, tile }, index) => (
            <div key={title} className="flex min-h-[56px] flex-1 items-center gap-3 px-1.5">
              <span
                aria-hidden
                style={{ backgroundImage: `linear-gradient(135deg, ${tile[0]}, ${tile[1]})` }}
                className="flex size-12 shrink-0 items-center justify-center rounded-[14px] text-white/85"
              >
                <svg viewBox="0 0 24 24" className="size-6 fill-current">
                  <path d="M12 3v10.55A4 4 0 1 0 14 17V7h4V3z" />
                </svg>
              </span>
              <span className="min-w-0 flex-1 leading-tight">
                <span className="block truncate text-callout font-medium">{title}</span>
                <span className="block truncate text-subhead text-ink-2">{artist}</span>
              </span>
              <span
                aria-hidden
                className={cn(
                  "flex size-11 shrink-0 items-center justify-center rounded-[14px]",
                  index === 0 ? "bg-tint text-on-tint" : "bg-surface-3 text-ink",
                )}
              >
                <svg viewBox="0 0 14 16" className="ml-0.5 size-3.5 fill-current">
                  <path d="M13 7.13a1 1 0 0 1 0 1.74L2.5 14.93A1 1 0 0 1 1 14.06V1.94A1 1 0 0 1 2.5 1.07Z" />
                </svg>
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ---------------------------------------------------------------- */
/* The flip widget: Digital Wellbeing on the front, intro on the back */
/* ---------------------------------------------------------------- */

const FACE =
  "absolute inset-0 flex flex-col overflow-hidden rounded-[28px] bg-surface [backface-visibility:hidden]";

function FlipCard() {
  const [flipped, setFlipped] = useState(false);

  return (
    <button
      type="button"
      onClick={() => setFlipped((state) => !state)}
      aria-label={flipped ? "Show screen time" : "Show intro"}
      className="rise block w-full shrink-0 text-left [animation-delay:60ms] [perspective:1400px]"
    >
      <div
        className={cn(
          "relative h-[min(300px,38dvh)] transition-transform duration-500 [transition-timing-function:cubic-bezier(0.2,0,0,1)] [transform-style:preserve-3d]",
          flipped && "[transform:rotateY(180deg)]",
        )}
      >
        <div className={FACE}>
          <FlipHint />
          <ScreenTimeCard />
        </div>
        <IntroFace />
      </div>
    </button>
  );
}

function FlipHint() {
  return (
    <span
      aria-hidden
      className="absolute right-3 top-3 z-10 flex size-8 items-center justify-center rounded-full bg-surface-3 text-ink-2"
    >
      <svg
        viewBox="0 0 16 16"
        className="size-4 fill-none stroke-current"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M13.5 6.5A6 6 0 0 0 2.7 5M2.5 9.5A6 6 0 0 0 13.3 11" />
        <path d="M2.7 2v3h3M13.3 14v-3h-3" />
      </svg>
    </span>
  );
}

function IntroFace() {
  // "Software Engineer · Ex-HackerRank · GSoC · LFX · OSS" → the role goes
  // under the name; the rest become assist chips.
  const tags = DATA.description
    .split("·")
    .map((tag) => tag.trim())
    .filter((tag) => tag !== DATA.role);

  return (
    <div className={cn(FACE, "[transform:rotateY(180deg)]")}>
      <FlipHint />
      <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
        <Image
          src={DATA.avatarUrl}
          alt={DATA.name}
          width={128}
          height={128}
          priority
          className="size-[72px] rounded-full object-cover"
        />
        <p className="mt-3 text-title2 font-normal">{DATA.name}</p>
        <p className="mt-0.5 text-subhead text-ink-2">{DATA.role}</p>

        <div className="mt-3 flex flex-wrap justify-center gap-1.5">
          {tags.map((tag) => (
            <span
              key={tag}
              className="rounded-lg border border-line px-2.5 py-1 text-cap1 font-medium text-ink"
            >
              {tag}
            </span>
          ))}
        </div>

        <p className="mt-3 line-clamp-3 max-w-[300px] text-foot text-ink-2">{DATA.summary}</p>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- */
/* The app drawer                                                     */
/* ---------------------------------------------------------------- */

function AppDrawer({ autoFocus, onClose }) {
  const [query, setQuery] = useState("");
  const touch = useRef(null);
  const listRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    // Focus after the sheet lands so the keyboard doesn't fight the slide.
    const id = autoFocus && setTimeout(() => inputRef.current?.focus(), 250);
    const onKey = (event) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(id);
      window.removeEventListener("keydown", onKey);
    };
  }, [autoFocus, onClose]);

  const q = query.trim().toLowerCase();
  const apps = DRAWER_APPS.filter((app) => !q || app.label.toLowerCase().includes(q));

  return (
    <motion.div
      role="dialog"
      aria-label="All apps"
      initial={{ y: "100%" }}
      animate={{ y: 0 }}
      exit={{ y: "100%" }}
      transition={{ type: "spring", stiffness: 380, damping: 40 }}
      onTouchStart={(event) => {
        event.stopPropagation();
        touch.current = event.touches[0].clientY;
      }}
      onTouchEnd={(event) => {
        event.stopPropagation();
        const start = touch.current;
        touch.current = null;
        // Pull down from the top of the list to dismiss.
        if (start == null || (listRef.current?.scrollTop ?? 0) > 0) return;
        if (event.changedTouches[0].clientY - start > 80) onClose();
      }}
      className="fixed inset-0 z-[70] flex flex-col rounded-t-[28px] bg-[#1a1c21]/95 px-4 pt-11 backdrop-blur-xl"
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="Close app drawer"
        className="mx-auto flex h-6 w-20 items-center justify-center"
      >
        <span className="h-1 w-8 rounded-full bg-ink-2/50" />
      </button>

      <label className="mt-4 flex h-14 shrink-0 items-center gap-3 rounded-full bg-surface-3 px-5">
        <SearchGlyph className="size-6 text-ink-2" />
        <input
          ref={inputRef}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search apps"
          className="w-full bg-transparent text-body text-ink outline-none placeholder:text-ink-2"
        />
        {query && (
          <button type="button" onClick={() => setQuery("")} aria-label="Clear search" className="text-ink-2">
            <svg viewBox="0 0 24 24" className="size-5 fill-none stroke-current" strokeWidth="2" strokeLinecap="round">
              <path d="m6 6 12 12M18 6 6 18" />
            </svg>
          </button>
        )}
      </label>

      <div ref={listRef} className="mt-6 min-h-0 flex-1 overflow-y-auto pb-8">
        {apps.length ? (
          <ul className="grid grid-cols-4 gap-x-2 gap-y-6">
            {apps.map((app) => (
              <li key={app.key}>
                <AppTile app={app} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="pt-10 text-center text-subhead text-ink-2">No apps match “{query}”.</p>
        )}
      </div>
    </motion.div>
  );
}

function SearchGlyph({ className }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={cn("shrink-0 fill-none stroke-current", className)} strokeWidth="2.2" strokeLinecap="round">
      <circle cx="10.5" cy="10.5" r="6" />
      <path d="m15 15 5 5" />
    </svg>
  );
}

