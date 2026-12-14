import { ProjectsBoard } from "@/components/apps/projects-board";
import { AppShell } from "@/components/os/app-shell";
import { DATA } from "@/data/resume";

export const metadata = {
  title: "RogueFire",
  description:
    "A pixel-art run-and-gun, playable right here: a 30-mission campaign, endless runs, online co-op with room codes and 5-minute Warzone team battles.",
};

/** RogueFire's deep link: the store's Arcade shelf with the game running. */
export default function RoguefirePage() {
  return (
    <AppShell title="Projects" hideHeader>
      {/* Server-rendered blackout: covers the OS chrome the instant the
          page paints, so a refresh never flashes the homepage before the
          game hydrates. The game mounts above it (z-120). */}
      <div aria-hidden className="fixed inset-0 z-[110] bg-[#05060a]" />
      <ProjectsBoard projects={DATA.projects} initialSection="arcade" initialGame="roguefire" />
    </AppShell>
  );
}
