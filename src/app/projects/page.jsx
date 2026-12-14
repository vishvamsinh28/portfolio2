import { ProjectsBoard } from "@/components/apps/projects-board";
import { DATA } from "@/data/resume";

export const metadata = {
  title: "Projects",
  description: "Full-stack apps, developer tools and side projects.",
};

export default function ProjectsPage() {
  return (
    <>
      <ProjectsBoard projects={DATA.projects} />
    </>
  );
}
