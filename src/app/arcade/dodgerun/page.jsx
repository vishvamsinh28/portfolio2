import { ProjectsBoard } from "@/components/apps/projects-board";
import { AppShell } from "@/components/os/app-shell";
import { DATA } from "@/data/resume";

export const metadata = {
  title: "DodgeRun",
  description:
    "A pixel-art endless runner, playable right here. Hold left or right, dodge everything, race the bots.",
};

/** Dodgerun's deep link: the store's Arcade shelf with the game running. */
export default function DodgerunPage() {
  return (
    <AppShell title="Projects" hideHeader>
      {/* Server-rendered blackout: covers the OS chrome the instant the
          page paints, so a refresh never flashes the homepage before the
          game hydrates. The game mounts above it (z-120). */}
      <div aria-hidden className="fixed inset-0 z-[110] bg-[#090b1c]" />
      <ProjectsBoard
        projects={DATA.projects}
        initialSection="arcade"
        initialGame="dodgerun"
      />
    </AppShell>
  );
}
