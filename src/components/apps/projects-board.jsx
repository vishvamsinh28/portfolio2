"use client";

import {
  LudoBanner,
  LudoCard,
  LudoGame,
} from "@/components/arcade/ludo/ludo-game";
import {
  DodgerunBanner,
  DodgerunCard,
  DodgerunGame,
} from "@/components/arcade/dodgerun/dodgerun-game";
import {
  RoguefireBanner,
  RoguefireCard,
  RoguefireGame,
} from "@/components/arcade/roguefire/roguefire-game";
import { HeroCard } from "@/components/apps/store/hero-card";
import { StoreDiscoverGrid } from "@/components/apps/store/store-grid";
import { StoreSidebar } from "@/components/apps/store/store-sidebar";
import { StoreStory } from "@/components/apps/store/store-story";
import { ArcadeBanner, ArcadeCard, TapTapGame } from "@/components/arcade/taptap/taptap-game";
import { useFullscreenApp } from "@/components/os/use-fullscreen-app";
import { tileColor } from "@/lib/project-colors";
import { cn } from "@/lib/utils";
import { AnimatePresence } from "framer-motion";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

/**
 * Projects as the App Store. Phones get the Today tab behind a
 * Projects/Arcade switch; the Mac gets the real store window. The route
 * is the single source of truth — /projects, /arcade and /arcade/<game>
 * are real pages, every switch is a navigation, and refresh/back just
 * work.
 */
export function ProjectsBoard({
  projects,
  initialSection = "projects", // projects | arcade
  initialGame = null, // "taptap" | "dodgerun" | "ludo" — the overlay game running
}) {
  const router = useRouter();

  const tab = initialSection === "arcade" ? "arcade" : "projects";
  const selectTab = (key) =>
    router.push(key === "arcade" ? "/arcade" : "/projects");
  const openGame = (game) => router.push(`/arcade/${game}`);
  const closeArcade = () => router.push("/arcade");

  // Instant tab feel: warm the sibling routes' cache up front.
  useEffect(() => {
    for (const path of [
      "/projects",
      "/arcade",
      "/arcade/roguefire",
      "/arcade/ludo",
      "/arcade/dodgerun",
      "/arcade/taptap",
    ]) {
      router.prefetch(path);
    }
  }, [router]);

  return (
    <>
      {/* Phones get the Today stack behind a Projects/Arcade switch. */}
      <div className="lg:hidden">
        <div className="mx-auto mb-6 flex max-w-[300px] rounded-full bg-white/[0.08] p-1">
          {[
            { key: "projects", label: "Projects" },
            { key: "arcade", label: "Arcade" },
          ].map(({ key, label }) => (
            <button
              key={key}
              type="button"
              onClick={() => selectTab(key)}
              className={cn(
                "flex-1 rounded-full py-1.5 text-subhead font-semibold transition-colors",
                tab === key
                  ? "bg-white text-black"
                  : "text-ink/75 hover:text-ink",
              )}
            >
              {label}
            </button>
          ))}
        </div>

        {tab === "arcade" ? (
          <div className="space-y-6">
            <RoguefireCard onPlay={() => openGame("roguefire")} />
            <LudoCard onPlay={() => openGame("ludo")} />
            <DodgerunCard onPlay={() => openGame("dodgerun")} />
            <ArcadeCard onPlay={() => openGame("taptap")} />
          </div>
        ) : (
          <div className="space-y-6">
            {projects.map((project, index) => (
              <HeroCard
                key={project.slug}
                project={project}
                color={tileColor(index)}
                tall={index === 0}
              />
            ))}
          </div>
        )}
      </div>

      <MacAppStore
        projects={projects}
        onGame={openGame}
        view={tab === "arcade" ? "arcade" : "discover"}
      />

      <AnimatePresence>
        {initialGame === "roguefire" && <RoguefireGame onClose={closeArcade} />}
        {initialGame === "taptap" && <TapTapGame onClose={closeArcade} />}
        {initialGame === "dodgerun" && <DodgerunGame onClose={closeArcade} />}
        {initialGame === "ludo" && <LudoGame onClose={closeArcade} />}
      </AnimatePresence>
    </>
  );
}

/* ---------------------------------------------------------------- */
/* The Mac store window.                                             */
/* ---------------------------------------------------------------- */

/**
 * Also mounted by /work/[slug] on desktop with `initialSlug`, so a deep
 * link (or a phone layout resized up) lands in the store with the story
 * open. Opening and closing stories rewrites the URL (/work/… ↔
 * /projects) so a refresh always lands where the screen already is.
 */
export function MacAppStore({
  projects,
  initialSlug,
  onGame,
  view = "discover", // discover | arcade — decided by the route
}) {
  const router = useRouter();
  const [open, setOpen] = useState(
    () => projects.find((project) => project.slug === initialSlug) ?? null,
  );
  const [query, setQuery] = useState("");

  // Sections and games are routes; standalone mounts (/work/[slug]) just
  // navigate like everything else.
  const openGame = onGame ?? ((game) => router.push(`/arcade/${game}`));
  const selectView = (key) =>
    router.push(key === "arcade" ? "/arcade" : "/projects");

  const openStory = (project) => {
    setOpen(project);
    window.history.replaceState(null, "", `/work/${project.slug}`);
  };
  const closeStory = () => {
    setOpen(null);
    window.history.replaceState(null, "", "/projects");
  };

  useFullscreenApp();

  // Escape closes an open story — but only when the store is the thing on
  // screen; the phone layout keeps this component mounted (display:none).
  useEffect(() => {
    if (!open) return;
    const onKey = (event) => {
      if (event.key !== "Escape") return;
      if (!window.matchMedia("(min-width: 1024px)").matches) return;
      setOpen(null);
      window.history.replaceState(null, "", "/projects");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div className="fixed inset-0 z-[60] hidden bg-[#161618] lg:flex">
      <StoreSidebar
        query={query}
        setQuery={setQuery}
        onClose={() => router.push("/")}
        view={view}
        setView={selectView}
      />

      {view === "arcade" ? (
        <div className="scroll-area min-w-0 flex-1 overflow-y-auto">
          <div className="mx-auto max-w-[1160px] px-12 pb-16 pt-8">
            <h1 className="text-[40px] font-bold tracking-[-0.02em]">Arcade</h1>
            <p className="mt-2 text-subhead text-ink-2">
              Built for this site. No ads, no installs. Best scores live in
              your browser.
            </p>
            <div className="mt-7 space-y-5">
              <RoguefireBanner onPlay={() => openGame("roguefire")} />
              <LudoBanner onPlay={() => openGame("ludo")} />
              <DodgerunBanner onPlay={() => openGame("dodgerun")} />
              <ArcadeBanner onPlay={() => openGame("taptap")} />
            </div>
          </div>
        </div>
      ) : (
        <StoreDiscoverGrid
          projects={projects}
          query={query}
          onOpenStory={openStory}
        />
      )}

      {/* initial={false}: a story open on first paint (deep link) renders
          settled instead of fading in over the Discover page. */}
      <AnimatePresence initial={false}>
        {open && (
          <StoreStory
            project={open}
            color={tileColor(projects.indexOf(open))}
            onClose={closeStory}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
