"use client";

import { ProjectIcon } from "@/components/apps/project-icon";
import { DATA } from "@/data/resume";
import { motion } from "framer-motion";
import Image from "next/image";

/** A project's product page in the store window. */
export function StoreStory({ project, color, onClose }) {
  const site = project.links.find((link) => link.type === "website");
  const source = project.links.find((link) => link.type === "github");

  return (
    <motion.div
      initial={{ opacity: 0, x: 32 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 32, transition: { duration: 0.14 } }}
      transition={{ duration: 0.24, ease: [0, 0, 0, 1] }}
      className="scroll-area absolute inset-0 z-20 overflow-y-auto bg-[#272727]"
    >
      <div className="mx-auto max-w-[1280px] px-8 pb-16 pt-3">
        <button
          type="button"
          onClick={onClose}
          aria-label="Back"
          className="flex h-8 w-10 items-center justify-center rounded-[4px] text-ink hover:bg-white/[0.06]"
        >
          <svg viewBox="0 0 16 16" className="size-4 fill-none stroke-current" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14 8H2.500M7 3.500 2.500 8 7 12.500" />
          </svg>
        </button>

        <div className="mt-3 flex items-start gap-4">
          {/* Summary card */}
          <aside className="sticky top-3 w-[300px] shrink-0 rounded-lg bg-white/[0.05] p-6 text-center shadow-[inset_0_0_0_1px_rgba(255,255,255,.06)]">
            <ProjectIcon project={project} color={color} className="mx-auto size-32 text-[52px] shadow-[0_10px_28px_rgba(0,0,0,.4)]" />
            <h1 className="mt-5 text-[24px] font-semibold leading-8">{project.title}</h1>
            <p className="mt-1 text-[14px] text-tint">{DATA.name}</p>

            <dl className="mt-5 flex divide-x divide-white/[0.08] text-center">
              <div className="flex-1">
                <dd className="text-[16px] font-semibold">{project.technologies.length}</dd>
                <dt className="text-[12px] text-ink-2">Technologies</dt>
              </div>
              <div className="flex-1">
                <dd className="truncate px-1 text-[16px] font-semibold">{project.category}</dd>
                <dt className="text-[12px] text-ink-2">Category</dt>
              </div>
            </dl>

            {(site ?? source) && (
              <a
                href={(site ?? source).href}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-6 flex h-10 items-center justify-center rounded-[4px] bg-tint text-[14px] font-semibold text-on-tint transition-colors hover:bg-tint/90"
              >
                {site ? "Open" : "View code"}
              </a>
            )}
            {site && source && (
              <a
                href={source.href}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 flex h-8 items-center justify-center rounded-[4px] border border-white/[0.09] bg-white/[0.06] text-[13px] transition-colors hover:bg-white/[0.09]"
              >
                View code
              </a>
            )}
            <p className="mt-4 text-[12px] text-ink-2">Free · Open source</p>
          </aside>

          <div className="min-w-0 flex-1 space-y-4">
            <Section title="Screenshots">
              <div className="relative aspect-[16/9] overflow-hidden rounded-md bg-black/20">
                <Image src={project.image} alt={`${project.title} screenshot`} fill sizes="900px" className="object-cover object-top" />
              </div>
            </Section>

            <Section title="Description">
              <p className="text-[14px] font-semibold">{project.tagline}</p>
              <p className="mt-2 max-w-[780px] text-[14px] leading-[22px] text-ink/85">{project.description}</p>
            </Section>

            <Section title="Built with">
              <ul className="flex flex-wrap gap-1.5">
                {project.technologies.map((technology) => (
                  <li key={technology} className="rounded-[4px] border border-white/[0.08] bg-white/[0.05] px-3 py-1 text-[13px] text-ink/90">
                    {technology}
                  </li>
                ))}
              </ul>
            </Section>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

function Section({ title, children }) {
  return (
    <section className="rounded-lg bg-white/[0.05] p-5 shadow-[inset_0_0_0_1px_rgba(255,255,255,.06)]">
      <h2 className="mb-4 text-[16px] font-semibold">{title}</h2>
      {children}
    </section>
  );
}
