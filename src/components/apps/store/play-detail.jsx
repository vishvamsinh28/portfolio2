"use client";

import { ProjectIcon } from "@/components/apps/project-icon";
import { MIcon } from "@/components/os/m-icons";
import { sharePage, useSnackbar } from "@/components/os/snackbar";
import { DATA } from "@/data/resume";
import Image from "next/image";
import Link from "next/link";

/** A project on the phone, laid out as a Play Store app page. */
export function PlayDetail({ project, color }) {
  const site = project.links.find((link) => link.type === "website");
  const source = project.links.find((link) => link.type === "github");
  const stats = [
    { value: project.technologies.length, label: "Technologies" },
    { value: project.category, label: "Category" },
    { value: site ? "Live" : "Source", label: "Open source" },
  ];
  const [snackbar, show] = useSnackbar();

  return (
    <div className="lg:hidden">
      <div className="fixed inset-x-0 top-0 z-40 flex h-[100px] items-end bg-paper px-1 pb-1">
        <Link
          href="/projects"
          aria-label="Back to Projects"
          className="m3-state flex size-12 items-center justify-center rounded-full text-ink"
        >
          <MIcon name="back" />
        </Link>
        <span className="ml-auto flex text-ink-2">
          <Link
            href="/projects?search=1"
            aria-label="Search apps & games"
            className="m3-state flex size-12 items-center justify-center rounded-full"
          >
            <MIcon name="search" className="size-[22px]" />
          </Link>
          <button
            type="button"
            aria-label="Share"
            onClick={() => sharePage({ title: project.title, path: `/work/${project.slug}` }, show)}
            className="m3-state flex size-12 items-center justify-center rounded-full"
          >
            <MIcon name="more" className="size-[22px]" />
          </button>
        </span>
      </div>

      <div className="screen-enter px-1 pb-10 pt-10">
        <div className="flex items-center gap-5">
          <ProjectIcon project={project} color={color} className="size-[72px] shrink-0 text-[30px]" />
          <div className="min-w-0">
            <h1 className="text-[24px] font-normal leading-7">{project.title}</h1>
            <p className="mt-1 text-subhead font-medium text-tint">{DATA.name}</p>
            <p className="text-cap1 text-ink-2">Contains no ads</p>
          </div>
        </div>

        <dl className="mt-6 flex divide-x divide-line">
          {stats.map(({ value, label }) => (
            <div key={label} className="min-w-0 flex-1 px-2 text-center">
              <dd className="truncate text-subhead font-medium text-ink">{value}</dd>
              <dt className="mt-0.5 truncate text-cap1 text-ink-2">{label}</dt>
            </div>
          ))}
        </dl>

        <div className="mt-6 flex gap-2">
          {source && (
            <a
              href={source.href}
              target="_blank"
              rel="noopener noreferrer"
              className="m3-state flex h-10 flex-1 items-center justify-center rounded-full border border-[#8e9099] text-subhead font-medium text-tint"
            >
              Source
            </a>
          )}
          {site && (
            <a
              href={site.href}
              target="_blank"
              rel="noopener noreferrer"
              className="flex h-10 flex-1 items-center justify-center rounded-full bg-tint text-subhead font-medium text-on-tint transition-opacity active:opacity-80"
            >
              Open
            </a>
          )}
        </div>

        <div className="relative mt-6 aspect-[16/10] overflow-hidden rounded-xl bg-surface-2">
          <Image src={project.image} alt={`${project.title} screenshot`} fill sizes="100vw" className="object-cover object-top" />
        </div>

        <h2 className="flex items-center justify-between pt-7 text-[18px] font-medium">
          About this app
          <MIcon name="forward" className="size-5 text-ink-2" />
        </h2>
        <p className="mt-3 text-subhead font-medium text-ink">{project.tagline}</p>
        <p className="mt-2 text-subhead leading-[21px] text-ink-2">{project.description}</p>

        <ul className="mt-5 flex flex-wrap gap-2">
          {project.technologies.map((technology) => (
            <li key={technology} className="rounded-full border border-line px-3 py-1.5 text-cap1 font-medium text-ink-2">
              {technology}
            </li>
          ))}
        </ul>
      </div>
      {snackbar}
    </div>
  );
}
