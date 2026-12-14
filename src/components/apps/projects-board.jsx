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
import { AppWindow } from "@/components/os/window";
import { tileColor } from "@/lib/project-colors";
import { cn } from "@/lib/utils";
import { AnimatePresence } from "framer-motion";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

/**
 * Projects as a store app. Phones get a card feed behind Material
 * segmented buttons; the desktop gets a Windows store-style window. The route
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
        <div className="mx-auto mb-6 flex max-w-[320px] overflow-hidden rounded-full border border-[#8e9099]">
          {[
            { key: "projects", label: "Projects" },
            { key: "arcade", label: "Arcade" },
          ].map(({ key, label }, index) => (
            <button
              key={key}
              type="button"
              onClick={() => selectTab(key)}
              aria-pressed={tab === key}
              className={cn(
                "flex h-10 flex-1 items-center justify-center gap-2 text-subhead font-medium transition-colors",
                index > 0 && "border-l border-[#8e9099]",
                tab === key ? "bg-[#3e4759] text-[#dae2f9]" : "text-ink",
              )}
            >
              {tab === key && (
                <svg viewBox="0 0 24 24" aria-hidden className="size-[18px] fill-current">
                  <path d="m9.5 16.2-4.2-4.2-1.4 1.4 5.6 5.6 12-12-1.4-1.4z" />
                </svg>
              )}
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

      <StoreWindow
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
/* The desktop store window.                                         */
/* ---------------------------------------------------------------- */

/**
 * Also mounted by /work/[slug] on desktop with `initialSlug`, so a deep
 * link (or a phone layout resized up) lands in the store with the story
 * open. Opening and closing stories rewrites the URL (/work/… ↔
 * /projects) so a refresh always lands where the screen already is.
 */
export function StoreWindow({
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
    <AppWindow
      title={view === "arcade" ? "Arcade" : "Projects"}
      icon={view === "arcade" ? "arcade" : "projects"}
    >
      <StoreSidebar
        query={query}
        setQuery={setQuery}
        view={view}
        setView={selectView}
      />

      {/* The content layer: a lighter Mica sheet with a rounded corner. */}
      <div className="relative flex min-w-0 flex-1 overflow-hidden rounded-tl-lg border-l border-t border-white/[0.06] bg-[#272727]">
      {view === "arcade" ? (
        <div className="scroll-area min-w-0 flex-1 overflow-y-auto">
          <div className="mx-auto max-w-[1160px] px-12 pb-16 pt-8">
            <h1 className="text-[28px] font-semibold leading-9">Arcade</h1>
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
    </AppWindow>
  );
}
