"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";

import { RotateGate } from "../shared/rotate-gate";
import { useArcadeShell } from "../shared/use-arcade-shell";
import {
  BALL_R,
  CHAIN_VX,
  DIFFS,
  DIFF_KEY,
  HOP_VX,
  HOP_VY,
  MUTE_KEY,
  TIPS,
} from "./config";
import { createSfx } from "./sfx";
import { TapTapHud } from "./hud";
import { createRuntime } from "./runtime";
import { resizeShaft } from "./view";
import {
  celebrateBurst,
  createWorld,
  puff,
  resetWorld,
  shatter,
} from "./world";
import { GameOverScreen, PausedScreen, ReadyScreen } from "./screens";

export { ArcadeBanner, ArcadeCard, TapTapIcon } from "./store";

/**
 * TapTap — the arcade's climber. A ball rides a rising draft up an
 * endless shaft; every tap hops it up-left or up-right, and ledges jut
 * in from the walls. Pass a ledge for a point, touch one and it's over.
 * The simulation lives on one canvas (world/bars/step/draw modules);
 * React draws the menus.
 */
export function TapTapGame({ onClose }) {
  const canvasRef = useRef(null);
  const uiRef = useRef("ready"); // the loop reads this, React renders `ui`
  const hopRef = useRef(() => {});
  const resetRef = useRef(() => {});
  const celebrateRef = useRef(() => {});
  const mutedRef = useRef(false);
  const diffRef = useRef(DIFFS.medium); // the loop reads this every spawn
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  const [ui, setUi] = useState("ready"); // ready | playing | paused | over
  const [finalScore, setFinalScore] = useState(0);
  const [hudScore, setHudScore] = useState(0);
  const [framed, setFramed] = useState(true);
  const [best, setBest] = useState(0);
  const [newBest, setNewBest] = useState(false);
  const [muted, setMuted] = useState(false);
  const [tip, setTip] = useState(0);
  const [diff, setDiff] = useState("medium");

  const setUiState = (value) => {
    uiRef.current = value;
    setUi(value);
  };

  // Phones climb upright only: the gate swallows taps, hop() refuses
  // input outright, and a climb already in flight freezes.
  const { landscape } = useArcadeShell();
  const blockedRef = useRef(false);
  blockedRef.current = landscape;
  useEffect(() => {
    if (landscape && ui === "playing") setUiState("paused");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [landscape, ui]);

  useEffect(() => {
    const storedDiff = localStorage.getItem(DIFF_KEY);
    const startDiff = DIFFS[storedDiff] ? storedDiff : "medium";
    diffRef.current = DIFFS[startDiff];
    setDiff(startDiff);
    setBest(Number(localStorage.getItem(DIFFS[startDiff].bestKey)) || 0);
    const storedMute = localStorage.getItem(MUTE_KEY) === "1";
    mutedRef.current = storedMute;
    setMuted(storedMute);
  }, []);

  /** Switching difficulty swaps the curve, the shown best, and re-seeds
   *  the idle scene so the menu previews what you're about to play. */
  const chooseDiff = (key) => {
    if (key === diff) return;
    diffRef.current = DIFFS[key];
    setDiff(key);
    localStorage.setItem(DIFF_KEY, key);
    setBest(Number(localStorage.getItem(DIFFS[key].bestKey)) || 0);
    setNewBest(false);
    resetRef.current();
  };

  // The simulation is wired together in this one effect; the moving
  // parts live in ./world, ./bars, ./step and ./draw-scene.
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    const sfx = createSfx(() => mutedRef.current);
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    const world = createWorld();

    const reset = () => resetWorld(world, diffRef.current, setHudScore);
    resetRef.current = reset;

    const resize = () =>
      resizeShaft(world, canvas, ctx, () => uiRef.current === "ready", {
        onFramed: setFramed,
        onReady: reset,
      });

    const die = () => {
      shatter(world, reduceMotion);
      sfx.die();
      try {
        navigator.vibrate?.(60);
      } catch {}
    };

    const hop = (dir) => {
      if (world.dead || blockedRef.current) return;
      if (uiRef.current === "ready") {
        reset();
        setUiState("playing");
      } else if (uiRef.current !== "playing") {
        return;
      }
      const chained =
        world.lastHop.dir === dir && world.t - world.lastHop.t < 0.3;
      world.ball.vx = dir * (chained ? CHAIN_VX : HOP_VX);
      world.ball.vy = HOP_VY;
      world.lastHop = { dir, t: world.t };
      world.squash = 1;
      puff(world, world.ball.x, world.ball.y + BALL_R, dir);
      sfx.unlock();
      sfx.hop();
    };
    hopRef.current = hop;

    celebrateRef.current = () => {
      celebrateBurst(world);
      sfx.best();
    };

    const finishRun = () => {
      world.overShown = true;
      const key = diffRef.current.bestKey;
      const stored = Number(localStorage.getItem(key)) || 0;
      const isNew = world.score > stored && world.score > 0;
      if (isNew) localStorage.setItem(key, String(world.score));
      setFinalScore(world.score);
      setBest(isNew ? world.score : stored);
      setNewBest(isNew);
      setTip(Math.floor(Math.random() * TIPS.length));
      setUiState("over");
    };

    const runtime = createRuntime({
      world,
      canvas,
      ctx,
      uiRef,
      setUiState,
      stepDeps: {
        get diff() {
          return diffRef.current;
        },
        sfx,
        onScore: setHudScore,
        onDie: die,
      },
      finishRun,
      hop,
      closeRef,
    });

    resize();
    reset();
    runtime.start();
    window.addEventListener("resize", resize);

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      runtime.dispose();
      window.removeEventListener("resize", resize);
      document.body.style.overflow = previousOverflow;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handlePointer = (event) => {
    event.preventDefault();
    if (ui === "ready" || ui === "playing") {
      hopRef.current(event.clientX < window.innerWidth / 2 ? -1 : 1);
    }
  };

  const playAgain = () => {
    resetRef.current();
    setNewBest(false);
    setUiState("ready");
  };

  const toggleMute = () => {
    const next = !mutedRef.current;
    mutedRef.current = next;
    setMuted(next);
    localStorage.setItem(MUTE_KEY, next ? "1" : "0");
  };

  const clearBest = () => {
    localStorage.removeItem(diffRef.current.bestKey);
    setBest(0);
    setNewBest(false);
  };

  const stop = (event) => event.stopPropagation();

  return (
    // No exit animation on the root: unmount must never wait on a
    // requestAnimationFrame tick. In a hidden tab rAF never fires, so an
    // animated exit would leave the loop and the capture-phase key
    // handler (which eats arrow keys) alive after navigating away.
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.18 }}
      className="game-surface fixed inset-0 z-[120] bg-[#05060f]"
      onPointerDown={handlePointer}
    >
      <canvas ref={canvasRef} className="absolute inset-0 size-full" />

      <TapTapHud
        ui={ui}
        framed={framed}
        hudScore={hudScore}
        muted={muted}
        onPause={() => setUiState("paused")}
        onToggleMute={toggleMute}
        onClose={onClose}
        stop={stop}
      />

      <AnimatePresence>
        {ui === "ready" && (
          <ReadyScreen
            key="ready"
            diff={diff}
            best={best}
            onChooseDiff={chooseDiff}
            onClearBest={clearBest}
            stop={stop}
          />
        )}

        {ui === "paused" && (
          <PausedScreen
            key="paused"
            onResume={() => setUiState("playing")}
            onRestart={playAgain}
            stop={stop}
          />
        )}

        {ui === "over" && (
          <GameOverScreen
            key="over"
            score={finalScore}
            best={best}
            newBest={newBest}
            tip={TIPS[tip]}
            onCelebrate={() => celebrateRef.current()}
            onPlayAgain={playAgain}
            onClearBest={clearBest}
            stop={stop}
          />
        )}
      </AnimatePresence>

      {landscape && <RotateGate accent="#7cc4ff" />}
    </motion.div>
  );
}
