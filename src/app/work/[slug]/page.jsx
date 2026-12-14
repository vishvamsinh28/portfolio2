import { ProjectIcon } from "@/components/apps/project-icon";
import { StoreWindow } from "@/components/apps/projects-board";
import { Icons } from "@/components/icons";
import { DATA } from "@/data/resume";
import { tileColor } from "@/lib/project-colors";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";

const getProject = (slug) =>
  DATA.projects.find((project) => project.slug === slug) ?? null;

const isLive = (project) =>
  project.links.some((link) => link.type === "website");

export function generateStaticParams() {
  return DATA.projects.map((project) => ({ slug: project.slug }));
}

export function generateMetadata({ params }) {
  const project = getProject(params.slug);
  if (!project) return {};

  return {
    title: project.title,
    description: project.description,
    openGraph: {
      title: project.title,
      description: project.description,
      type: "article",
      url: `${DATA.url}/work/${project.slug}`,
      images: [{ url: `${DATA.url}${project.image}` }],
    },
  };
}

export default function WorkPage({ params }) {
  const project = getProject(params.slug);
  if (!project) notFound();

  const live = isLive(project);
  const color = tileColor(DATA.projects.indexOf(project));
  const site = project.links.find((link) => link.type === "website");
  const source = project.links.find((link) => link.type === "github");

  return (
    <div className="mx-auto w-full max-w-5xl">
      {/* The desktop opens the store window with this story instead. */}
      <StoreWindow projects={DATA.projects} initialSlug={project.slug} />

      <div className="gap-8 lg:hidden">
        {/* The story: artwork, title band, app row — flush to the top on phones. */}
        <div className="-mx-5 -mt-[68px] overflow-hidden sm:-mx-8 lg:sticky lg:top-24 lg:mx-0 lg:mt-0 lg:self-start lg:rounded-[28px] lg:shadow-[0_24px_60px_-24px_rgba(0,0,0,.8)]">
          <div className="relative h-[380px] overflow-hidden sm:h-[420px]">
            <Image
              src={project.image}
              alt={project.title}
              fill
              sizes="(max-width: 1024px) 100vw, 560px"
              className="scale-[1.4] object-cover object-top"
            />
            <span
              aria-hidden
              className="absolute inset-0"
              style={{
                background: `linear-gradient(180deg, rgba(0,0,0,.3) 0%, transparent 30%, ${color}00 52%, ${color} 100%)`,
              }}
            />
            <Link
              href="/projects"
              aria-label="Close"
              className="absolute right-4 top-5 flex size-9 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur transition-transform active:scale-90 lg:top-4"
            >
              <svg
                viewBox="0 0 14 14"
                className="size-3.5 fill-none stroke-current"
                strokeWidth="2"
                strokeLinecap="round"
              >
                <path d="M2 2l10 10M12 2 2 12" />
              </svg>
            </Link>
          </div>

          {/* title band */}
          <div className="px-5 py-5" style={{ background: color }}>
            <p className="text-foot font-medium text-white/80">
              {project.category}
            </p>
            <h1 className="mt-1 text-[30px] font-medium leading-[36px] text-white">
              {project.tagline}
            </h1>
          </div>

          {/* app row */}
          <div
            className="flex items-center gap-3 px-5 py-4"
            style={{ background: `color-mix(in srgb, ${color} 62%, #000)` }}
          >
            <ProjectIcon
              project={project}
              color={color}
              className="size-11 shrink-0 text-headline"
            />
            <span className="min-w-0 flex-1 leading-tight">
              <span className="block truncate text-subhead font-semibold text-white">
                {project.title}
              </span>
              <span className="block truncate text-foot text-white/75">
                {project.category} · {live ? "Live" : "Source"}
              </span>
            </span>
            <span className="shrink-0 text-center">
              <a
                href={(site ?? source).href}
                target="_blank"
                rel="noopener noreferrer"
                className="block rounded-full bg-white/[0.25] px-5 py-1.5 text-foot font-bold text-white backdrop-blur transition-transform hover:scale-[1.04] active:scale-95"
              >
                {site ? "Open" : "Code"}
              </a>
              <span className="mt-1 block text-[9px] text-white/65">
                Open source
              </span>
            </span>
          </div>
        </div>

        {/* The editorial. */}
        <div className="py-7 lg:py-0">
          <p className="text-body leading-7 text-ink-2 lg:text-white/85 lg:[text-shadow:0_1px_8px_rgba(0,25,70,.3)]">
            <span className="font-semibold text-ink lg:text-white">
              {project.title}
            </span>{" "}
            {project.description}
          </p>

          <h2 className="mt-8 text-subhead font-medium text-tint">
            Built with
          </h2>
          <ul className="mt-3 flex flex-wrap gap-1.5">
            {project.technologies.map((technology) => (
              <li
                key={technology}
                className="rounded-lg border border-[#8e9099]/60 px-3 py-1.5 text-subhead text-ink"
              >
                {technology}
              </li>
            ))}
          </ul>

          <div className="mt-8 flex flex-wrap gap-2">
            {project.links.map(({ type, href }) => {
              const Icon = type === "github" ? Icons.github : Icons.globe;
              return (
                <a
                  key={href}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-10 items-center gap-2 rounded-full bg-tint px-5 text-subhead font-medium text-on-tint transition-opacity active:opacity-80"
                >
                  <Icon className="size-3.5" />
                  {type === "github" ? "Source" : "Live site"}
                </a>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
