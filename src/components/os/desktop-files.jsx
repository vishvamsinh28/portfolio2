"use client";

import { TitleBar } from "@/components/os/window";
import { AnimatePresence, motion } from "framer-motion";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";

/**
 * Loose files on the Windows desktop — draggable like anyone's real
 * desktop, and images open in a Photos-style viewer window.
 */
const FILES = [
  {
    name: "cat.gif",
    kind: "gif",
    src: "/photos/cat.gif",
    style: { right: 80, top: 135 },
  },
  {
    name: "pizza.jpg",
    kind: "photo",
    src: "/photos/pizza.jpg",
    style: { right: 205, top: 230 },
  },
  {
    name: "goku.jpg",
    kind: "photo",
    src: "/photos/goku.jpg",
    style: { right: 40, top: 330 },
  },
  {
    name: "airport.jpg",
    kind: "photo",
    src: "/photos/airport.jpg",
    style: { right: 160, top: 455 },
  },
  {
    name: "india.jpg",
    kind: "photo",
    src: "/photos/open-source-india.jpg",
    style: { right: 245, top: 610 },
  },
  {
    name: "me.jpg",
    kind: "photo",
    src: "/photos/portrait.jpg",
    style: { right: 80, top: 640 },
  },
];

export function DesktopFiles() {
  const [open, setOpen] = useState(null);
  const pressed = useRef({ x: 0, y: 0 });

  return (
    <>
      <div
        aria-hidden
        data-desktop-icons
        className="pointer-events-none fixed inset-0 z-10 hidden xl:block"
      >
        <p className="absolute right-[350px] top-[100px] font-mono text-cap1 italic text-white/45">
          psst… try dragging things ✦
        </p>
        {FILES.map((file) => (
          <motion.div
            key={file.name}
            drag
            dragMomentum={false}
            whileDrag={{ scale: 1.06, zIndex: 30 }}
            onPointerDown={(event) =>
              (pressed.current = { x: event.clientX, y: event.clientY })
            }
            onClick={(event) => {
              // A click that travelled was a drag, not an open.
              const moved =
                Math.hypot(
                  event.clientX - pressed.current.x,
                  event.clientY - pressed.current.y,
                ) > 6;
              if (!moved) setOpen(file);
            }}
            style={file.style}
            data-no-menu
      className="pointer-events-auto absolute flex w-24 cursor-grab flex-col items-center gap-1.5 rounded-[4px] border border-transparent p-1.5 transition-colors hover:border-white/20 hover:bg-white/[0.1] active:cursor-grabbing"
          >
            <FileGlyph file={file} />
            <span className="px-1 text-[12px] text-white [text-shadow:0_1px_2px_rgba(0,0,0,.8)]">
              {file.name}
            </span>
          </motion.div>
        ))}
      </div>

      <PreviewWindow file={open} onClose={() => setOpen(null)} />
    </>
  );
}

function FileGlyph({ file }) {
  return (
    <Image
      src={file.src}
      alt=""
      width={128}
      height={128}
      unoptimized={file.kind === "gif"}
      draggable={false}
      className={`size-16 rounded-[2px] border-2 border-white object-cover shadow-[0_4px_10px_rgba(0,0,0,.45)] ${file.kind === "gif" ? "[image-rendering:pixelated]" : ""}`}
    />
  );
}

/* ---------------------------------------------------------------- */
/* Preview                                                           */
/* ---------------------------------------------------------------- */

const ZOOMS = [0.5, 0.75, 1, 1.25, 1.5, 2];

