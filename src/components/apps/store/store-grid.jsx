"use client";

import { ProjectIcon } from "@/components/apps/project-icon";
import { tileColor } from "@/lib/project-colors";
import { cn } from "@/lib/utils";
import { AnimatePresence, motion } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { ZOOM_RIGHT } from "./store-utils";

/** The store's Home page: hero carousel with a side stack, then the shelf. */
export function StoreHome({ projects, onOpenStory }) {
  const [heroIndex, setHeroIndex] = useState(0);
  const count = projects.length;
  const hero = projects[heroIndex];
  const side = [projects[(heroIndex + 1) % count], projects[(heroIndex + 2) % count]];
  const colorOf = (project) => tileColor(projects.indexOf(project));

  return (
    <div className="scroll-area min-w-0 flex-1 overflow-y-auto">
      <div className="mx-auto max-w-[1280px] px-8 pb-16 pt-6">
        <h1 className="text-[28px] font-semibold leading-9">Home</h1>

        <div className="mt-5 grid h-[400px] grid-cols-[minmax(0,1fr)_300px] gap-3">
          <div className="relative min-w-0">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={hero.slug}
                initial={{ opacity: 0, x: 24 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -24 }}
                transition={{ duration: 0.22, ease: [0, 0, 0, 1] }}
                className="h-full"
              >
                <StoreHero project={hero} color={colorOf(hero)} onOpen={() => onOpenStory(hero)} />
              </motion.div>
            </AnimatePresence>
            <CarouselArrow dir="left" onClick={() => setHeroIndex((heroIndex - 1 + count) % count)} />
            <CarouselArrow dir="right" onClick={() => setHeroIndex((heroIndex + 1) % count)} />
            <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1.5">
              {projects.map((project, index) => (
                <button
                  key={project.slug}
                  type="button"
                  aria-label={`Show ${project.title}`}
                  onClick={() => setHeroIndex(index)}
                  className={cn(
                    "h-1 rounded-full transition-all duration-200",
                    index === heroIndex ? "w-4 bg-white" : "w-1 bg-white/50 hover:bg-white/80",
                  )}
                />
              ))}
            </div>
          </div>

          <div className="grid grid-rows-2 gap-3">
            {side.map((project) => (
              <Link
                key={project.slug}
                href={`/work/${project.slug}`}
                onClick={(event) => {
                  event.preventDefault();
                  onOpenStory(project);
                }}
                className="group relative overflow-hidden rounded-lg"
                style={{ background: colorOf(project) }}
              >
                <Image src={project.image} alt="" fill sizes="300px" className="object-cover object-top transition-transform duration-500 group-hover:scale-105" />
                <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
                <span className="absolute inset-x-4 bottom-3 leading-tight">
                  <span className="block truncate text-[14px] font-semibold text-white">{project.title}</span>
                  <span className="block truncate text-[12px] text-white/75">{project.category}</span>
                </span>
              </Link>
            ))}
          </div>
        </div>

        <h2 className="mt-9 text-[20px] font-semibold">Top free apps</h2>
        <ProductGrid projects={projects} all={projects} onOpenStory={onOpenStory} />
      </div>
    </div>
  );
}

/** Search results, shown over whichever section is open. */
export function StoreResults({ projects, query, onOpenStory }) {
  const matches = projects.filter((project) =>
    `${project.title} ${project.category} ${project.technologies.join(" ")}`.toLowerCase().includes(query.toLowerCase()),
  );

  return (
    <div className="scroll-area min-w-0 flex-1 overflow-y-auto">
      <div className="mx-auto max-w-[1280px] px-8 pb-16 pt-6">
        <h1 className="text-[20px] font-semibold">Results for “{query}”</h1>
        {matches.length === 0 ? (
          <p className="mt-6 rounded-lg bg-white/[0.04] p-8 text-center text-[14px] text-ink-2">
            Nothing matched. Try a project name or a technology.
          </p>
        ) : (
          <ProductGrid projects={matches} all={projects} onOpenStory={onOpenStory} />
        )}
      </div>
    </div>
  );
}

