"use client";

import { ProjectIcon } from "@/components/apps/project-icon";
import { Icons } from "@/components/icons";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { isLive, primaryLink, ZOOM_RIGHT } from "./store-utils";

/** The Mac store's full-window project story. */
export function StoreStory({ project, color, onClose }) {
  const live = isLive(project);
  const href = primaryLink(project);

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.98 }}
      transition={{ duration: 0.2 }}
      className="absolute inset-0 z-20 flex bg-[#101012]"
    >
      <div className="relative w-[46%] shrink-0 overflow-hidden">
        <Image
          src={project.image}
          alt=""
          fill
          sizes="46vw"
          className={cn(
            "object-cover",
            ZOOM_RIGHT.has(project.slug) ? "object-right-top" : "object-top",
          )}
        />
        <span
          aria-hidden
          className="absolute inset-0"
          style={{
            background: `linear-gradient(180deg, ${color}d9 0%, ${color}66 38%, rgba(8,8,10,.92) 100%)`,
          }}
        />

        <div className="absolute left-10 top-16 max-w-[400px]">
          <p className="text-foot font-semibold uppercase tracking-[0.08em] text-white/75">
            Apps we love
          </p>
          <h2 className="mt-2.5 text-[38px] font-bold leading-[1.1] tracking-[-0.02em] text-white">
            {project.tagline}
          </h2>
        </div>

        <div className="absolute inset-x-8 bottom-8 flex items-center gap-3.5 rounded-2xl bg-black/25 p-4 shadow-[inset_0_0_0_.5px_rgba(255,255,255,.12)] backdrop-blur-xl">
          <ProjectIcon
            project={project}
            color={color}
            className="size-12 shrink-0 text-headline"
          />
          <span className="min-w-0 flex-1 leading-tight">
            <span className="block truncate text-headline text-white">
              {project.title}
            </span>
            <span className="mt-0.5 block text-foot text-white/70">
              {project.category}
            </span>
          </span>
          <Link
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="shrink-0 rounded-full bg-white px-5 py-1.5 text-subhead font-bold text-tint transition-transform hover:scale-[1.04]"
          >
            {live ? "Get" : "Code"}
          </Link>
        </div>
      </div>

      <div className="scroll-area min-w-0 flex-1 overflow-y-auto">
        <div className="mx-auto max-w-[660px] px-12 py-24">
          <p className="text-[17px] leading-[1.8] text-ink-2">
            <strong className="font-semibold text-ink">
              {project.title}.
            </strong>{" "}
            {project.description}
          </p>
          <p className="mt-7 text-[17px] leading-[1.8] text-ink-2">
            <strong className="font-semibold text-ink">Under the hood:</strong>{" "}
            {project.technologies.join(" · ")}.
          </p>

          <div className="mt-9 flex flex-wrap gap-2">
            {project.links.map(({ type, href: url }) => {
              const Icon = type === "github" ? Icons.github : Icons.globe;
              return (
                <Link
                  key={url}
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-full bg-tint px-4 py-2 text-[13px] font-medium text-white transition-transform hover:scale-[1.03]"
                >
                  <Icon className="size-3.5" />
                  {type === "github" ? "Source" : "Live site"}
                </Link>
              );
            })}
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={onClose}
        aria-label="Close story"
        className="absolute right-5 top-5 z-10 flex size-10 items-center justify-center rounded-full bg-[#28282b]/90 text-white backdrop-blur-xl transition-colors hover:bg-[#38383c]"
      >
        <svg
          viewBox="0 0 14 14"
          className="size-3.5 fill-none stroke-current"
          strokeWidth="2"
          strokeLinecap="round"
        >
          <path d="M2 2l10 10M12 2 2 12" />
        </svg>
      </button>
    </motion.div>
  );
}