function PreviewWindow({ file, onClose }) {
  const [zoom, setZoom] = useState(1);

  useEffect(() => {
    if (!file) return;
    setZoom(1);
    const onKey = (event) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [file, onClose]);

  const step = (direction) => {
    setZoom((current) => {
      const index = ZOOMS.indexOf(current);
      return ZOOMS[Math.min(ZOOMS.length - 1, Math.max(0, index + direction))];
    });
  };

  return (
    <AnimatePresence>
      {file && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/45"
          />

          <motion.section
            role="dialog"
            aria-modal="true"
            aria-label={file.name}
            initial={{ opacity: 0, scale: 0.92, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{
              opacity: 0,
              scale: 0.95,
              y: 10,
              transition: { duration: 0.15 },
            }}
            transition={{ type: "spring", stiffness: 340, damping: 30 }}
            className="relative flex max-h-[82vh] w-[min(1020px,92vw)] flex-col overflow-hidden rounded-lg bg-[#202020] shadow-[inset_0_0_0_1px_rgba(255,255,255,.08),0_32px_64px_rgba(0,0,0,.6)]"
          >
            <TitleBar title={`${file.name} - Photos`} onClose={onClose} />

            {/* Photos' command bar */}
            <div className="flex h-12 shrink-0 items-center gap-1 px-3">
              <ToolButton label="Zoom out" onClick={() => step(-1)}>
                <MagnifierGlyph sign="minus" />
              </ToolButton>
              <span className="w-12 text-center text-cap1 tabular-nums text-white/70">
                {Math.round(zoom * 100)}%
              </span>
              <ToolButton label="Zoom in" onClick={() => step(1)}>
                <MagnifierGlyph sign="plus" />
              </ToolButton>
              <span className="mx-2 h-5 w-px bg-white/10" />
              <ToolButton label="Edit">
                <PencilGlyph />
              </ToolButton>
              <ToolButton label="Markup">
                <MarkupGlyph />
              </ToolButton>
              <ToolButton label="More">
                <MoreGlyph />
              </ToolButton>
            </div>

            {/* the canvas */}
            <div className="scroll-area min-h-0 flex-1 overflow-auto rounded-t-lg bg-[#272727] p-6">
              <div className="flex min-h-full items-center justify-center">
                <Image
                  src={file.src}
                  alt={file.name}
                  width={1400}
                  height={1400}
                  unoptimized={file.kind === "gif"}
                  style={{ transform: `scale(${zoom})` }}
                  className={`max-h-[62vh] w-auto max-w-full shadow-[0_8px_24px_rgba(0,0,0,.5)] transition-transform duration-200 ${file.kind === "gif" ? "[image-rendering:pixelated]" : ""}`}
                />
              </div>
            </div>
          </motion.section>
        </div>
      )}
    </AnimatePresence>
  );
}

function ToolButton({ label, onClick, children }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="flex size-9 items-center justify-center rounded-[4px] text-white/85 transition-colors hover:bg-white/[0.06] active:bg-white/[0.04]"
    >
      {children}
    </button>
  );
}

const glyph = "size-4 fill-none stroke-current";

function MagnifierGlyph({ sign }) {
  return (
    <svg
      viewBox="0 0 16 16"
      className={glyph}
      strokeWidth="1.5"
      strokeLinecap="round"
    >
      <circle cx="6.8" cy="6.8" r="4.6" />
      <path d="m10.4 10.4 3.6 3.6" />
      {sign === "minus" && <path d="M4.8 6.8h4" />}
      {sign === "plus" && <path d="M4.8 6.8h4M6.8 4.8v4" />}
    </svg>
  );
}

function PencilGlyph() {
  return (
    <svg
      viewBox="0 0 16 16"
      className={glyph}
      strokeWidth="1.4"
      strokeLinejoin="round"
    >
      <path d="m10.2 2.6 3.2 3.2-7.6 7.6-3.9.7.7-3.9zM9 3.8l3.2 3.2" />
    </svg>
  );
}

function MarkupGlyph() {
  return (
    <svg viewBox="0 0 16 16" className={glyph} strokeWidth="1.4">
      <rect x="1" y="1" width="14" height="14" rx="3" />
      <circle cx="8" cy="8" r="3.2" strokeDasharray="2 1.6" />
    </svg>
  );
}

function MoreGlyph() {
  return (
    <svg
      viewBox="0 0 16 12"
      className="h-3 w-4 fill-none stroke-current"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="m2 1 5 5-5 5M8 1l5 5-5 5" />
    </svg>
  );
}
