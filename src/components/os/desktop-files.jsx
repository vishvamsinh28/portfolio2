"use client";

import { AnimatePresence, motion } from "framer-motion";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";

/**
 * Loose files on the Mac desktop — draggable like anyone's real desktop,
 * and images open in a Preview window.
 */
const FILES = [
  {
    name: "cat.gif",
    kind: "gif",
    src: "/photos/cat.gif",
    style: { right: 80, top: 135, rotate: -2 },
  },
  {
    name: "pizza.jpg",
    kind: "photo",
    src: "/photos/pizza.jpg",
    style: { right: 205, top: 230, rotate: 3 },
  },
  {
    name: "goku.jpg",
    kind: "photo",
    src: "/photos/goku.jpg",
    style: { right: 40, top: 330, rotate: -1 },
  },
  {
    name: "airport.jpg",
    kind: "photo",
    src: "/photos/airport.jpg",
    style: { right: 160, top: 455, rotate: -3 },
  },
  {
    name: "india.jpg",
    kind: "photo",
    src: "/photos/open-source-india.jpg",
    style: { right: 245, top: 610, rotate: 2 },
  },
  {
    name: "me.jpg",
    kind: "photo",
    src: "/photos/portrait.jpg",
    style: { right: 80, top: 640, rotate: 1 },
  },
];

export function DesktopFiles() {
  const [open, setOpen] = useState(null);
  const pressed = useRef({ x: 0, y: 0 });

  return (
    <>
      <div
        aria-hidden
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
            className="pointer-events-auto absolute flex w-24 cursor-grab flex-col items-center gap-1.5 active:cursor-grabbing"
          >
            <FileGlyph file={file} />
            <span className="rounded px-1 font-mono text-cap1 text-white/85 [text-shadow:0_1px_3px_rgba(0,0,0,.7)]">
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
      className={`size-16 rounded-[10px] object-cover shadow-[0_10px_24px_-10px_rgba(0,0,0,.7)] ${file.kind === "gif" ? "[image-rendering:pixelated]" : ""}`}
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
            className="relative flex max-h-[82vh] w-[min(1020px,92vw)] flex-col overflow-hidden rounded-xl bg-[#1d1d1f] shadow-[inset_0_0_0_.5px_rgba(255,255,255,.12),0_40px_90px_-30px_rgba(0,0,0,.85)]"
          >
            {/* Preview's toolbar */}
            <header className="flex h-[52px] shrink-0 items-center gap-3 border-b border-white/[0.07] bg-[#29292c]/95 px-4">
              <span className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close"
                  className="size-3 rounded-full bg-[#ff5f57] transition-transform hover:scale-110"
                />
                <span className="size-3 rounded-full bg-[#febc2e]" />
                <span className="size-3 rounded-full bg-[#28c840]" />
              </span>

              <ToolButton wide>
                <SidebarGlyph />
                <ChevronDown />
              </ToolButton>

              <span className="min-w-0 flex-1 truncate text-[15px] font-semibold text-white/85">
                {file.name}
              </span>

              <span className="flex overflow-hidden rounded-full bg-white/[0.07]">
                <button
                  type="button"
                  onClick={() => step(-1)}
                  aria-label="Zoom out"
                  className="px-3 py-1.5 text-white/80 transition-colors hover:bg-white/[0.08]"
                >
                  <MagnifierGlyph sign="minus" />
                </button>
                <span className="flex items-center border-x border-white/[0.08] px-2.5 font-mono text-cap1 tabular-nums text-white/60">
                  {Math.round(zoom * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() => step(1)}
                  aria-label="Zoom in"
                  className="px-3 py-1.5 text-white/80 transition-colors hover:bg-white/[0.08]"
                >
                  <MagnifierGlyph sign="plus" />
                </button>
              </span>

              <ToolButton wide>
                <PencilGlyph />
                <ChevronDown />
              </ToolButton>

              <ToolButton>
                <MarkupGlyph />
              </ToolButton>

              <ToolButton>
                <MoreGlyph />
              </ToolButton>
              <ToolButton>
                <MagnifierGlyph />
              </ToolButton>
            </header>

            {/* the canvas */}
            <div className="scroll-area min-h-0 flex-1 overflow-auto bg-[#1d1d1f] p-6">
              <div className="flex min-h-full items-center justify-center">
                <Image
                  src={file.src}
                  alt={file.name}
                  width={1400}
                  height={1400}
                  unoptimized={file.kind === "gif"}
                  style={{ transform: `scale(${zoom})` }}
                  className={`max-h-[62vh] w-auto max-w-full rounded-sm shadow-[0_20px_50px_-20px_rgba(0,0,0,.8)] transition-transform duration-200 ${file.kind === "gif" ? "[image-rendering:pixelated]" : ""}`}
                />
              </div>
            </div>
          </motion.section>
        </div>
      )}
    </AnimatePresence>
  );
}

function ToolButton({ wide = false, children }) {
  return (
    <span
      aria-hidden
      className={`flex h-8 items-center justify-center gap-1 rounded-full bg-white/[0.07] text-white/75 ${wide ? "px-3" : "w-8"}`}
    >
      {children}
    </span>
  );
}

const glyph = "size-4 fill-none stroke-current";

function SidebarGlyph() {
  return (
    <svg
      viewBox="0 0 18 14"
      className="h-3.5 w-[18px] fill-none stroke-current"
      strokeWidth="1.4"
    >
      <rect x="0.7" y="0.7" width="16.6" height="12.6" rx="2.5" />
      <path d="M6.3 1v12" />
      <path d="M2.6 3.6h1.6M2.6 5.9h1.6M2.6 8.2h1.6" strokeLinecap="round" />
    </svg>
  );
}

function ChevronDown() {
  return (
    <svg
      viewBox="0 0 10 6"
      className="h-1.5 w-2.5 fill-none stroke-current"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="m1 1 4 4 4-4" />
    </svg>
  );
}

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
