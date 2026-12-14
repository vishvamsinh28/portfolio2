"use client";

import { DATA } from "@/data/resume";
import { motion } from "framer-motion";
import { useState } from "react";

/**
 * Sticky notes on the Windows desktop: a coloured header strip with the
 * note's controls, then the text. Draggable, like the real app's windows;
 * "…" changes the colour and × closes the note until the next visit.
 */
/* Sticky Notes' own colours: [body, header]. "…" steps through them. */
const COLORS = [
  ["#fff7d1", "#fff2ab"],
  ["#e2f1ff", "#cde7ff"],
  ["#e4f9e0", "#cff3c9"],
  ["#ffe4f1", "#ffcce5"],
  ["#f2e6ff", "#e7cfff"],
  ["#e0e0e0", "#cfcfcf"],
];

function Note({ color, style, width, children }) {
  const [shade, setShade] = useState(color);
  const [closed, setClosed] = useState(false);
  const [body, header] = COLORS[shade];

  if (closed) return null;
  return (
    <motion.div
      drag
      dragMomentum={false}
      whileDrag={{ scale: 1.02, zIndex: 40 }}
      style={{ ...style, width, background: body }}
      data-no-menu
      className="pointer-events-auto absolute cursor-grab overflow-hidden rounded-lg shadow-[0_0_0_1px_rgba(0,0,0,.08),0_16px_32px_-8px_rgba(0,0,0,.55)] transition-colors active:cursor-grabbing"
    >
      <div className="flex h-8 items-center justify-end gap-1 px-1 text-black/60 transition-colors" style={{ background: header }}>
        <NoteButton label="Change colour" onClick={() => setShade((shade + 1) % COLORS.length)}>
          <svg viewBox="0 0 12 12" className="size-3 fill-current">
            <circle cx="2" cy="6" r="1" />
            <circle cx="6" cy="6" r="1" />
            <circle cx="10" cy="6" r="1" />
          </svg>
        </NoteButton>
        <NoteButton label="Close note" onClick={() => setClosed(true)}>
          <svg viewBox="0 0 12 12" className="size-2.5 fill-none stroke-current" strokeWidth="1.2">
            <path d="m1 1 10 10M11 1 1 11" />
          </svg>
        </NoteButton>
      </div>
      <div className="px-5 pb-5 pt-3">{children}</div>
    </motion.div>
  );
}

function NoteButton({ label, onClick, children }) {
  return (
    <button
      type="button"
      aria-label={label}
      onPointerDown={(event) => event.stopPropagation()}
      onClick={onClick}
      className="flex size-7 items-center justify-center rounded hover:bg-black/[0.06] active:bg-black/10"
    >
      {children}
    </button>
  );
}

export function DesktopNotes() {
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-12 top-0 z-10 hidden lg:block">
      <Note color={0} width={410} style={{ left: 150, top: 110 }}>
        <p className="text-[20px] font-semibold text-black/85">About me</p>
        <p className="mt-2 text-subhead leading-6 text-black/75">
          Hey, I&apos;m {DATA.nickname} - Software Engineer
        </p>
        <p className="mt-2.5 text-subhead leading-6 text-black/75">{DATA.summary}</p>
      </Note>

      <Note color={1} width={260} style={{ left: 600, top: 170 }}>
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

      <Note color={2} width={290} style={{ left: 330, top: 430 }}>
        <p className="font-mono text-cap1 font-semibold uppercase tracking-[0.12em] text-black/50">
          <span aria-hidden className="mr-1">
            🛠
          </span>
          Stack
        </p>
        <p className="mt-1.5 text-subhead leading-6 text-black/75">{DATA.skills.join(" · ")}</p>
      </Note>
    </div>
  );
}
