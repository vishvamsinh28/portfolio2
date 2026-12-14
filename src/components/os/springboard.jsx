"use client";

import { SOCIAL_APPS } from "@/components/os/apps";
import { ScreenTimeCard } from "@/components/os/screen-time";
import { DATA } from "@/data/resume";
import { cn } from "@/lib/utils";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

/**
 * The iPhone home screen: one widget that flips between Screen Time and the
 * intro, a music widget that appears when the screen is tall enough, and the
 * social grid. The column is sized to the viewport so the icons always sit
 * just above the dock; the music list soaks up any leftover height.
 */
export function Springboard() {
  // The home screen is fixed, like a real springboard: no scroll, no bounce.
  useEffect(() => {
    // The home screen never scrolls, on any form factor.
    // Coming back from a scrolled page, the lock would freeze that offset.
    window.scrollTo(0, 0);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  return (
    // 124px = the main element's 68px top padding + 56px bottom padding.
    <div className="flex h-[calc(100dvh-124px)] flex-col pb-[calc(env(safe-area-inset-bottom,0px)+4rem)] lg:hidden">
      <FlipCard />

      <MusicWidget />

      <ul className="rise mt-7 grid shrink-0 grid-cols-4 gap-x-3 gap-y-6 [animation-delay:140ms]">
        {SOCIAL_APPS.map((app) => (
          <li key={app.href}>
            <Link
              href={app.href}
              target="_blank"
              rel="noopener noreferrer"
              className="flex flex-col items-center gap-1.5"
            >
              <span className="block size-[60px] transition-transform duration-100 active:scale-90">
                <app.Icon />
              </span>
              <span className="ios-label w-full truncate text-center text-cap2 font-medium text-white">
                {app.label}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ---------------------------------------------------------------- */
/* Music widget: fills whatever height is left between the Screen    */
/* Time card and the icon grid. Rows are added one by one as room    */
/* allows; under two rows the whole card stays hidden, so short      */
/* screens keep the original compact layout.                         */
/* ---------------------------------------------------------------- */

const SONGS = [
  { title: "Bad", artist: "Michael Jackson", src: "/covers/bad.jpg" },
  { title: "Perfect", artist: "Ed Sheeran", src: "/covers/perfect.jpg" },
  { title: "Jalebi Baby", artist: "Tesher", src: "/covers/jalebi-baby.jpg" },
  { title: "Careless Whisper", artist: "George Michael", src: "/covers/careless-whisper.jpg" },
];

// 28px top gap + 16px card padding; each row needs at least 56px.
const ROW = 56;
const CHROME = 44;

function MusicWidget() {
  const slotRef = useRef(null);
  const [rows, setRows] = useState(0);

  useEffect(() => {
    const slot = slotRef.current;
    const measure = () => {
      const fit = Math.floor((slot.getBoundingClientRect().height - CHROME) / ROW);
      setRows(fit >= 2 ? Math.min(SONGS.length, fit) : 0);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(slot);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={slotRef} className="flex min-h-0 flex-1 flex-col">
      {rows > 0 && (
        <div className="rise mt-7 flex min-h-0 flex-1 flex-col overflow-hidden rounded-[24px] bg-[#1c1c1e] p-2 shadow-[inset_0_0_0_.5px_rgba(255,255,255,.08),0_10px_30px_-14px_rgba(0,0,0,.6)] [animation-delay:100ms]">
          {SONGS.slice(0, rows).map(({ title, artist, src }) => (
            <div key={title} className="flex min-h-[52px] flex-1 items-center gap-3 px-2">
              <Image
                src={src}
                alt=""
                width={128}
                height={128}
                className="size-12 shrink-0 select-none rounded-[10px] object-cover"
              />
              <span className="min-w-0 flex-1 leading-tight">
                <span className="block truncate text-callout font-semibold">
                  {title}
                </span>
                <span className="block truncate text-callout text-ink-2">
                  {artist}
                </span>
              </span>
              <span
                aria-hidden
                className="flex size-9 shrink-0 items-center justify-center rounded-full bg-white/10"
              >
                <svg viewBox="0 0 14 16" className="ml-0.5 size-3.5 fill-white">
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
/* The widget: Screen Time on the front, the intro on the back.      */
/* ---------------------------------------------------------------- */

const FACE =
  "absolute inset-0 flex flex-col overflow-hidden rounded-[24px] bg-[#1c1c1e] shadow-[inset_0_0_0_.5px_rgba(255,255,255,.08),0_10px_30px_-14px_rgba(0,0,0,.6)] [backface-visibility:hidden]";

function FlipCard() {
  const [flipped, setFlipped] = useState(false);

  return (
    <button
      type="button"
      onClick={() => setFlipped((state) => !state)}
      aria-label={flipped ? "Show screen time" : "Show intro"}
      className="rise block w-full shrink-0 text-left [perspective:1400px]"
    >
      <div
        className={cn(
          "relative h-[352px] transition-transform duration-500 [transition-timing-function:cubic-bezier(0.3,0.9,0.3,1)] [transform-style:preserve-3d]",
          flipped && "[transform:rotateY(180deg)]",
        )}
      >
        <ScreenTimeFace />
        <IntroFace />
      </div>
    </button>
  );
}

function FlipHint() {
  return (
    <span
      aria-hidden
      className="absolute right-3.5 top-3.5 flex size-6 items-center justify-center rounded-full bg-white/10 text-ink-2"
    >
      <svg
        viewBox="0 0 16 16"
        className="size-3.5 fill-none stroke-current"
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

/* --- front ------------------------------------------------------- */

function ScreenTimeFace() {
  return (
    <div className={FACE} aria-hidden={false}>
      <FlipHint />
      <ScreenTimeCard />
    </div>
  );
}

/* --- back -------------------------------------------------------- */

function IntroFace() {
  // "Software Engineer · Ex-HackerRank · GSoC · LFX · OSS" → the role goes
  // under the name; the rest become chips, like a contact card's badges.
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
          className="size-20 rounded-full object-cover shadow-[0_0_0_1px_rgba(255,255,255,.1),0_12px_30px_-14px_rgba(0,0,0,.8)]"
        />
        <p className="mt-3 text-[21px] font-semibold leading-tight tracking-[-0.02em]">
          {DATA.name}
        </p>
        <p className="mt-0.5 text-subhead text-ink-2">{DATA.role}</p>

        <div className="mt-3.5 flex flex-wrap justify-center gap-1.5">
          {tags.map((tag) => (
            <span
              key={tag}
              className="rounded-full bg-white/[0.08] px-2.5 py-1 text-cap1 font-medium text-ink/90"
            >
              {tag}
            </span>
          ))}
        </div>

        <p className="mt-3.5 line-clamp-4 max-w-[300px] text-[13px] leading-[19px] text-ink-2">
          {DATA.summary}
        </p>
      </div>
    </div>
  );
}
