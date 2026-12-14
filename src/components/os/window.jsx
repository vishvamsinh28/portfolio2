"use client";

import { FluentIcon } from "@/components/os/system-icons";
import { useFullscreenApp } from "@/components/os/use-fullscreen-app";
import { cn } from "@/lib/utils";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

/* When one window replaces another (Home → Gaming, a deep link), or takes
   over the frame app-launch.jsx drew on click, the new one should simply be
   there, not zoom in again. */
let lastWindowClosedAt = 0;
let framesOnScreen = 0;

/** Called by the launch frame while it's showing; returns its cleanup. */
export function handOffWindow() {
  framesOnScreen += 1;
  return () => {
    framesOnScreen -= 1;
    lastWindowClosedAt = Date.now();
  };
}

/**
 * A maximised Windows 11 app window: Mica title bar with the app's icon and
 * name, caption buttons on the right, the taskbar left visible below.
 * Desktop only — on phones the page renders its own Pixel layout instead.
 */
export function AppWindow({ title, icon, onClose, className, bar, barClassName, children }) {
  const router = useRouter();
  const [fresh] = useState(() => framesOnScreen === 0 && Date.now() - lastWindowClosedAt > 500);
  const [leaving, setLeaving] = useState(null); // null | "close" | "minimize"

  useFullscreenApp();

  useEffect(
    () => () => {
      lastWindowClosedAt = Date.now();
    },
    [],
  );

  // Play the exit, then actually leave.
  const leave = (kind) => () => {
    if (leaving) return;
    setLeaving(kind);
    setTimeout(() => {
      lastWindowClosedAt = 0;
      (onClose ?? (() => router.push("/")))();
    }, 150);
  };

  return (
    <div
      className={cn(
        "fixed inset-x-0 bottom-12 top-0 z-[60] hidden flex-col bg-paper text-ink lg:flex",
        fresh && "window-open",
        leaving === "close" && "window-close",
        leaving === "minimize" && "window-minimize",
        className,
      )}
    >
      <TitleBar
        title={title}
        icon={icon}
        onClose={leave("close")}
        onMinimize={leave("minimize")}
        className={barClassName}
      >
        {bar}
      </TitleBar>
      <div className="relative flex min-h-0 flex-1">{children}</div>
    </div>
  );
}

/** `children` replace the title text — tabs, a search box — as real apps do. */
export function TitleBar({ title, icon, onClose, onMinimize = onClose, minimal = false, className, children }) {
  return (
    <header className={cn("flex h-9 shrink-0 select-none items-center", className)}>
      {icon && <FluentIcon name={icon} className="ml-3.5 size-4 shrink-0" />}
      {children ?? <span className="ml-3 text-[12px] text-white/90">{title}</span>}
      <span className={cn("flex h-full shrink-0 self-start", !children && "ml-auto")}>
        {!minimal && (
          <>
            <CaptionButton label={`Minimize ${title}`} onClick={onMinimize}>
              <path d="M1 5.5h9" />
            </CaptionButton>
            <CaptionButton label="Restore down" disabled>
              <path d="M3 1.5h5.2c.8 0 1.3.5 1.3 1.3V8M1.5 3.5h5.5c.3 0 .5.2.5.5v5.5c0 .3-.2.5-.5.5H2c-.3 0-.5-.2-.5-.5z" />
            </CaptionButton>
          </>
        )}
        <CaptionButton label={`Close ${title}`} onClick={onClose} danger>
          <path d="m1 1 9 9M10 1l-9 9" />
        </CaptionButton>
      </span>
    </header>
  );
}

function CaptionButton({ label, onClick, danger = false, disabled = false, children }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "flex h-full max-h-9 w-[46px] items-center justify-center text-white/90 transition-colors",
        danger
          ? "hover:bg-[#c42b1c] hover:text-white active:bg-[#c42b1c]/80"
          : "hover:bg-white/[0.06] disabled:hover:bg-transparent",
      )}
    >
      <svg viewBox="0 0 11 11" className="size-[10px] fill-none stroke-current" strokeWidth="1">
        {children}
      </svg>
    </button>
  );
}
