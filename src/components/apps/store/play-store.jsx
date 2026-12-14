"use client";

import { ProjectIcon } from "@/components/apps/project-icon";
import { MIcon } from "@/components/os/m-icons";
import { DATA } from "@/data/resume";
import { tileColor } from "@/lib/project-colors";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { isLive } from "./store-utils";

const TABS = [
  { key: "foryou", label: "For you" },
  { key: "charts", label: "Top charts" },
];

/**
 * The phone's Projects screen as the Play Store: search bar, the "For you"
 * and "Top charts" tabs, and the bottom bar that switches between Apps
 * (projects) and Games (the arcade, passed in as `games`).
 */
export function PlayStore({ projects, section, onSection, games }) {
  const [tab, setTab] = useState("foryou");
  const [query, setQuery] = useState("");
  const searchRef = useRef(null);

  // Arriving from an app page's search button: start typing straight away.
  useEffect(() => {
    if (new URLSearchParams(location.search).has("search")) searchRef.current?.focus();
  }, []);

  const colorOf = (project) => tileColor(projects.indexOf(project));
  const results = projects.filter((project) =>
    `${project.title} ${project.category} ${project.technologies.join(" ")}`
      .toLowerCase()
      .includes(query.toLowerCase()),
  );
  const showTabs = section === "projects" && !query;

  return (
    <div className="lg:hidden">
      <div className="fixed inset-x-0 top-0 z-40 bg-paper pt-12">
        <label className="mx-4 flex h-12 items-center gap-1 rounded-full bg-surface-2 pl-1 pr-2">
          <Link
            href="/"
            aria-label="Back to home"
            className="m3-state flex size-10 shrink-0 items-center justify-center rounded-full text-ink"
          >
            <MIcon name="back" />
          </Link>
          <input
            ref={searchRef}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search apps & games"
            className="min-w-0 flex-1 bg-transparent text-body text-ink outline-none placeholder:text-ink-2"
          />
          {query ? (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => setQuery("")}
              className="m3-state flex size-10 items-center justify-center rounded-full text-ink-2"
            >
              <MIcon name="close" className="size-[22px]" />
            </button>
          ) : (
            <Image src={DATA.avatarUrl} alt="" width={64} height={64} className="size-8 shrink-0 rounded-full object-cover" />
          )}
        </label>

        {showTabs ? (
          <div role="tablist" className="mt-1 flex border-b border-line/60 px-2">
            {TABS.map(({ key, label }) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={tab === key}
                onClick={() => setTab(key)}
                className={cn(
                  "relative h-12 px-4 text-subhead font-medium transition-colors",
                  tab === key ? "text-tint" : "text-ink-2",
                )}
              >
                {label}
                {tab === key && (
                  <motion.span
                    layoutId="play-tab"
                    transition={{ duration: 0.25, ease: [0.2, 0, 0, 1] }}
                    className="absolute inset-x-4 bottom-0 h-[3px] rounded-t-full bg-tint"
                  />
                )}
              </button>
            ))}
          </div>
        ) : (
          <div className="h-2" />
        )}
      </div>

      <div key={`${section}-${query ? "search" : tab}`} className={cn("screen-enter pb-28", showTabs ? "pt-[92px]" : "pt-12")}>
        {query ? (
          <ul>
            {results.map((project) => (
              <PlayRow key={project.slug} project={project} color={colorOf(project)} />
            ))}
            {results.length === 0 && (
              <li className="pt-16 text-center text-subhead text-ink-2">No results for “{query}”</li>
            )}
          </ul>
        ) : section === "arcade" ? (
          <div className="space-y-6">{games}</div>
        ) : tab === "charts" ? (
          <>
            <span className="inline-flex h-8 items-center rounded-lg bg-[#3e4759] px-3 text-subhead font-medium text-[#dae2f9]">
              Top free
            </span>
            <ol className="mt-2">
              {projects.map((project, index) => (
                <PlayRow key={project.slug} project={project} color={colorOf(project)} rank={index + 1} />
              ))}
            </ol>
          </>
        ) : (
          <>
            {/* Featured: wide screenshots that snap as you swipe. */}
            <div className="scrollbar-none -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4">
              {projects.slice(0, 3).map((project) => (
                <Link
                  key={project.slug}
                  href={`/work/${project.slug}`}
                  className="w-[86%] shrink-0 snap-center transition-transform duration-150 active:scale-[0.98]"
                >
                  <span className="relative block aspect-[16/9] overflow-hidden rounded-xl bg-surface-2">
                    <Image src={project.image} alt="" fill sizes="90vw" className="object-cover object-top" />
                  </span>
                  <span className="mt-3 flex items-center gap-3">
                    <ProjectIcon project={project} color={colorOf(project)} className="size-12 shrink-0 text-headline" />
                    <span className="min-w-0 leading-tight">
                      <span className="block truncate text-body text-ink">{project.title}</span>
                      <span className="mt-0.5 block truncate text-cap1 text-ink-2">
                        {project.category} · {isLive(project) ? "Live" : "Source"}
                      </span>
                    </span>
                  </span>
                </Link>
              ))}
            </div>

            <ShelfTitle>Recommended for you</ShelfTitle>
            <div className="scrollbar-none -mx-4 flex gap-3 overflow-x-auto px-4">
              {projects.map((project) => (
                <Link
                  key={project.slug}
                  href={`/work/${project.slug}`}
                  className="w-[104px] shrink-0 transition-transform duration-150 active:scale-95"
                >
                  <ProjectIcon project={project} color={colorOf(project)} className="size-[104px] text-[40px]" />
                  <span className="mt-2 block line-clamp-2 text-cap1 leading-4 text-ink">{project.title}</span>
                  <span className="mt-0.5 block truncate text-cap1 text-ink-2">{project.category}</span>
                </Link>
              ))}
            </div>

            <ShelfTitle>Open source</ShelfTitle>
            <ul>
              {projects.slice(3).map((project) => (
                <PlayRow key={project.slug} project={project} color={colorOf(project)} />
              ))}
            </ul>
          </>
        )}
      </div>

      {/* Navigation bar */}
      <nav className="fixed inset-x-0 bottom-0 z-30 flex h-[88px] justify-center gap-6 bg-surface px-4 pt-3">
        {[
          { key: "arcade", label: "Games", icon: "games" },
          { key: "projects", label: "Apps", icon: "apps" },
        ].map(({ key, label, icon }) => {
          const active = section === key;
          return (
            <button
              key={key}
              type="button"
              aria-current={active ? "page" : undefined}
              onClick={() => {
                setQuery("");
                onSection(key);
              }}
              className="flex w-24 flex-col items-center gap-1"
            >
              <span className="relative flex h-8 w-16 items-center justify-center">
                {active && (
                  <motion.span
                    layoutId="play-nav"
                    transition={{ duration: 0.3, ease: [0.2, 0, 0, 1] }}
                    className="absolute inset-0 rounded-full bg-[#3e4759]"
                  />
                )}
                <MIcon name={icon} className={cn("relative", active ? "text-[#dae2f9]" : "text-ink-2")} />
              </span>
              <span className={cn("text-cap1", active ? "font-bold text-ink" : "font-medium text-ink-2")}>{label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}

function ShelfTitle({ children }) {
  return (
    <h2 className="flex items-center justify-between pb-3 pt-7 text-[18px] font-medium">
      {children}
      <MIcon name="forward" className="size-5 text-ink-2" />
    </h2>
  );
}

function PlayRow({ project, color, rank }) {
  return (
    <li>
      <Link href={`/work/${project.slug}`} className="m3-state -mx-4 flex items-center gap-4 px-4 py-2.5">
        {rank && <span className="w-4 shrink-0 text-center text-subhead text-ink-2">{rank}</span>}
        <ProjectIcon project={project} color={color} className="size-14 shrink-0 text-title2" />
        <span className="min-w-0 flex-1 leading-tight">
          <span className="block truncate text-body text-ink">{project.title}</span>
          <span className="mt-0.5 block truncate text-cap1 text-ink-2">
            {project.category} · {project.technologies.slice(0, 2).join(" · ")}
          </span>
          <span className="mt-0.5 block text-cap1 text-ink-2">{isLive(project) ? "Live" : "Source"} · Free</span>
        </span>
      </Link>
    </li>
  );
}
