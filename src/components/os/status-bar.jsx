"use client";

import { MIcon } from "@/components/os/m-icons";
import { ThemedIcon } from "@/components/os/system-icons";
import { useBattery, useSignalBars } from "@/components/os/use-system-status";
import { cn } from "@/lib/utils";
import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

/**
 * The Pixel status bar: clock on the left, signal, Wi-Fi and battery on
 * the right, with the real time and battery where the browser shares them.
 * Tap it or pull it down for the notification shade. Phones only.
 */
export function StatusBar({ latestPost }) {
  const pathname = usePathname();
  const [time, setTime] = useState(null);
  const [shade, setShade] = useState(false);
  const [brightness, setBrightness] = useState(100);
  const battery = useBattery();
  const bars = useSignalBars();
  const touch = useRef(null);

  useEffect(() => {
    const tick = () =>
      setTime(
        new Date()
          .toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })
          .replace(/\s?[AP]M$/, ""),
      );
    tick();
    const id = setInterval(tick, 10_000);
    return () => clearInterval(id);
  }, []);

  // Opening an app from a notification puts the shade away.
  useEffect(() => setShade(false), [pathname]);

  return (
    <>
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 z-[200] bg-black lg:hidden"
        style={{ opacity: ((100 - brightness) / 100) * 0.6 }}
      />

      <button
        type="button"
        aria-label="Open notifications"
        aria-expanded={shade}
        onClick={() => setShade(true)}
        onTouchStart={(event) => (touch.current = event.touches[0].clientY)}
        onTouchMove={(event) => {
          if (touch.current != null && event.touches[0].clientY - touch.current > 24) {
            touch.current = null;
            setShade(true);
          }
        }}
        className="fixed inset-x-0 top-0 z-50 flex h-10 w-full cursor-default items-center justify-between px-6 pt-1 text-[14px] font-medium tabular-nums text-ink lg:hidden"
      >
        <span suppressHydrationWarning>{time ?? ""}</span>
        <StatusIcons battery={battery} bars={bars} />
      </button>

      <AnimatePresence>
        {shade && (
          <Shade
            time={time}
            battery={battery}
            bars={bars}
            brightness={brightness}
            setBrightness={setBrightness}
            latestPost={latestPost}
            onClose={() => setShade(false)}
          />
        )}
      </AnimatePresence>
    </>
  );
}

function StatusIcons({ battery, bars }) {
  return (
    <span className="flex items-center gap-[5px]" aria-hidden>
      {/* Wi-Fi: the filled Material wedge */}
      <svg viewBox="0 0 24 24" className="size-[17px] fill-current">
        <path d="M12 20.500 1 8.300A16.400 16.400 0 0 1 12 4.200c4.200 0 8 1.500 11 4.100z" />
      </svg>
      {/* Cellular: the triangle, filled from the left by strength */}
      <svg viewBox="0 0 24 24" className="size-[16px] fill-current">
        <defs>
          <clipPath id="pixel-signal">
            <rect x="0" y="0" width={2.5 + (19 * bars) / 4} height="24" />
          </clipPath>
        </defs>
        <path d="M21.500 2.500v19h-19z" opacity=".3" />
        <path d="M21.500 2.500v19h-19z" clipPath="url(#pixel-signal)" />
      </svg>
      <Battery battery={battery} />
    </span>
  );
}

function Battery({ battery }) {
  // Safari withholds the Battery API; show nothing rather than a guess.
  if (!battery) return null;
  const percent = Math.round(battery.level * 100);
  const fill = Math.max(1, Math.round(battery.level * 13));

  return (
    <span className="ml-0.5 flex items-center gap-1 text-[13px]">
      <svg viewBox="0 0 10 18" className="h-[15px] w-[9px]">
        <rect x="3" y="0" width="4" height="2" rx=".6" className="fill-current opacity-40" />
        <rect x="0.600" y="1.600" width="8.800" height="15.800" rx="1.800" className="fill-current opacity-30" />
        <rect
          x="0.600"
          y={17.4 - fill - 1.2}
          width="8.800"
          height={fill + 1.2}
          rx="1.800"
          className={battery.charging ? "fill-[#7fd1ae]" : "fill-current"}
        />
      </svg>
      {percent}%
    </span>
  );
}

/* ---------------------------------------------------------------- */
/* Notification shade                                                 */
/* ---------------------------------------------------------------- */

const TILES = [
  { key: "internet", label: "Internet", icon: "wifi", on: "Connected", off: "Off" },
  { key: "bluetooth", label: "Bluetooth", icon: "bluetooth", on: "On", off: "Off" },
  { key: "flashlight", label: "Flashlight", icon: "flashlight", on: "On", off: "Off" },
  { key: "dnd", label: "Do Not Disturb", icon: "dnd", on: "On", off: "Off" },
];

