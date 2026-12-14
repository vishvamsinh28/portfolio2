"use client";

import { ProjectIcon } from "@/components/apps/project-icon";
import { cn } from "@/lib/utils";
import Image from "next/image";
import Link from "next/link";
import { isLive } from "./store-utils";

/** The phone Today card: artwork pushed back into a tinted scene. */
export function HeroCard({ project, color, tall = false }) {
  const live = isLive(project);

  return (
    <Link
      href={`/work/${project.slug}`}
      className="block overflow-hidden rounded-[28px] shadow-[0_20px_50px_-20px_rgba(0,0,0,.8)] transition-transform duration-200 hover:-translate-y-1 active:scale-[0.99]"
    >
      <div
        className={cn(
          "relative overflow-hidden",
          tall ? "h-[440px] sm:h-[400px]" : "h-[400px]",
        )}
      >
        <Image
          src={project.image}
          alt=""
          fill
          sizes="(max-width: 1024px) 100vw, 720px"
          className="scale-[1.4] object-cover object-top"
        />
        <span
          aria-hidden
          className="absolute inset-0"
          style={{
            background: `linear-gradient(180deg, ${color}b8 0%, ${color}59 34%, rgba(8,8,10,.82) 100%)`,
          }}
        />

        <span className="absolute left-0 top-0 rounded-br-2xl bg-[#2f7ff7] px-4 py-2 text-foot font-bold uppercase tracking-wide text-white">
          {live ? "Now available" : "Open source"}
        </span>

        <span className="absolute inset-x-0 bottom-0 p-5 pb-4">
          <span className="block text-foot font-semibold uppercase tracking-wide text-white/75">
            {project.category}
          </span>
          <span className="mt-1 block text-[30px] font-bold leading-[34px] tracking-[-0.02em] text-white">
            {project.title}
          </span>
          <span className="mt-1.5 block text-subhead text-white/85">
            {project.tagline}
          </span>
        </span>
      </div>

      {/* The band, tinted from the artwork. */}
      <span
        className="flex items-center gap-3 p-3.5"
        style={{ background: `color-mix(in srgb, ${color} 26%, #131315)` }}
      >
        <ProjectIcon
          project={project}
          color={color}
          className="size-9 shrink-0 text-subhead"
        />
        <span className="min-w-0 flex-1 leading-tight">
          <span className="block truncate text-subhead font-semibold text-white">
            {project.title}
          </span>
          <span className="block truncate text-foot text-white/70">
            {project.category} · {live ? "Live" : "Source"}
          </span>
        </span>
        <span className="shrink-0 text-center">
          <span className="block rounded-full bg-white/[0.22] px-5 py-1.5 text-foot font-bold text-white backdrop-blur">
            VIEW
          </span>
          <span className="mt-1 block text-[9px] text-white/60">
            Open source
          </span>
        </span>
      </span>
    </Link>
  );
}
