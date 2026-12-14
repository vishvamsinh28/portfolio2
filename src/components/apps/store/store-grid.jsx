"use client";

import { tileColor } from "@/lib/project-colors";
import { AnimatePresence, motion } from "framer-motion";
import { useState } from "react";
import { AppRow, CarouselArrow, SpotCard, StoreHero } from "./store-discover";

/** The Discover page body: hero carousel, spotlight pair, the app list. */
export function StoreDiscoverGrid({ projects, query, onOpenStory }) {
  const [heroIndex, setHeroIndex] = useState(0);
  const [seeAll, setSeeAll] = useState(false);

  const count = projects.length;
  const hero = projects[heroIndex];
  const spotlight = [
    projects[(heroIndex + 1) % count],
    projects[(heroIndex + 2) % count],
  ];

  const matches = projects.filter((project) => {
    if (!query) return true;
    const haystack =
      `${project.title} ${project.category} ${project.technologies.join(" ")}`.toLowerCase();
    return haystack.includes(query.toLowerCase());
  });
  const rows = seeAll || query ? matches : matches.slice(0, 3);

  return (
    <div className="scroll-area min-w-0 flex-1 overflow-y-auto">
      <div className="mx-auto max-w-[1160px] px-12 pb-16 pt-8">
        <h1 className="text-[40px] font-bold tracking-[-0.02em]">Discover</h1>

        <div className="relative mt-7">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={hero.slug}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.22 }}
            >
              <StoreHero
                project={hero}
                color={tileColor(heroIndex)}
                onOpen={() => onOpenStory(hero)}
              />
            </motion.div>
          </AnimatePresence>
          <CarouselArrow
            dir="left"
            onClick={() => setHeroIndex((heroIndex - 1 + count) % count)}
          />
          <CarouselArrow
            dir="right"
            onClick={() => setHeroIndex((heroIndex + 1) % count)}
          />
        </div>

        <div className="mt-7 grid grid-cols-2 gap-7">
          {spotlight.map((project) => (
            <SpotCard
              key={project.slug}
              project={project}
              color={tileColor(projects.indexOf(project))}
              onOpen={() => onOpenStory(project)}
            />
          ))}
        </div>

        <div className="mt-11 flex items-baseline justify-between border-t border-white/[0.08] pt-6">
          <h2 className="text-[26px] font-bold tracking-[-0.02em]">
            Apps and Games We Love Right Now
          </h2>
          <button
            type="button"
            onClick={() => setSeeAll((state) => !state)}
            className="text-subhead text-tint transition-opacity hover:opacity-75"
          >
            {seeAll ? "Show Less" : "See All"}
          </button>
        </div>

        {matches.length === 0 ? (
          <p className="mt-6 rounded-2xl bg-[#1c1c1e] p-8 text-center text-subhead text-ink-2">
            No apps match “{query}”.
          </p>
        ) : (
          <div className="mt-5 grid grid-cols-3 gap-x-10 gap-y-6">
            {rows.map((project) => (
              <AppRow
                key={project.slug}
                project={project}
                color={tileColor(projects.indexOf(project))}
                onOpen={() => onOpenStory(project)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