function Shade({ time, battery, bars, brightness, setBrightness, latestPost, onClose }) {
  const [tiles, setTiles] = useState({ internet: true, bluetooth: true, flashlight: false, dnd: false });
  const touch = useRef(null);

  useEffect(() => {
    const onKey = (event) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const notifications = [
    {
      app: "Mail",
      icon: "mail",
      href: "/mail",
      title: "Thanks for stopping by 👋",
      text: "A few notes from me are waiting in your inbox.",
    },
    latestPost && {
      app: "Blogs",
      icon: "blogs",
      href: `/blogs/${latestPost.slug}`,
      title: latestPost.title,
      text: "Latest post — tap to read.",
    },
  ].filter(Boolean);

  return (
    <>
      <motion.div
        aria-hidden
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="fixed inset-0 z-[89] bg-black/60 lg:hidden"
      />
      <motion.section
        role="dialog"
        aria-label="Notifications and quick settings"
        initial={{ y: "-100%" }}
        animate={{ y: 0 }}
        exit={{ y: "-100%", transition: { duration: 0.22, ease: [0.3, 0, 0.8, 0.15] } }}
        transition={{ type: "spring", stiffness: 340, damping: 36 }}
        onTouchStart={(event) => (touch.current = event.touches[0].clientY)}
        onTouchEnd={(event) => {
          if (touch.current != null && touch.current - event.changedTouches[0].clientY > 60) onClose();
          touch.current = null;
        }}
        className="fixed inset-x-0 top-0 z-[90] max-h-[100dvh] overflow-y-auto rounded-b-[28px] bg-[#0d0f13] px-4 pb-3 pt-2 text-ink lg:hidden"
      >
        <div className="flex h-9 items-center justify-between px-2 text-[14px] font-medium tabular-nums">
          <span>{time}</span>
          <StatusIcons battery={battery} bars={bars} />
        </div>
        <p className="px-2 pb-3 text-subhead text-ink-2">
          {new Date().toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}
        </p>

        <div className="grid grid-cols-2 gap-2">
          {TILES.map(({ key, label, icon, on, off }) => {
            const active = tiles[key];
            return (
              <button
                key={key}
                type="button"
                aria-pressed={active}
                onClick={() => setTiles({ ...tiles, [key]: !active })}
                className={cn(
                  "flex h-[68px] items-center gap-3 rounded-[26px] px-4 text-left transition-[background-color,color,border-radius] duration-200 active:scale-[0.97]",
                  active ? "rounded-[20px] bg-tint text-on-tint" : "bg-surface-2 text-ink",
                )}
              >
                <MIcon name={icon} />
                <span className="min-w-0 leading-tight">
                  <span className="block truncate text-subhead font-medium">{label}</span>
                  <span className="block text-cap1 opacity-80">{active ? on : off}</span>
                </span>
              </button>
            );
          })}
        </div>

        {/* Brightness: one fat pill, the sun riding the fill. */}
        <label className="relative mt-3 block h-12 overflow-hidden rounded-full bg-surface-2">
          <span className="absolute inset-y-0 left-0 rounded-full bg-tint" style={{ width: `max(48px, ${brightness}%)` }}>
            <MIcon name="brightness" className="absolute right-3 top-3 text-on-tint" />
          </span>
          <input
            type="range"
            min="10"
            max="100"
            value={brightness}
            onChange={(event) => setBrightness(Number(event.target.value))}
            aria-label="Brightness"
            className="absolute inset-0 size-full cursor-pointer opacity-0"
          />
        </label>

        <ul className="mt-4 space-y-0.5">
          {notifications.map((note, index) => (
            <li key={note.href}>
              <Link
                href={note.href}
                onClick={onClose}
                className={cn(
                  "m3-state flex gap-3 bg-surface-2 p-4",
                  index === 0 ? "rounded-t-[26px]" : "rounded-t-md",
                  index === notifications.length - 1 ? "rounded-b-[26px]" : "rounded-b-md",
                )}
              >
                <span className="size-6 shrink-0">
                  <ThemedIcon name={note.icon} />
                </span>
                <span className="min-w-0 leading-tight">
                  <span className="block text-cap1 text-ink-2">{note.app} · now</span>
                  <span className="mt-1 block truncate text-subhead font-medium">{note.title}</span>
                  <span className="mt-0.5 block truncate text-subhead text-ink-2">{note.text}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>

        <button type="button" onClick={onClose} aria-label="Close notifications" className="mx-auto mt-2 flex h-6 w-24 items-center justify-center">
          <span className="h-1 w-10 rounded-full bg-ink-2/50" />
        </button>
      </motion.section>
    </>
  );
}

/* ---------------------------------------------------------------- */
/* Gesture bar                                                        */
/* ---------------------------------------------------------------- */

/**
 * Android's navigation handle. Inside an app a tap or a swipe up on it
 * goes home; on the home screen it is only the familiar pill.
 */
export function GestureBar() {
  const pathname = usePathname();
  const router = useRouter();
  const touch = useRef(null);
  const home = pathname === "/";

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex h-5 justify-center lg:hidden">
      <button
        type="button"
        aria-label="Go to home screen"
        tabIndex={home ? -1 : 0}
        onClick={() => router.push("/")}
        onTouchStart={(event) => (touch.current = event.touches[0].clientY)}
        onTouchMove={(event) => {
          if (touch.current != null && touch.current - event.touches[0].clientY > 16) {
            touch.current = null;
            router.push("/");
          }
        }}
        className={cn("flex h-5 w-44 items-center justify-center", !home && "pointer-events-auto")}
      >
        <span className="h-1 w-[108px] rounded-full bg-ink/80" />
      </button>
    </div>
  );
}
