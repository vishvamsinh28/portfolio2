import { PlayDetail } from "@/components/apps/store/play-detail";
import { StoreWindow } from "@/components/apps/projects-board";
import { DATA } from "@/data/resume";
import { tileColor } from "@/lib/project-colors";
import { notFound } from "next/navigation";

const getProject = (slug) =>
  DATA.projects.find((project) => project.slug === slug) ?? null;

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

  const color = tileColor(DATA.projects.indexOf(project));

  return (
    <>
      {/* The desktop opens the store window on this project's page. */}
      <StoreWindow projects={DATA.projects} initialSlug={project.slug} />
      <PlayDetail project={project} color={color} />
    </>
  );
}
