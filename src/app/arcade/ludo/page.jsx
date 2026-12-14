import { ProjectsBoard } from "@/components/apps/projects-board";
import { AppShell } from "@/components/os/app-shell";
import { DATA } from "@/data/resume";

export const metadata = {
  title: "Ludo",
  description:
    "Throw four cowrie shells and race four pieces round the board and home. Play at your table or online with friends, right here.",
};

/** Ludo's deep link: the store's Arcade shelf with the game running. */
export default function LudoPage() {
  return (
    <AppShell title="Projects" hideHeader>
      {/* Server-rendered blackout: covers the OS chrome the instant the
          page paints, so a refresh never flashes the homepage before the
          game hydrates. The game mounts above it (z-120). */}
      <div aria-hidden className="fixed inset-0 z-[110] bg-[#1f120a]" />
      <ProjectsBoard
        projects={DATA.projects}
        initialSection="arcade"
        initialGame="ludo"
      />
    </AppShell>
  );
}
