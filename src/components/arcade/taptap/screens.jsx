"use client";

import { motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";

import { RANKS } from "./config";
import {
  BestBadge,
  DifficultyPicker,
  GameButton,
  GuideTiles,
  Overlay,
  Reveal,
} from "./ui";

/** The three menu surfaces: launch, pause, and the post-run verdict. */

export function ReadyScreen({ diff, best, onChooseDiff, onClearBest, stop }) {
  return (
    <Overlay frost>
      <div className="flex h-full flex-col items-center">
        <div className="h-[13%] shrink-0" />
        <Reveal>
          <h2
            className="bg-gradient-to-b from-white via-white to-[#9cc8ff] bg-clip-text text-center text-[clamp(40px,10vw,56px)] font-bold uppercase leading-none tracking-[0.22em] text-transparent"
            style={{
              filter: "drop-shadow(0 0 24px rgba(124,196,255,.35))",
              marginRight: "-0.22em",
            }}
          >
            TapTap
          </h2>
        </Reveal>
        <Reveal delay={0.06}>
          <p className="mt-3.5 text-subhead text-white/60">
            Ride the draft. Dodge the ledges.
          </p>
        </Reveal>

        <Reveal delay={0.1}>
          <div className="pointer-events-auto mt-6" onPointerDown={stop}>
            <DifficultyPicker value={diff} onChange={onChooseDiff} />
          </div>
        </Reveal>

        {best > 0 && (
          <Reveal delay={0.14}>
            <div className="pointer-events-auto mt-4" onPointerDown={stop}>
              <BestBadge best={best} onClear={onClearBest} />
            </div>
          </Reveal>
        )}

        <div className="min-h-0 flex-1" />

        <Reveal delay={0.18} className="w-full">
          <GuideTiles />
        </Reveal>
        <Reveal delay={0.26}>
          <p className="mb-2 mt-7 animate-pulse text-foot font-semibold uppercase tracking-[0.3em] text-white/70">
            Tap to launch
          </p>
        </Reveal>
        <div
          className="shrink-0"
          style={{ height: "max(1.75rem, env(safe-area-inset-bottom))" }}
        />
      </div>
    </Overlay>
  );
}

export function PausedScreen({ onResume, onRestart, stop }) {
  return (
    <Overlay dim>
      <div className="flex h-full flex-col items-center justify-center">
        <Reveal>
          <p className="text-headline font-semibold uppercase tracking-[0.32em] text-white/80">
            Paused
          </p>
        </Reveal>
        <Reveal delay={0.06}>
          <div
            className="pointer-events-auto mt-8 flex flex-col items-center gap-3"
            onPointerDown={stop}
          >
            <GameButton primary size="lg" onClick={onResume}>
              Resume
            </GameButton>
            <GameButton onClick={onRestart}>Restart</GameButton>
          </div>
        </Reveal>
        <Reveal delay={0.14}>
          <p className="mt-9 hidden text-foot text-white/40 lg:block">
            P resumes · Esc exits
          </p>
        </Reveal>
      </div>
    </Overlay>
  );
}

export function GameOverScreen({
  score,
  best,
  newBest,
  tip,
  onCelebrate,
  onPlayAgain,
  onClearBest,
  stop,
}) {
  const shown = useCountUp(score, 0.7, 0.25);
  const settled = shown === score;
  const rank = RANKS.find((tier) => score >= tier.min);
  const celebrated = useRef(false);

  useEffect(() => {
    if (settled && newBest && !celebrated.current) {
      celebrated.current = true;
      onCelebrate();
    }
  }, [settled, newBest, onCelebrate]);

  return (
    <Overlay dim>
      <div className="flex h-full flex-col items-center justify-center px-6">
        <Reveal>
          <p className="text-foot font-semibold uppercase tracking-[0.34em] text-white/55">
            Score
          </p>
        </Reveal>
        <Reveal delay={0.04}>
          <p
            className="mt-2 text-[clamp(72px,20vw,96px)] font-bold leading-none tracking-[-0.03em] text-white tabular-nums"
            style={{ textShadow: "0 0 40px rgba(124,196,255,.4)" }}
          >
            {shown}
          </p>
        </Reveal>

        <div className="mt-5 h-9">
          {settled &&
            (newBest ? (
              <motion.p
                initial={{ scale: 1.5, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: "spring", stiffness: 380, damping: 18 }}
                className="rounded-full bg-[#ffd60a]/[0.13] px-5 py-1.5 text-subhead font-bold uppercase tracking-[0.14em] text-[#ffd60a]"
                style={{ textShadow: "0 0 18px rgba(255,214,10,.45)" }}
              >
                ★ New best
              </motion.p>
            ) : (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="pointer-events-auto"
                onPointerDown={stop}
              >
                {best > 0 ? (
                  <BestBadge best={best} onClear={onClearBest} />
                ) : (
                  <p className="text-subhead text-white/50">
                    Clear a ledge to get on the board.
                  </p>
                )}
              </motion.div>
            ))}
        </div>

        <div className="mt-2.5 h-6">
          {settled && (
            <motion.p
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: 0.12 }}
              className="px-4 text-subhead font-medium"
              style={{ color: rank.color }}
            >
              {rank.text}
            </motion.p>
          )}
        </div>

        <Reveal delay={0.2}>
          <div className="pointer-events-auto mt-9" onPointerDown={stop}>
            <GameButton primary size="lg" onClick={onPlayAgain}>
              Play again
            </GameButton>
          </div>
        </Reveal>

        <Reveal delay={0.3}>
          <p className="mt-10 max-w-[280px] text-center text-foot leading-5 text-white/40">
            {tip}
          </p>
        </Reveal>
      </div>
    </Overlay>
  );
}

/** Count from 0 to target with an ease-out, for the score reveal. */
function useCountUp(target, duration = 0.7, delay = 0.2) {
  const [value, setValue] = useState(target === 0 ? 0 : -1);
  useEffect(() => {
    if (target === 0) {
      setValue(0);
      return undefined;
    }
    let raf;
    const start = performance.now() + delay * 1000;
    const tick = (now) => {
      if (now < start) {
        setValue(0);
        raf = requestAnimationFrame(tick);
        return;
      }
      const p = Math.min((now - start) / (duration * 1000), 1);
      setValue(Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration, delay]);
  return value === -1 ? 0 : value;
}
