"use client";

import { ProjectIcon } from "@/components/apps/project-icon";
import { cn } from "@/lib/utils";
import Image from "next/image";
import Link from "next/link";
import { isLive, primaryLink, ZOOM_RIGHT } from "./store-utils";

/** The Mac store's Discover pieces: hero, arrows, spot cards, app rows. */

export function StoreHero({ project, color, onOpen }) {
  return (
    <Link
      href={`/work/${project.slug}`}
      onClick={(event) => {
        event.preventDefault();
        onOpen();
      }}
      className="group relative block h-[460px] overflow-hidden rounded-[22px] shadow-[0_24px_60px_-28px_rgba(0,0,0,.9)]"
      style={{ background: color }}
    >
      {/* Artwork lives on the right; the copy sits on flat colour. */}
      <span className="absolute inset-y-0 right-0 w-[68%] overflow-hidden">
        <Image
          src={project.image}
          alt=""
          fill
          sizes="800px"
          className={cn(
            "object-cover object-right-top transition-transform duration-500",
            ZOOM_RIGHT.has(project.slug)
              ? "origin-top-right scale-[2] group-hover:scale-[2.04]"
              : "group-hover:scale-[1.02]",
          )}
        />
      </span>
      <span
        aria-hidden
        className="absolute inset-0"
        style={{
          background: `linear-gradient(90deg, ${color} 32%, ${color}cc 48%, ${color}40 65%, rgba(10,10,14,0) 83%)`,
        }}
      />
      <span
        aria-hidden
        className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent"
      />

      <span className="absolute left-10 top-14 block max-w-[420px]">
        <span className="block text-foot font-semibold uppercase tracking-[0.08em] text-white/75">
          Apps we love
        </span>
        <span className="mt-2.5 block text-[36px] font-bold leading-[1.12] tracking-[-0.02em] text-white">
          {project.tagline}
        </span>
        <span className="mt-3.5 line-clamp-2 max-w-[360px] text-[15px] leading-6 text-white/85">
          {project.description}
        </span>
      </span>

      <span className="absolute bottom-7 left-10 flex items-center gap-3">
        <ProjectIcon
          project={project}
          color={color}
          className="size-11 shrink-0 text-headline shadow-[0_8px_20px_rgba(0,0,0,.35)]"
        />
        <span className="leading-tight">
          <span className="block text-subhead font-semibold text-white">
            {project.title}
          </span>
          <span className="block text-foot text-white/70">
            {project.category}
          </span>
        </span>
      </span>
    </Link>
  );
}

export function CarouselArrow({ dir, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={dir === "left" ? "Previous app" : "Next app"}
      className={cn(
        "absolute top-1/2 -translate-y-1/2 p-2 text-tint transition-opacity hover:opacity-70",
        dir === "left" ? "-left-11" : "-right-11",
      )}
    >
      <svg
        viewBox="0 0 12 20"
        className="h-6 w-4 fill-none stroke-current"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {dir === "left" ? <path d="M10 2 2 10l8 8" /> : <path d="m2 2 8 8-8 8" />}
      </svg>
    </button>
  );
}

export function SpotCard({ project, color, onOpen }) {
  return (
    <Link
      href={`/work/${project.slug}`}
      onClick={(event) => {
        event.preventDefault();
        onOpen();
      }}
      className="flex items-center gap-6 rounded-[20px] bg-[#232326] p-7 shadow-[inset_0_0_0_.5px_rgba(255,255,255,.06)] transition-colors hover:bg-[#28282c]"
    >
      <span className="min-w-0 flex-1">
        <span className="block text-foot font-semibold uppercase tracking-[0.08em] text-ink-2">
          Apps we love
        </span>
        <span className="mt-1.5 block text-[24px] font-bold leading-[1.15] tracking-[-0.02em] text-ink">
          {project.tagline}
        </span>
        <span className="mt-2 line-clamp-2 text-subhead leading-5 text-ink-2">
          {project.title} — {project.category.toLowerCase()} for the web.
        </span>
      </span>
      <span
        className="relative size-44 shrink-0 overflow-hidden rounded-full shadow-[0_16px_36px_-16px_rgba(0,0,0,.8)]"
        style={{ background: color }}
      >
        <Image
          src={project.image}
          alt=""
          fill
          sizes="176px"
          className="object-cover object-top"
        />
        <span
          aria-hidden
          className="absolute inset-0"
          style={{
            background: `linear-gradient(180deg, ${color}40, transparent 60%)`,
          }}
        />
      </span>
    </Link>
  );
}

export function AppRow({ project, color, onOpen }) {
  const live = isLive(project);
  const href = primaryLink(project);

  return (
    <Link
      href={`/work/${project.slug}`}
      onClick={(event) => {
        event.preventDefault();
        onOpen();
      }}
      className="flex items-center gap-3.5 rounded-xl p-1.5 transition-colors hover:bg-white/[0.04]"
    >
      <ProjectIcon
        project={project}
        color={color}
        className="size-[52px] shrink-0 text-title3 shadow-[inset_0_0_0_.5px_rgba(255,255,255,.14)]"
      />
      <span className="min-w-0 flex-1 leading-tight">
        <span className="block truncate text-subhead font-medium text-ink">
          {project.title}
        </span>
        <span className="mt-0.5 block truncate text-foot text-ink-2">
          {project.tagline}
        </span>
      </span>
      <span className="shrink-0 text-center">
        <span
          role="link"
          tabIndex={0}
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
            window.open(href, "_blank", "noopener,noreferrer");
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              event.stopPropagation();
              window.open(href, "_blank", "noopener,noreferrer");
            }
          }}
          className="block rounded-full bg-white/[0.12] px-5 py-1 text-subhead font-bold text-tint transition-colors hover:bg-white/[0.18]"
        >
          {live ? "Get" : "Code"}
        </span>
        <span className="mt-1 block text-[9px] text-ink-2">Open Source</span>
      </span>
    </Link>
  );
}
