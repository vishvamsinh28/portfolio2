"use client";

import { FluentIcon } from "@/components/os/system-icons";
import { useFullscreenApp } from "@/components/os/use-fullscreen-app";
import { cn } from "@/lib/utils";
import { useRouter } from "next/navigation";

/**
 * A maximised Windows 11 app window: Mica title bar with the app's icon and
 * name, caption buttons on the right, the taskbar left visible below.
 * Desktop only — on phones the page renders its own Pixel layout instead.
 */
export function AppWindow({ title, icon, onClose, className, children }) {
  const router = useRouter();
  const close = onClose ?? (() => router.push("/"));

  useFullscreenApp();

  return (
    <div
      className={cn(
        "window-open fixed inset-x-0 bottom-12 top-0 z-[60] hidden flex-col bg-paper text-ink lg:flex",
        className,
      )}
    >
      <TitleBar title={title} icon={icon} onClose={close} />
      <div className="relative flex min-h-0 flex-1">{children}</div>
    </div>
  );
}

export function TitleBar({ title, icon, onClose, minimal = false }) {
  return (
    <header className="flex h-9 shrink-0 select-none items-center">
      {icon && <FluentIcon name={icon} className="ml-3.5 size-4" />}
      <span className="ml-3 text-[12px] text-white/90">{title}</span>
      <span className="ml-auto flex h-full">
        {!minimal && (
          <>
            <CaptionButton label={`Minimize ${title}`} onClick={onClose}>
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
        "flex h-full w-[46px] items-center justify-center text-white/90 transition-colors",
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
