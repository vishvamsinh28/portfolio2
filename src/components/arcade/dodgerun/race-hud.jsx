"use client";

import { cn } from "@/lib/utils";
import { AnimatePresence, motion } from "framer-motion";

import {
  ComboFlame,
  Countdown,
  Hearts,
  MiniBoard,
  PowerChip,
  ScoreGlow,
  TimeReadout,
} from "./hud";
import { HudButton, PixelButton, pixel } from "./pixel-ui";

/** Everything painted over a live race: score, timer, hearts, the mini
 *  leaderboard, power chips, countdown, danger banner and spectate bar. */
export function RaceHud({ hud, countN, dangerFlash, onPause, onSkip, stop }) {
  return (
    <>
      <div
        className="pointer-events-none absolute left-3 z-10"
        style={{ top: "max(0.75rem, env(safe-area-inset-top))" }}
      >
        <ScoreGlow score={hud.score} />
        <AnimatePresence>
          {hud.mult > 1 && <ComboFlame key="combo" mult={hud.mult} />}
        </AnimatePresence>
      </div>

      {hud.time != null && (
        <div
          className="pointer-events-none absolute left-1/2 z-10 -translate-x-1/2"
          style={{ top: "max(0.875rem, env(safe-area-inset-top))" }}
        >
          <TimeReadout seconds={hud.time} danger={hud.danger} />
        </div>
      )}

      <div
        className="absolute right-3 z-10 flex flex-col items-end gap-2"
        style={{ top: "max(0.75rem, env(safe-area-inset-top))" }}
        onPointerDown={stop}
      >
        <div className="flex items-center gap-2">
          <Hearts lives={hud.lives} />
          <HudButton label="Pause" onClick={onPause}>
            <svg viewBox="0 0 14 14" className="size-3.5 fill-current">
              <rect x="2.5" y="1.5" width="3.2" height="11" rx="1.2" />
              <rect x="8.3" y="1.5" width="3.2" height="11" rx="1.2" />
            </svg>
          </HudButton>
        </div>
        {hud.board.length > 0 && <MiniBoard board={hud.board} />}
      </div>

      {/* Power-up chips. */}
      <div
        className="pointer-events-none absolute left-3 z-10 flex gap-1.5"
        style={{ bottom: "max(1rem, env(safe-area-inset-bottom))" }}
      >
        <AnimatePresence>
          {hud.powers.map((p) => (
            <PowerChip key={p.kind} kind={p.kind} frac={p.frac} />
          ))}
        </AnimatePresence>
      </div>

      {/* Countdown. */}
      <AnimatePresence>
        {countN != null && <Countdown key={countN} n={countN} />}
      </AnimatePresence>

      {/* Danger banner. */}
      <AnimatePresence>
        {dangerFlash && (
          <motion.div
            initial={{ opacity: 0, scale: 1.3 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            className="pointer-events-none absolute inset-x-0 top-[30%] z-10 text-center"
          >
            <p
              className={cn(
                pixel.className,
                "animate-pulse text-[clamp(20px,5.5vw,30px)] uppercase text-[#ff5d5d]",
              )}
              style={{ textShadow: "3px 3px 0 #10122b, 0 0 30px rgba(255,60,60,.8)" }}
            >
              Danger
            </p>
            <p
              className={cn(
                pixel.className,
                "mt-2 text-[9px] uppercase tracking-wide text-[#ffb199]",
              )}
              style={{ textShadow: "2px 2px 0 #10122b" }}
            >
              Final 30s · coins ×2
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Spectating. */}
      <AnimatePresence>
        {hud.spectating && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="absolute inset-x-0 z-10 flex flex-col items-center gap-3"
            style={{ bottom: "max(3.5rem, env(safe-area-inset-bottom))" }}
            onPointerDown={stop}
          >
            <p
              className={cn(
                pixel.className,
                "bg-[#141830]/90 px-4 py-2.5 text-[9px] uppercase text-white/85",
                "border-2 border-[#10122b] shadow-[0_3px_0_0_#10122b]",
              )}
            >
              Eliminated — the race goes on
            </p>
            <PixelButton small onClick={onSkip}>
              Skip to results
            </PixelButton>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Touch hint during the countdown. */}
      <AnimatePresence>
        {countN != null && countN > 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className={cn(
              pixel.className,
              "pointer-events-none absolute inset-x-0 z-10 flex justify-center gap-8 text-[8px] uppercase text-white/50",
            )}
            style={{ bottom: "max(2.5rem, env(safe-area-inset-bottom))" }}
          >
            <span>◄ Hold left</span>
            <span>Hold right ►</span>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
