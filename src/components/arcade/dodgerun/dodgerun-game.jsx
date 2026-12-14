"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";

import { RotateGate } from "../shared/rotate-gate";
import { useArcadeShell } from "../shared/use-arcade-shell";
import { BOT_DIFFS, MAX_RUNNERS } from "./constants";
import { KEYS, read } from "./keys";
import { HudButton, Screen, SoundGlyph, pixel } from "./pixel-ui";
import { RaceHud } from "./race-hud";
import { ResultsScreen } from "./results-screen";
import { MenuScreen, PauseScreen, SetupScreen } from "./screens";
import { useDodgerunLoop } from "./use-dodgerun";

export { DodgerunBanner, DodgerunCard, DodgerunIcon } from "./store-front";

/**
 * Dodgerun — the arcade's runner. Hold left or right; the road does the
 * rest. Solo is an endless survival chase; Vs Bots is a two-minute race
 * against AI runners that read the same road you do. The simulation
 * lives in ./engine (headless, sim-tested), the runtime loop in
 * ./use-dodgerun; this component owns screens and buttons.
 */
export function DodgerunGame({ onClose }) {
  const canvasRef = useRef(null);
  const uiRef = useRef("menu"); // menu | setup | game | over — loop reads this
  const pausedRef = useRef(false);
  const api = useRef({}); // loop-side functions the React handlers call
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  const [ui, setUi] = useState("menu");
  const [paused, setPaused] = useState(false);
  const [hud, setHud] = useState({
    score: 0,
    mult: 1,
    lives: 3,
    time: null,
    dist: 0,
    danger: false,
    spectating: false,
    powers: [],
    board: [],
  });
  const [countN, setCountN] = useState(null); // 3·2·1·GO overlay
  const [dangerFlash, setDangerFlash] = useState(false);
  const [results, setResults] = useState(null);
  const [muted, setMuted] = useState(false);
  const [musicMuted, setMusicMuted] = useState(false);
  const [best, setBest] = useState(0);
  const [wins, setWins] = useState(0);
  const [botCount, setBotCount] = useState(3);
  const [botDiff, setBotDiff] = useState("normal");

  const setUiState = (value) => {
    uiRef.current = value;
    setUi(value);
  };

  // Phones play upright; the loop reads this ref to freeze a live race
  // the instant the device turns sideways.
  const { landscape } = useArcadeShell();
  const blockedRef = useRef(false);
  blockedRef.current = landscape;

  // Stored settings.
  useEffect(() => {
    setBest(read(KEYS.best));
    setWins(read(KEYS.wins));
    setMuted(localStorage.getItem(KEYS.muted) === "1");
    setMusicMuted(localStorage.getItem(KEYS.music) === "1");
    setBotCount(Math.min(Math.max(read(KEYS.botCount, 3), 1), MAX_RUNNERS - 1));
    const diff = localStorage.getItem(KEYS.botDiff);
    if (BOT_DIFFS[diff]) setBotDiff(diff);
  }, []);

  useDodgerunLoop({
    canvasRef,
    uiRef,
    setUiState,
    pausedRef,
    setPaused,
    setHud,
    setCountN,
    setDangerFlash,
    setResults,
    setBest,
    setWins,
    api,
    closeRef,
    blockedRef,
  });

  /* --- handlers ------------------------------------------------------ */

  const startSolo = () => {
    api.current.click();
    api.current.start("solo");
  };
  const openSetup = () => {
    api.current.click();
    setUiState("setup");
  };
  const startBots = () => {
    api.current.click();
    const opts = { count: botCount, diff: botDiff };
    api.current.rememberOpts(opts);
    api.current.start("bots", opts);
  };
  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    localStorage.setItem(KEYS.muted, next ? "1" : "0");
    api.current.setSfx(next);
  };
  const toggleMusic = () => {
    const next = !musicMuted;
    setMusicMuted(next);
    localStorage.setItem(KEYS.music, next ? "1" : "0");
    api.current.setMusic(next);
  };
  const chooseBots = (n) => {
    setBotCount(n);
    localStorage.setItem(KEYS.botCount, String(n));
  };
  const chooseDiff = (d) => {
    setBotDiff(d);
    localStorage.setItem(KEYS.botDiff, d);
  };
  const clearBest = () => {
    localStorage.removeItem(KEYS.best);
    setBest(0);
  };
  const click = () => api.current.click();
  const stop = (event) => event.stopPropagation();

  return (
    // No exit animation on the root: unmount must never wait on a
    // requestAnimationFrame tick. In a hidden tab rAF never fires, so an
    // animated exit would leave the whole game (and its audio) mounted
    // forever after navigating away.
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.18 }}
      className="game-surface fixed inset-0 z-[120] bg-[#090b1c]"
    >
      <canvas ref={canvasRef} className="absolute inset-0 size-full" />

      {ui === "game" && !paused && (
        <RaceHud
          hud={hud}
          countN={countN}
          dangerFlash={dangerFlash}
          onPause={() => api.current.togglePause()}
          onSkip={() => api.current.skipSpectate()}
          stop={stop}
        />
      )}

      {/* Menu chrome: sound + exit. */}
      {(ui === "menu" || ui === "setup" || ui === "over") && (
        <div
          className="absolute right-4 z-20 flex items-center gap-2"
          style={{ top: "max(0.875rem, env(safe-area-inset-top))" }}
          onPointerDown={stop}
        >
          <HudButton label={muted ? "Unmute" : "Mute"} onClick={toggleMute}>
            <SoundGlyph muted={muted} />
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
        </div>
      )}

      <AnimatePresence>
        {ui === "menu" && (
          <Screen key="menu">
            <MenuScreen
              best={best}
              wins={wins}
              muted={muted}
              musicMuted={musicMuted}
              onSolo={startSolo}
              onBots={openSetup}
              onToggleMute={toggleMute}
              onToggleMusic={toggleMusic}
              onClearBest={clearBest}
              stop={stop}
            />
          </Screen>
        )}

        {ui === "setup" && (
          <Screen key="setup">
            <SetupScreen
              botCount={botCount}
              botDiff={botDiff}
              onBots={chooseBots}
              onDiff={chooseDiff}
              onStart={startBots}
              onBack={() => {
                click();
                setUiState("menu");
              }}
              stop={stop}
            />
          </Screen>
        )}

        {ui === "game" && paused && (
          <Screen key="paused">
            <PauseScreen
              muted={muted}
              musicMuted={musicMuted}
              onResume={() => api.current.togglePause()}
              onRestart={() => api.current.restart()}
              onQuit={() => api.current.toMenu()}
              onToggleMute={toggleMute}
              onToggleMusic={toggleMusic}
              stop={stop}
            />
          </Screen>
        )}

        {ui === "over" && results && (
          <Screen key="over">
            <ResultsScreen
              results={results}
              best={best}
              onAgain={() => {
                click();
                api.current.restart();
              }}
              onSetup={() => {
                click();
                setUiState("setup");
              }}
              onMenu={() => {
                click();
                api.current.toMenu();
              }}
              stop={stop}
            />
          </Screen>
        )}
      </AnimatePresence>

      {landscape && <RotateGate fontClass={pixel.className} />}
    </motion.div>
  );
}
