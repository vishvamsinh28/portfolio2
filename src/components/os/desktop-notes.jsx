"use client";

import { DATA } from "@/data/resume";
import { motion } from "framer-motion";

/**
 * Stickies carry the whole story on the Mac desktop. Draggable, tilted,
 * classic pastel — like someone actually left notes to themselves.
 */
const SHADOW = "shadow-[0_18px_40px_-16px_rgba(0,0,0,.7)]";

function Note({ color, style, width, children }) {
  return (
    <motion.div
      drag
      dragMomentum={false}
      whileDrag={{ scale: 1.04, zIndex: 40 }}
      style={{ ...style, width, background: color }}
      className={`pointer-events-auto absolute cursor-grab active:cursor-grabbing ${SHADOW}`}
    >
      <div className="h-5 w-full bg-black/[0.08]" />
      <div className="px-5 pb-5 pt-3.5">{children}</div>
    </motion.div>
  );
}

export function DesktopNotes() {
  return (
    <div className="pointer-events-none fixed inset-0 z-10 hidden lg:block">
      <Note
        color="#fdf19b"
        width={410}
        style={{ left: 90, top: 150, rotate: -1.5 }}
      >
        <p className="text-[20px] font-bold text-black/80">About me</p>
        <p className="mt-2 text-subhead leading-6 text-black/75">
          Hey, I&apos;m {DATA.nickname} - Software Engineer
        </p>
        <p className="mt-2.5 text-subhead leading-6 text-black/75">
          {DATA.summary}
        </p>
      </Note>

      <Note
        color="#cbe2ff"
        width={260}
        style={{ left: 640, top: 215, rotate: 2 }}
      >
        <p className="font-mono text-cap1 font-semibold uppercase tracking-[0.12em] text-black/50">
          <span aria-hidden className="mr-1">
            🔭
          </span>
          Exploring
        </p>
        <p className="mt-1.5 text-subhead leading-6 text-black/75">
          AI, agentic workflows, and product ideas that solve real problems.
        </p>
      </Note>

      <Note
        color="#d7f2c0"
        width={290}
        style={{ left: 290, top: 465, rotate: -2 }}
      >
        <p className="font-mono text-cap1 font-semibold uppercase tracking-[0.12em] text-black/50">
          <span aria-hidden className="mr-1">
            🛠
          </span>
          Stack
        </p>
        <p className="mt-1.5 text-subhead leading-6 text-black/75">
          {DATA.skills.join(" · ")}
        </p>
      </Note>
    </div>
  );
}