function ProductGrid({ projects, all, onOpenStory }) {
  return (
    <div className="mt-4 grid grid-cols-[repeat(auto-fill,minmax(168px,1fr))] gap-3">
      {projects.map((project) => {
        const color = tileColor(all.indexOf(project));
        return (
          <Link
            key={project.slug}
            href={`/work/${project.slug}`}
            onClick={(event) => {
              event.preventDefault();
              onOpenStory(project);
            }}
            className="group rounded-lg bg-white/[0.05] p-3 shadow-[inset_0_0_0_1px_rgba(255,255,255,.06)] transition-[background-color,transform] duration-150 hover:bg-white/[0.08] active:scale-[0.98]"
          >
            <span
              className="flex aspect-square items-center justify-center rounded-md"
              style={{ background: `linear-gradient(160deg, ${color}55, ${color}22)` }}
            >
              <ProjectIcon
                project={project}
                color={color}
                className="size-[52%] text-[32px] shadow-[0_6px_16px_rgba(0,0,0,.35)] transition-transform duration-200 group-hover:scale-105"
              />
            </span>
            <span className="mt-3 block truncate text-[14px] font-semibold text-ink">{project.title}</span>
            <span className="block truncate text-[12px] text-ink-2">{project.category}</span>
            <span className="mt-2 block text-[12px] text-ink-2">Free</span>
          </Link>
        );
      })}
    </div>
  );
}

function StoreHero({ project, color, onOpen }) {
  return (
    <Link
      href={`/work/${project.slug}`}
      onClick={(event) => {
        event.preventDefault();
        onOpen();
      }}
      className="group relative block h-full overflow-hidden rounded-lg"
      style={{ background: color }}
    >
      <span className="absolute inset-y-0 right-0 w-[68%] overflow-hidden">
        <Image
          src={project.image}
          alt=""
          fill
          sizes="800px"
          className={cn(
            "object-cover object-right-top transition-transform duration-500",
            ZOOM_RIGHT.has(project.slug) ? "origin-top-right scale-[2] group-hover:scale-[2.04]" : "group-hover:scale-[1.02]",
          )}
        />
      </span>
      <span
        aria-hidden
        className="absolute inset-0"
        style={{ background: `linear-gradient(90deg, ${color} 32%, ${color}cc 48%, ${color}40 65%, rgba(10,10,14,0) 83%)` }}
      />
      <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent" />

      <span className="absolute left-9 top-10 block max-w-[400px]">
        <span className="block text-[28px] font-semibold leading-[1.2] text-white">{project.tagline}</span>
        <span className="mt-3 line-clamp-2 max-w-[340px] text-[14px] leading-5 text-white/85">{project.description}</span>
      </span>

      <span className="absolute bottom-9 left-9 flex items-center gap-3">
        <ProjectIcon project={project} color={color} className="size-12 shrink-0 text-headline shadow-[0_8px_20px_rgba(0,0,0,.35)]" />
        <span className="leading-tight">
          <span className="block text-[14px] font-semibold text-white">{project.title}</span>
          <span className="block text-[12px] text-white/75">{project.category} · Free</span>
        </span>
        <span className="ml-4 rounded-[4px] bg-white/[0.18] px-4 py-1.5 text-[13px] font-semibold text-white backdrop-blur transition-colors group-hover:bg-white/[0.26]">
          See details
        </span>
      </span>
    </Link>
  );
}

function CarouselArrow({ dir, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={dir === "left" ? "Previous app" : "Next app"}
      className={cn(
        "absolute top-1/2 flex h-10 w-7 -translate-y-1/2 items-center justify-center rounded-[4px] bg-[#2b2b2b]/80 text-white/85 backdrop-blur transition-colors hover:bg-[#3a3a3a]/90",
        dir === "left" ? "left-2" : "right-2",
      )}
    >
      <svg viewBox="0 0 12 20" className="h-3 w-2 fill-none stroke-current" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        {dir === "left" ? <path d="M10 2 2 10l8 8" /> : <path d="m2 2 8 8-8 8" />}
      </svg>
    </button>
  );
}
