import { ProjectsBoard } from "@/components/apps/projects-board";
import { AppShell } from "@/components/os/app-shell";
import { DATA } from "@/data/resume";

export const metadata = {
  title: "Arcade",
  description:
    "Built for this site: RogueFire's pixel run-and-gun campaign, Ludo's cowrie-shell board game, DodgeRun's pixel sprint and TapTap's endless climb, playable right here.",
};

/** The games shelf: the store opened on its Arcade section. */
export default function ArcadePage() {
  return (
    <AppShell title="Projects" hideHeader>
      <ProjectsBoard projects={DATA.projects} initialSection="arcade" />
    </AppShell>
  );
}
