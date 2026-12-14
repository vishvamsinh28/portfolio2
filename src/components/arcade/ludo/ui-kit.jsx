"use client";

import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import { useEffect, useRef } from "react";

import { body, display } from "./fonts";
import { PALETTE } from "./theme";

/**
 * The kit every Ludo menu is built from: cream type on the dark
 * walnut table, brass for what's live, glass panels for content, a
 * text menu with a highlight bar that the keyboard can drive, and the
 * Page shell that gives every sub-screen the same top-left heading and
 * way back. No bright cards — the board is the only bright thing here.
 */

export const displayClass = display.className;
export const bodyClass = body.className;

export const INK = {
  text: "#f4e6c8",
  soft: "#e2c98f",
  mute: "#b99f72",
  brass: PALETTE.brass,
  ink: "#2a1708",
};

/** The tabletop: dark walnut with a faint weave. */
export const TABLE_BG = {
  backgroundColor: PALETTE.table,
  backgroundImage:
    "radial-gradient(ellipse at 50% 35%, rgba(120,74,38,.55) 0%, rgba(60,34,16,.2) 45%, rgba(0,0,0,0) 75%), repeating-linear-gradient(0deg, rgba(255,255,255,.022) 0 1px, transparent 1px 3px), repeating-linear-gradient(90deg, rgba(0,0,0,.08) 0 1px, transparent 1px 3px)",
};

export const GLASS = {
  background: "linear-gradient(180deg, rgba(30,18,9,.84) 0%, rgba(16,9,4,.9) 100%)",
  boxShadow: "inset 0 0 0 1px rgba(201,162,74,.28), inset 0 1px 0 rgba(255,255,255,.05), 0 24px 48px -28px rgba(0,0,0,.9)",
};

export const fieldClass = cn(
  bodyClass,
  "min-w-0 w-full select-text rounded-lg px-3 py-2 text-[16px] font-semibold text-[#f4e6c8] outline-none placeholder:font-normal placeholder:text-[#b99f72]/70",
);
export const fieldStyle = {
  WebkitUserSelect: "text",
  userSelect: "text",
  background: "rgba(0,0,0,.38)",
  boxShadow: "inset 0 0 0 1px rgba(201,162,74,.35)",
};

/**
 * A full-screen surface that fades in. Screens swap instantly and only
 * the newcomer animates (plain CSS), so a switch can never be left
 * waiting on an exit animation that a hidden tab won't run.
 */
export function Fade({ children, className, style }) {
  return (
    <div className={cn("ludo-fade-in pointer-events-auto absolute inset-0", className)} style={style}>
      {children}
    </div>
  );
}

/**
 * A sub-screen: heading and way back at the top left, content below.
 * Phones scroll; desktops are laid out to fit and never need to.
 */
export function Page({ title, sub, onBack, backLabel = "Back", escHint = true, children, aside, className }) {
  return (
    <Fade className={cn("touch-pan-y overflow-y-auto", className)}>
      <div
        className="mx-auto flex min-h-full w-full max-w-[1180px] flex-col px-5 lg:px-[5vw]"
        style={{
          paddingTop: "max(1.1rem, env(safe-area-inset-top))",
          paddingBottom: "max(1.25rem, env(safe-area-inset-bottom))",
        }}
      >
        <header className="flex items-end justify-between gap-4 lg:mt-[3vh]">
          <div className="min-w-0">
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                className={cn(bodyClass, "mb-1 flex items-center gap-1.5 text-[13px] font-bold uppercase tracking-[0.14em] text-[#c9a24a] transition-colors hover:text-[#ead088]")}
              >
                <span aria-hidden>←</span> {backLabel}
                {escHint && <span className="hidden text-[#b99f72]/70 lg:inline"> · esc</span>}
              </button>
            )}
            <h2
              className={cn(displayClass, "truncate text-[30px] uppercase leading-none tracking-[0.05em] text-[#f4e6c8] lg:text-[38px]")}
              style={{ textShadow: "0 2px 0 #2a160a, 0 8px 22px rgba(0,0,0,.55)" }}
            >
              {title}
            </h2>
            {sub && <p className={cn(bodyClass, "mt-1.5 text-[15px] leading-5 text-[#e2c98f]/85")}>{sub}</p>}
          </div>
          {aside && <div className="shrink-0">{aside}</div>}
        </header>
        <div className="mt-5 flex min-h-0 flex-1 flex-col lg:mt-6">{children}</div>
      </div>
    </Fade>
  );
}

