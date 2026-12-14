import { ProjectsBoard } from "@/components/apps/projects-board";
import { AppShell } from "@/components/os/app-shell";
import { DATA } from "@/data/resume";

export const metadata = {
  title: "Projects",
  description: "Full-stack apps, developer tools and side projects.",
};

export default function ProjectsPage() {
  return (
    <AppShell title="Projects" hideHeader>
      <ProjectsBoard projects={DATA.projects} />
    </AppShell>
  );
}
