"use client";

import { MONTH_NAMES, NOW, ROLES, YEARS } from "@/components/apps/experience/roles";
import { MIcon } from "@/components/os/m-icons";
import { DATA } from "@/data/resume";
import { AnimatePresence, motion } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

/* One banner per year, the way Calendar paints one per month. */
const BANNERS = [
  "linear-gradient(120deg,#1f3a5f,#3b6ea5 55%,#7fb2e5)",
  "linear-gradient(120deg,#3a2a55,#6b4fa0 55%,#b79ce0)",
  "linear-gradient(120deg,#1f4a3d,#3d8a70 55%,#8fd3b6)",
  "linear-gradient(120deg,#5a3320,#a8653c 55%,#eab08a)",
];

/**
 * The phone's Experience screen as Google Calendar's Schedule view: a
 * banner per year, each role an event chip against the month it began,
 * and a full-screen event page when one is opened.
 */
export function Schedule() {
  const [openId, setOpenId] = useState(null);
  const open = ROLES.find((role) => role.id === openId);

  return (
    <div className="lg:hidden">
      {/* Top app bar */}
      <div className="fixed inset-x-0 top-0 z-40 flex h-[104px] items-end bg-paper px-1 pb-2">
        <div className="flex h-14 w-full items-center">
          <Link
            href="/"
            aria-label="Back to home"
            className="m3-state flex size-12 items-center justify-center rounded-full text-ink"
          >
            <MIcon name="back" />
          </Link>
          <h1 className="flex items-center text-[22px] font-normal">
            {MONTH_NAMES[NOW % 12]}
            <MIcon name="expand" className="text-ink-2" />
          </h1>
          <button
            type="button"
            aria-label="Jump to today"
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            className="m3-state ml-auto flex size-12 items-center justify-center rounded-full text-ink-2"
          >
            <MIcon name="today" className="size-[22px]" />
          </button>
          <Image
            src={DATA.avatarUrl}
            alt=""
            width={64}
            height={64}
            className="mx-2 size-8 rounded-full object-cover"
          />
        </div>
      </div>

      <div className="screen-enter -mx-4 pb-24 pt-9">
        {YEARS.map((year, index) => {
          const roles = ROLES.filter((role) => Math.floor(role.from / 12) === year);
          if (roles.length === 0) return null;
          return (
            <section key={year}>
              <div
                style={{ backgroundImage: BANNERS[index % BANNERS.length] }}
                className="relative flex h-24 items-start overflow-hidden pl-[72px] pt-4"
              >
                <span aria-hidden className="absolute -bottom-10 right-6 size-28 rounded-full bg-white/15" />
                <span aria-hidden className="absolute -bottom-6 right-24 size-16 rounded-full bg-white/10" />
                <span className="text-body font-medium text-white">{year}</span>
              </div>

              <ul className="py-3">
                {roles.map((role) => (
                  <li key={role.id} className="flex gap-2 px-4 py-1.5">
                    <div className="flex w-14 shrink-0 flex-col items-center pt-1.5">
                      <span className="text-cap2 uppercase text-ink-2">{role.start.split(" ")[0].slice(0, 3)}</span>
                      {role.current ? (
                        <span className="mt-0.5 flex h-7 items-center rounded-full bg-tint px-2 text-cap1 font-medium text-on-tint">
                          Now
                        </span>
                      ) : (
                        <span className="text-[20px] leading-7 text-ink">’{String(year).slice(2)}</span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => setOpenId(role.id)}
                      style={{ backgroundColor: role.color }}
                      className="min-w-0 flex-1 rounded-lg px-3 py-2 text-left text-[#111318] transition-transform duration-150 active:scale-[0.98]"
                    >
                      <span className="block truncate text-subhead font-medium">{role.title}</span>
                      <span className="block truncate text-subhead">{role.company}</span>
                      <span className="mt-0.5 block text-cap1 opacity-80">{role.when}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}

        <section className="px-4 pt-4">
          <h2 className="pl-[64px] text-cap1 uppercase tracking-wide text-ink-2">Stack</h2>
          <div className="mt-2 flex flex-wrap gap-2 pl-[64px]">
            {DATA.skills.map((skill) => (
              <span key={skill} className="rounded-lg border border-line px-3 py-1.5 text-subhead text-ink">
                {skill}
              </span>
            ))}
          </div>
        </section>
      </div>

      <Link
        href="/mail?compose=Let%E2%80%99s%20talk"
        aria-label="Get in touch"
        className="fixed bottom-6 right-4 z-30 flex size-14 items-center justify-center rounded-2xl bg-tint-container text-on-tint-container shadow-[0_4px_12px_rgba(0,0,0,.45)] transition-transform active:scale-95"
      >
        <MIcon name="add" className="size-7" />
      </Link>

      {/* Event page */}
      <AnimatePresence>
        {open && (
          <motion.article
            key={open.id}
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ duration: 0.32, ease: [0.2, 0, 0, 1] }}
            className="fixed inset-0 z-[45] flex flex-col bg-paper pt-10"
          >
            <header className="flex h-14 shrink-0 items-center px-1">
              <button
                type="button"
                aria-label="Close"
                onClick={() => setOpenId(null)}
                className="m3-state flex size-12 items-center justify-center rounded-full text-ink"
              >
                <MIcon name="close" />
              </button>
            </header>

            <div className="min-h-0 flex-1 overflow-y-auto pb-10 pr-4">
              <div className="flex gap-4 pl-5">
                <span style={{ backgroundColor: open.color }} className="mt-2 size-4 shrink-0 rounded" />
                <div className="min-w-0">
                  <h2 className="text-[24px] font-normal leading-8">{open.title}</h2>
                  <p className="mt-1 text-subhead text-ink-2">{open.when}</p>
                </div>
              </div>

              <div className="mt-6 flex items-center gap-4 pl-4">
                <Image
                  src={open.logoUrl}
                  alt=""
                  width={48}
                  height={48}
                  className="size-6 shrink-0 rounded bg-white object-contain p-0.5"
                />
                <span className="text-body">{open.company}</span>
              </div>

              <div className="mt-6 flex gap-4 pl-4">
                <MIcon name="menu" className="mt-0.5 text-ink-2" />
                <ul className="min-w-0 space-y-3 text-subhead leading-[21px] text-ink">
                  {open.description.map((point) => (
                    <li key={point}>{point}</li>
                  ))}
                </ul>
              </div>

              {open.href && (
                <a
                  href={open.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="m3-state mt-5 flex items-center gap-4 py-3 pl-4 text-subhead font-medium text-tint"
                >
                  <MIcon name="open" />
                  Visit site
                </a>
              )}
            </div>
          </motion.article>
        )}
      </AnimatePresence>
    </div>
  );
}
