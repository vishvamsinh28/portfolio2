"use client";

import { HudButton, ScoreGlow, ScorePill } from "./ui";

/**
 * The in-shaft chrome. Phones get a bare glowing score over a masked
 * blur; the framed desktop gets a pill. In play the HUD is score +
 * pause; sound + exit live on the menus.
 */
export function TapTapHud({
  ui,
  framed,
  hudScore,
  muted,
  onPause,
  onToggleMute,
  onClose,
  stop,
}) {
  return (
    <>
      {(ui === "playing" || ui === "paused") && !framed && (
        <div
          className="pointer-events-none absolute left-2 z-10"
          style={{ top: "max(0.5rem, env(safe-area-inset-top))" }}
        >
          <ScoreGlow score={hudScore} />
        </div>
      )}

      <div
        className="absolute right-4 z-10 flex items-center gap-2"
        style={{ top: "max(0.875rem, env(safe-area-inset-top))" }}
        onPointerDown={stop}
      >
        {(ui === "playing" || ui === "paused") && framed && (
          <ScorePill score={hudScore} />
        )}
        {ui === "playing" ? (
          <HudButton label="Pause" onClick={onPause}>
            <svg viewBox="0 0 14 14" className="size-3.5 fill-current">
              <rect x="2.5" y="1.5" width="3.2" height="11" rx="1.2" />
              <rect x="8.3" y="1.5" width="3.2" height="11" rx="1.2" />
            </svg>
          </HudButton>
        ) : (
          <>
            <HudButton label={muted ? "Unmute" : "Mute"} onClick={onToggleMute}>
              {muted ? (
                <svg
                  viewBox="0 0 16 16"
                  className="size-4 fill-none stroke-current"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M2.5 6.2h2.6L9 3v10L5.1 9.8H2.5zM11.5 6l3.5 4M15 6l-3.5 4" />
                </svg>
              ) : (
                <svg
                  viewBox="0 0 16 16"
                  className="size-4 fill-none stroke-current"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M2.5 6.2h2.6L9 3v10L5.1 9.8H2.5z" />
                  <path d="M11.4 5.6a3.4 3.4 0 0 1 0 4.8M13.3 3.9a6 6 0 0 1 0 8.2" />
                </svg>
              )}
            </HudButton>
            <HudButton label="Exit game" onClick={onClose}>
              <svg
                viewBox="0 0 14 14"
                className="size-3.5 fill-none stroke-current"
                strokeWidth="2"
                strokeLinecap="round"
              >
                <path d="M2 2l10 10M12 2 2 12" />
              </svg>
            </HudButton>
          </>
        )}
      </div>
    </>
  );
}