export function Reveal({ children, delay = 0, className }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.32, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * The text menu: a stack of uppercase items, the live one carried on a
 * brass bar that runs out to the left edge. Arrow keys move, Enter
 * accepts, the mouse just hovers. `inset` is the distance to the edge
 * the bar should reach.
 */
export function MenuList({ items, onSelect, index, setIndex, inset = "1.25rem", size = "md", className }) {
  const indexRef = useRef(index);
  indexRef.current = index;
  const itemsRef = useRef(items);
  itemsRef.current = items;
  const selectRef = useRef(onSelect);
  selectRef.current = onSelect;

  useEffect(() => {
    const onKey = (event) => {
      if (event.defaultPrevented) return;
      const tag = event.target?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      const n = itemsRef.current.length;
      if (event.key === "ArrowDown") {
        event.preventDefault();
        setIndex((indexRef.current + 1) % n);
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        setIndex((indexRef.current - 1 + n) % n);
      } else if (event.key === "Enter") {
        // A focused menu button fires its own click on Enter; only act
        // when focus is elsewhere so an item can't trigger twice.
        if (tag === "BUTTON") return;
        event.preventDefault();
        const item = itemsRef.current[indexRef.current];
        if (item && !item.disabled) selectRef.current(item.key);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setIndex]);

  return (
    <ul className={cn("flex flex-col", className)} role="menu">
      {items.map((item, i) => {
        const live = i === index;
        return (
          <li key={item.key} role="none">
            <button
              type="button"
              role="menuitem"
              disabled={item.disabled}
              onMouseEnter={() => setIndex(i)}
              onFocus={() => setIndex(i)}
              onClick={() => !item.disabled && onSelect(item.key)}
              className={cn(
                displayClass,
                "relative isolate block w-full text-left uppercase transition-colors duration-150",
                size === "md" ? "py-2 pr-6 text-[20px] tracking-[0.08em] lg:py-2.5 lg:text-[24px]" : "py-1.5 pr-5 text-[17px] tracking-[0.08em] lg:text-[19px]",
                live ? "text-[#2a1708]" : item.disabled ? "text-[#f4e6c8]/35" : "text-[#f4e6c8] hover:text-[#ead088]",
              )}
              style={{ paddingLeft: "0.9rem" }}
            >
              {live && (
                <span
                  aria-hidden
                  className="absolute inset-y-0 -z-10 rounded-r-[4px]"
                  style={{
                    left: `calc(-1 * ${inset})`,
                    right: 0,
                    background: "linear-gradient(90deg, #d9b458 0%, #c9a24a 70%, #b8902e 100%)",
                    boxShadow: "0 0 24px -6px rgba(201,162,74,.55)",
                  }}
                />
              )}
              {item.label}
              {item.tag && (
                <span className={cn(bodyClass, "ml-2.5 align-middle text-[11px] font-bold tracking-[0.1em]", live ? "text-[#2a1708]/70" : "text-[#c9a24a]")}>
                  {item.tag}
                </span>
              )}
            </button>
          </li>
        );
      })}
    </ul>
  );
}

export function Btn({ primary = false, small = false, full = false, disabled = false, onClick, children, className, ...rest }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      {...rest}
      className={cn(
        displayClass,
        "relative select-none rounded-lg uppercase tracking-[0.08em] transition-[filter,transform,background-color] duration-100",
        small ? "px-4 py-2.5 text-[13px]" : "px-6 py-3.5 text-[16px]",
        full && "w-full text-center",
        disabled ? "cursor-default opacity-45" : "active:translate-y-px",
        primary ? "text-[#2a1708] hover:brightness-110" : "text-[#f4e6c8] hover:bg-white/[0.08]",
        className,
      )}
      style={
        primary
          ? {
              background: "linear-gradient(180deg, #ecd383 0%, #d0ab48 60%, #b8902e 100%)",
              boxShadow: "0 3px 0 0 #7a5a18, inset 0 1px 0 rgba(255,255,255,.5), 0 14px 26px -16px rgba(0,0,0,.9)",
            }
          : {
              background: "rgba(255,255,255,.045)",
              boxShadow: "inset 0 0 0 1px rgba(201,162,74,.42)",
            }
      }
    >
      {children}
    </button>
  );
}

export function Panel({ children, className, ...rest }) {
  return (
    <div className={cn("rounded-2xl text-[#f4e6c8]", className)} style={GLASS} {...rest}>
      {children}
    </div>
  );
}

export function Tabs({ options, value, onChange, className }) {
  return (
    <div className={cn("flex flex-wrap gap-1.5", className)}>
      {options.map((opt) => {
        const active = opt.key === value;
        return (
          <button
            key={String(opt.key)}
            type="button"
            onClick={() => onChange(opt.key)}
            className={cn(
              bodyClass,
              "min-w-[44px] rounded-md px-3 py-1.5 text-[14px] font-semibold transition-[filter,background-color] active:translate-y-px",
              active ? "text-[#2a1708]" : "text-[#e2c98f] hover:bg-white/[0.09]",
            )}
            style={
              active
                ? { background: "linear-gradient(180deg, #ecd383, #c9a24a)", boxShadow: "0 2px 0 0 #7a5a18" }
                : { background: "rgba(255,255,255,.05)", boxShadow: "inset 0 0 0 1px rgba(201,162,74,.28)" }
            }
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

export function Toggle({ on, onClick, label, className }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        bodyClass,
        "flex items-center gap-2.5 rounded-full py-2 pl-2 pr-4 text-[14px] font-semibold text-[#f4e6c8] transition-[filter] hover:brightness-110 active:translate-y-px",
        className,
      )}
      style={{ background: "rgba(0,0,0,.35)", boxShadow: "inset 0 0 0 1px rgba(201,162,74,.5)" }}
    >
      <span className="relative block h-5 w-9 rounded-full transition-colors" style={{ background: on ? "#3d7a52" : "rgba(255,255,255,.18)" }}>
        <span
          className="absolute size-4 rounded-full bg-[#f4e6c8] shadow transition-transform"
          style={{ left: 2, top: 2, transform: `translateX(${on ? 16 : 0}px)` }}
        />
      </span>
      {label}
    </button>
  );
}

export function Heading({ children, className, sub }) {
  return (
    <div className={cn("text-center", className)}>
      <h2
        className={cn(displayClass, "uppercase tracking-[0.05em] text-[#f4e6c8]")}
        style={{ textShadow: "0 2px 0 #2a160a, 0 6px 18px rgba(0,0,0,.6)" }}
      >
        {children}
      </h2>
      {sub && <p className={cn(bodyClass, "mt-1 text-[15px] text-[#e2c98f]/85")}>{sub}</p>}
    </div>
  );
}

export function Label({ children, className }) {
  return (
    <span className={cn(bodyClass, "block text-[12px] font-bold uppercase tracking-[0.14em] text-[#c9a24a]", className)}>
      {children}
    </span>
  );
}

/** Small grey type for hints and footnotes. */
export function Hint({ children, className }) {
  return <p className={cn(bodyClass, "text-[13px] leading-4 text-[#b99f72]", className)}>{children}</p>;
}

export function IconBtn({ label, onClick, children, className, active = true }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className={cn(
        "flex size-10 items-center justify-center rounded-full transition-[filter,transform] hover:brightness-125 active:translate-y-px",
        active ? "text-[#f4e6c8]" : "text-[#f4e6c8]/45",
        className,
      )}
      style={{ background: "rgba(0,0,0,.38)", boxShadow: "inset 0 0 0 1px rgba(201,162,74,.5)" }}
    >
      {children}
    </button>
  );
}

export function SoundGlyph({ muted }) {
  return muted ? (
    <svg viewBox="0 0 16 16" className="size-4 fill-none stroke-current" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2.5 6.2h2.6L9 3v10L5.1 9.8H2.5zM11.5 6l3.5 4M15 6l-3.5 4" />
    </svg>
  ) : (
    <svg viewBox="0 0 16 16" className="size-4 fill-none stroke-current" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2.5 6.2h2.6L9 3v10L5.1 9.8H2.5z" />
      <path d="M11.4 5.6a3.4 3.4 0 0 1 0 4.8M13.3 3.9a6 6 0 0 1 0 8.2" />
    </svg>
  );
}

export function MusicGlyph({ muted }) {
  return (
    <svg viewBox="0 0 16 16" className="size-4 fill-none stroke-current" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 12.5V4l7-1.5V11" />
      <circle cx="4.2" cy="12.5" r="1.8" />
      <circle cx="11.2" cy="11" r="1.8" />
      {muted && <path d="M2 2l12 12" />}
    </svg>
  );
}

export function MenuGlyph() {
  return (
    <svg viewBox="0 0 16 16" className="size-4 fill-none stroke-current" strokeWidth="1.7" strokeLinecap="round">
      <path d="M2.5 4.5h11M2.5 8h11M2.5 11.5h11" />
    </svg>
  );
}
