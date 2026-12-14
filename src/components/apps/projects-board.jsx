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
import { PlayStore } from "@/components/apps/store/play-store";
import { StoreHome, StoreResults } from "@/components/apps/store/store-grid";
import { StoreSidebar } from "@/components/apps/store/store-sidebar";
import { StoreStory } from "@/components/apps/store/store-story";
import { ArcadeBanner, ArcadeCard, TapTapGame } from "@/components/arcade/taptap/taptap-game";
import { AppWindow } from "@/components/os/window";
import { tileColor } from "@/lib/project-colors";
import { DATA } from "@/data/resume";
import { AnimatePresence } from "framer-motion";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

/**
 * Projects as a store app: the Play Store on phones, the Microsoft Store
 * in a window on the desktop. The route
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
      <PlayStore
        projects={projects}
        section={tab}
        onSection={selectTab}
        games={
          <>
            <RoguefireCard onPlay={() => openGame("roguefire")} />
            <LudoCard onPlay={() => openGame("ludo")} />
            <DodgerunCard onPlay={() => openGame("dodgerun")} />
            <ArcadeCard onPlay={() => openGame("taptap")} />
          </>
        }
      />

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
      title="Projects"
      icon="projects"
      barClassName="relative h-10"
      bar={
        <>
          <span className="ml-3 text-[12px] text-white/90">Projects</span>
          <label className="absolute left-1/2 top-1 flex h-8 w-[min(460px,38%)] -translate-x-1/2 items-center gap-2 rounded-full border border-white/[0.08] bg-white/[0.06] pl-4 pr-3 focus-within:border-tint focus-within:bg-[#1c1c1c]">
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search apps, games and more"
              className="w-full bg-transparent text-[13px] text-ink outline-none placeholder:text-ink-2"
            />
            <svg viewBox="0 0 16 16" className="size-3.5 shrink-0 fill-none stroke-ink-2" strokeWidth="1.500" strokeLinecap="round">
              <circle cx="7" cy="7" r="4.500" />
              <path d="m10.500 10.500 3 3" />
            </svg>
          </label>
          <span className="flex-1" />
          <Image
            src={DATA.avatarUrl}
            alt=""
            width={48}
            height={48}
            className="mr-3 size-6 rounded-full object-cover"
          />
        </>
      }
    >
      <StoreSidebar
        view={query ? null : view}
        setView={(key) => {
          setQuery("");
          setOpen(null);
          selectView(key);
        }}
      />

      {/* The content layer: a lighter Mica sheet with a rounded corner. */}
      <div className="relative flex min-w-0 flex-1 overflow-hidden rounded-tl-lg border-l border-t border-white/[0.06] bg-[#272727]">
      {query ? (
        <StoreResults projects={projects} query={query} onOpenStory={openStory} />
      ) : view === "arcade" ? (
        <div className="doc-in scroll-area min-w-0 flex-1 overflow-y-auto">
          <div className="mx-auto max-w-[1280px] px-8 pb-16 pt-6">
            <h1 className="text-[28px] font-semibold leading-9">Gaming</h1>
            <p className="mt-2 text-[14px] text-ink-2">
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
        <StoreHome projects={projects} onOpenStory={openStory} />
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
