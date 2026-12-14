"use client";

import { TitleBar } from "@/components/os/window";
import { cn } from "@/lib/utils";
import { AnimatePresence, motion } from "framer-motion";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";

/**
 * Files on the Windows desktop, laid out the way Windows does it: icons
 * snapped to a grid, filling the first column from the top-left corner. Drag one and it snaps to the nearest free
 * cell when dropped; a click opens it in a Photos-style viewer.
 */
const FILES = [
  { name: "me.jpg", kind: "photo", src: "/photos/portrait.jpg" },
  { name: "india.jpg", kind: "photo", src: "/photos/open-source-india.jpg" },
  { name: "airport.jpg", kind: "photo", src: "/photos/airport.jpg" },
  { name: "goku.jpg", kind: "photo", src: "/photos/goku.jpg" },
  { name: "pizza.jpg", kind: "photo", src: "/photos/pizza.jpg" },
  { name: "cat.gif", kind: "gif", src: "/photos/cat.gif" },
];

/* The desktop grid: one cell per icon. */
const CELL_W = 82;
const CELL_H = 90;
const EDGE = 6;
const TOP = 8;

/* Starting layout: one column down the left edge, in Windows' order. */
const startCells = () =>
  Object.fromEntries(FILES.map((file, index) => [file.name, { col: 0, row: index }]));

/* Survives leaving the desktop and coming back within a visit. */
let savedCells = null;

const cellStyle = ({ col, row }) => ({ left: EDGE + col * CELL_W, top: TOP + row * CELL_H });

export function DesktopFiles() {
  const [open, setOpen] = useState(null);
  const [cells, setCells] = useState(() => savedCells ?? startCells());
  const [selected, setSelected] = useState(null);
  const [drag, setDrag] = useState(null); // { name, dx, dy, moved }
  const start = useRef(null);

  useEffect(() => {
    savedCells = cells;
  }, [cells]);

  // Clicking anywhere else clears the selection, as on the real desktop.
  useEffect(() => {
    const clear = (event) => {
      if (!event.target.closest?.("[data-desktop-file]")) setSelected(null);
    };
    window.addEventListener("pointerdown", clear);
    return () => window.removeEventListener("pointerdown", clear);
  }, []);

  // The press lives in a ref: a fast click can release before React has
  // re-rendered with the drag state, and the release must still see it.
  const press = useRef(null);

  const onPointerDown = (event, file) => {
    if (event.button !== 0) return;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    start.current = { x: event.clientX, y: event.clientY };
    press.current = { name: file.name, dx: 0, dy: 0, moved: false };
    setSelected(file.name);
  };

  const onPointerMove = (event) => {
    const current = press.current;
    if (!current) return;
    const dx = event.clientX - start.current.x;
    const dy = event.clientY - start.current.y;
    press.current = { ...current, dx, dy, moved: current.moved || Math.hypot(dx, dy) > 5 };
    if (press.current.moved) setDrag(press.current);
  };

  const onPointerUp = (file) => {
    const done = press.current;
    press.current = null;
    start.current = null;
    setDrag(null);
    if (!done) return;
    if (!done.moved) {
      setOpen(file);
      return;
    }

    // Snap to the nearest cell on screen; if it's taken, swap places.
    const from = cells[file.name];
    const maxCol = Math.floor((window.innerWidth - EDGE - CELL_W) / CELL_W);
    const maxRow = Math.floor((window.innerHeight - 48 - TOP - CELL_H) / CELL_H);
    const to = {
      col: Math.min(maxCol, Math.max(0, Math.round(from.col + done.dx / CELL_W))),
      row: Math.min(maxRow, Math.max(0, Math.round(from.row + done.dy / CELL_H))),
    };
    const other = Object.keys(cells).find(
      (name) => name !== file.name && cells[name].col === to.col && cells[name].row === to.row,
    );
    setCells({ ...cells, [file.name]: to, ...(other && { [other]: from }) });
  };

  return (
    <>
      <div data-desktop-icons className="pointer-events-none fixed inset-0 z-10 hidden lg:block">
        {FILES.map((file) => {
          const dragging = drag?.name === file.name && drag.moved;
          return (
            <button
              key={file.name}
              type="button"
              data-desktop-file
              data-no-menu
              aria-label={`Open ${file.name}`}
              onPointerDown={(event) => onPointerDown(event, file)}
              onPointerMove={onPointerMove}
              onPointerUp={() => onPointerUp(file)}
              onPointerCancel={() => {
                press.current = null;
                setDrag(null);
              }}
              onKeyDown={(event) => event.key === "Enter" && setOpen(file)}
              style={{
                ...cellStyle(cells[file.name]),
                transform: dragging ? `translate(${drag.dx}px, ${drag.dy}px)` : undefined,
              }}
              className={cn(
                "pointer-events-auto absolute flex w-[78px] touch-none select-none flex-col items-center gap-1 rounded-[4px] border px-1 pb-1.5 pt-2 outline-none",
                dragging ? "z-30 opacity-80" : "transition-[left,top,background-color,border-color] duration-200",
                selected === file.name
                  ? "border-white/25 bg-white/[0.16]"
                  : "border-transparent hover:bg-white/[0.08] focus-visible:border-white/40",
              )}
            >
              <FileGlyph file={file} />
              <span className="line-clamp-2 break-all text-[12px] leading-4 text-white [text-shadow:0_1px_2px_rgba(0,0,0,.8)]">
                {file.name}
              </span>
            </button>
          );
        })}
      </div>

      <PreviewWindow file={open} onClose={() => setOpen(null)} />
    </>
  );
}

/** A Windows photo thumbnail: the picture itself, fitted into the icon box. */
function FileGlyph({ file }) {
  return (
    <span className="flex size-11 items-center justify-center">
      <Image
        src={file.src}
        alt=""
        width={96}
        height={96}
        unoptimized={file.kind === "gif"}
        draggable={false}
        className={cn(
          "h-auto max-h-11 w-auto max-w-11 object-contain shadow-[0_1px_3px_rgba(0,0,0,.5)] ring-1 ring-black/20",
          file.kind === "gif" && "[image-rendering:pixelated]",
        )}
      />
    </span>
  );
}

/* ---------------------------------------------------------------- */
/* Preview                                                           */
/* ---------------------------------------------------------------- */

const ZOOMS = [0.5, 0.75, 1, 1.25, 1.5, 2];

function PreviewWindow({ file, onClose }) {
  const [zoom, setZoom] = useState(1);
  const [turns, setTurns] = useState(0);

  useEffect(() => {
    if (!file) return;
    setZoom(1);
    setTurns(0);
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
              <ToolButton label="Rotate" onClick={() => setTurns(turns + 1)}>
                <RotateGlyph />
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
                  style={{ transform: `scale(${zoom}) rotate(${turns * 90}deg)` }}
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

function RotateGlyph() {
  return (
    <svg
      viewBox="0 0 16 16"
      className={glyph}
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M13 8a5 5 0 1 1-1.5-3.6M13 2v3h-3" />
    </svg>
  );
}
