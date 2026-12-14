"use client";

import { cn } from "@/lib/utils";

import { BOT_DIFFS, BOT_DIFF_ORDER, RUNNER_COLORS } from "./constants";
import { BestBadge, GuideTiles } from "./menu-bits";
import {
  PixelButton,
  PixelHeading,
  PixelPanel,
  PixelTabs,
  PixelToggle,
  Reveal,
  pixel,
  pixelLabel,
} from "./pixel-ui";

/** The title, race-setup and pause screens; results has its own file,
 *  and the shared badge/guide pieces live in menu-bits. */

export function MenuScreen({
  best,
  wins,
  muted,
  musicMuted,
  onSolo,
  onBots,
  onToggleMute,
  onToggleMusic,
  onClearBest,
  stop,
}) {
  return (
    <>
      <div className="h-[9vh] shrink-0" />
      <Reveal>
        <h2
          className={cn(
            pixel.className,
            "bg-gradient-to-b from-[#fff7d6] via-[#ffd23e] to-[#ff9d6f] bg-clip-text text-center text-[clamp(24px,6.4vw,34px)] uppercase leading-none text-transparent",
          )}
          style={{
            filter:
              "drop-shadow(3px 3px 0 #10122b) drop-shadow(0 0 22px rgba(255,157,111,.45))",
          }}
        >
          DodgeRun
        </h2>
      </Reveal>
      <Reveal delay={0.06}>
        <p
          className={cn(pixel.className, "mt-4 text-[9px] uppercase text-white/60")}
          style={{ textShadow: "2px 2px 0 #10122b" }}
        >
          Run · Dodge · Survive
        </p>
      </Reveal>

      <Reveal delay={0.12} className="w-full">
        <div
          className="pointer-events-auto mt-9 flex w-full flex-col items-stretch gap-3"
          onPointerDown={stop}
        >
          <PixelButton primary full onClick={onSolo}>
            ▶ Solo run
          </PixelButton>
          <PixelButton full onClick={onBots}>
            Race the bots
          </PixelButton>
        </div>
      </Reveal>

      {(best > 0 || wins > 0) && (
        <Reveal delay={0.18}>
          <div
            className="pointer-events-auto mt-4 flex items-center gap-2"
            onPointerDown={stop}
          >
            {best > 0 && <BestBadge best={best} onClear={onClearBest} />}
            {wins > 0 && (
              <span
                className={cn(
                  pixel.className,
                  "border-2 border-[#10122b] bg-[#141830]/95 px-3 py-2 text-[8px] uppercase text-[#43dd85] shadow-[0_3px_0_0_#10122b]",
                )}
              >
                🏁 {wins} {wins === 1 ? "win" : "wins"}
              </span>
            )}
          </div>
        </Reveal>
      )}

      <div className="min-h-6 flex-1" />

      <Reveal delay={0.22} className="w-full">
        <GuideTiles />
      </Reveal>
      <Reveal delay={0.28}>
        <div className="pointer-events-auto mt-5 flex gap-2" onPointerDown={stop}>
          <PixelToggle on={!muted} onClick={onToggleMute} label="Sound" />
          <PixelToggle on={!musicMuted} onClick={onToggleMusic} label="Music" />
        </div>
      </Reveal>
    </>
  );
}

export function SetupScreen({ botCount, botDiff, onBots, onDiff, onStart, onBack, stop }) {
  return (
    <>
      <div className="h-[9vh] shrink-0" />
      <Reveal>
        <PixelHeading className="text-[15px]">Race setup</PixelHeading>
      </Reveal>

      <Reveal delay={0.08} className="w-full">
        <PixelPanel className="pointer-events-auto mt-8 w-full p-5" onPointerDown={stop}>
          <div className="flex flex-col items-center">
            <span className={cn(pixel.className, pixelLabel)}>Rivals</span>
            <div className="mt-3">
              <PixelTabs
                options={[1, 2, 3, 4].map((n) => ({ key: n, label: n }))}
                value={botCount}
                onChange={onBots}
              />
            </div>
            <div className="mt-2.5 flex gap-1.5">
              {Array.from({ length: botCount }, (_, i) => (
                <span
                  key={i}
                  className="size-2.5"
                  style={{ background: RUNNER_COLORS[(i + 1) % RUNNER_COLORS.length].body }}
                />
              ))}
            </div>

            <span className={cn(pixel.className, pixelLabel, "mt-6")}>Difficulty</span>
            <div className="mt-3">
              <PixelTabs
                options={BOT_DIFF_ORDER.map((key) => ({
                  key,
                  label: BOT_DIFFS[key].label,
                }))}
                value={botDiff}
                onChange={onDiff}
              />
            </div>
            <span className="mt-3 text-cap1 text-white/50">{BOT_DIFFS[botDiff].blurb}</span>
          </div>
        </PixelPanel>
      </Reveal>

      <Reveal delay={0.14}>
        <p className="mt-5 max-w-[300px] text-center text-foot leading-5 text-white/50">
          Two minutes on the clock. Most points wins — coins, combos and
          staying alive all count.
        </p>
      </Reveal>

      <div className="min-h-6 flex-1" />

      <Reveal delay={0.18} className="w-full">
        <div
          className="pointer-events-auto flex w-full flex-col items-stretch gap-3"
          onPointerDown={stop}
        >
          <PixelButton primary full onClick={onStart}>
            ▶ Start race
          </PixelButton>
          <PixelButton full onClick={onBack}>
            Back
          </PixelButton>
        </div>
      </Reveal>
    </>
  );
}

export function PauseScreen({
  muted,
  musicMuted,
  onResume,
  onRestart,
  onQuit,
  onToggleMute,
  onToggleMusic,
  stop,
}) {
  return (
    <>
      <div className="h-[16vh] shrink-0" />
      <Reveal>
        <PixelHeading className="text-[15px]">Paused</PixelHeading>
      </Reveal>
      <Reveal delay={0.06} className="w-full">
        <div
          className="pointer-events-auto mt-8 flex w-full flex-col items-stretch gap-3"
          onPointerDown={stop}
        >
          <PixelButton primary full onClick={onResume}>
            ▶ Resume
          </PixelButton>
          <PixelButton full onClick={onRestart}>
            Restart
          </PixelButton>
          <PixelButton full onClick={onQuit}>
            Quit race
          </PixelButton>
        </div>
      </Reveal>
      <Reveal delay={0.12}>
        <div className="pointer-events-auto mt-6 flex gap-2" onPointerDown={stop}>
          <PixelToggle on={!muted} onClick={onToggleMute} label="Sound" />
          <PixelToggle on={!musicMuted} onClick={onToggleMusic} label="Music" />
        </div>
      </Reveal>
      <Reveal delay={0.18}>
        <p className={cn(pixel.className, "mt-8 hidden text-[7px] uppercase text-white/35 lg:block")}>
          P resumes · Esc pauses
        </p>
      </Reveal>
    </>
  );
}
