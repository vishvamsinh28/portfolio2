import { ProjectsBoard } from "@/components/apps/projects-board";
import { AppShell } from "@/components/os/app-shell";
import { DATA } from "@/data/resume";

export const metadata = {
  title: "TapTap",
  description:
    "An endless climb, playable right here. Tap left or right, dodge the ledges.",
};

/** TapTap's deep link: the store's Arcade shelf with the game running. */
export default function TapTapPage() {
  return (
    <AppShell title="Projects" hideHeader>
      {/* Server-rendered blackout: covers the OS chrome the instant the
          page paints, so a refresh never flashes the homepage before the
          game hydrates. The game mounts above it (z-120). */}
      <div aria-hidden className="fixed inset-0 z-[110] bg-[#05060f]" />
      <ProjectsBoard
        projects={DATA.projects}
        initialSection="arcade"
        initialGame="taptap"
      />
    </AppShell>
  );
}
