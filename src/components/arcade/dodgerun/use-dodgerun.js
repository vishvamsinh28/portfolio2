/**
 * The game's runtime as one hook: renderer + audio + steering, the match
 * lifecycle, and the requestAnimationFrame loop that steps the engine,
 * drains its events into sound and effects, and mirrors state into
 * React at a throttle. The component owns only screens and buttons.
 */

import { useEffect } from "react";

import { createAudio } from "./audio";
import { createBotBrain } from "./bots";
import { BOT_NAMES, RUNNER_COLORS } from "./constants";
import { createMatch } from "./engine";
import { createSteering } from "./input";
import { KEYS } from "./keys";
import { createRenderer } from "./render";
import { randomSeed } from "./rng";
import { buildHud, reportRun } from "./run-report";
import { createSprites } from "./sprites";

const HUMAN = 0;

export function useDodgerunLoop({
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
}) {
  useEffect(() => {
    const canvas = canvasRef.current;
    const sprites = createSprites();
    const renderer = createRenderer(canvas, sprites);
    const audio = createAudio();
    audio.setSfxMuted(localStorage.getItem(KEYS.muted) === "1");
    audio.setMusicMuted(localStorage.getItem(KEYS.music) === "1");

    let match = null;
    let brains = [];
    let modeNow = "solo";
    let menuT = 0; // the backdrop's own clock
    let optsRef = { count: 3, diff: "normal" };

    const steering = createSteering({
      isActive: () => uiRef.current === "game",
      onAnyPress: audio.unlock,
    });

    /* --- match lifecycle -------------------------------------------- */

    const setPausedBoth = (value) => {
      pausedRef.current = value;
      setPaused(value);
    };

    const startMatch = (wantMode, opts = {}) => {
      modeNow = wantMode;
      const players = [{ kind: "human", name: "You", colorIdx: 0 }];
      if (wantMode === "bots") {
        const diff = opts.diff ?? "normal";
        for (let i = 0; i < (opts.count ?? 3); i += 1) {
          players.push({
            kind: "bot",
            name: BOT_NAMES[i % BOT_NAMES.length],
            colorIdx: (i + 1) % RUNNER_COLORS.length,
            diff,
          });
        }
      }
      match = createMatch({
        seed: randomSeed(),
        mode: wantMode === "bots" ? "bots" : "solo",
        players,
        viewAhead: renderer.view.bufH + 120,
      });
      brains = players.map((spec, i) =>
        spec.kind === "bot"
          ? createBotBrain(randomSeed() + i * 131, spec.diff)
          : null,
      );
      setResults(null);
      setPausedBoth(false);
      setCountN(3);
      setHud(buildHud(match.world, modeNow));
      renderer.resetRun();
      setUiState("game");
      audio.startMusic(1);
      // The engine voices the whole countdown — its first tick lands
      // within a frame of the "3" appearing.
    };

    const finishAndReport = () => {
      const { best, wins, results } = reportRun(match.world, modeNow);
      setBest(best);
      setWins(wins);
      audio.kit.finish(modeNow === "solo" ? results.newBest : results.won);
      if (results.won || results.newBest) renderer.celebrate();
      audio.setIntensity(0);
      setResults(results);
      setUiState("over");
    };

    /* --- the loop ----------------------------------------------------- */

    let hudAt = 0;
    let raf = 0;
    let last = performance.now();
    const frame = (now) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      const state = uiRef.current;

      canvas.dataset.ui = state;

      // Every menu surface — title, setup, results, pause — sits on the
      // painted backdrop, never on live gameplay.
      const menuUp =
        state === "menu" ||
        state === "setup" ||
        state === "over" ||
        (state === "game" && pausedRef.current);
      if (menuUp) {
        menuT += dt;
        renderer.update(dt); // results confetti keeps falling
        renderer.drawMenu(menuT);
        return;
      }

      if (!match || state !== "game") return;
      const world = match.world;

      // Turned sideways mid-run (or mid-countdown): freeze the moment the
      // race is actually live, so rotating back resumes it intact.
      if (blockedRef?.current && world.phase === "run" && !pausedRef.current) {
        api.current.togglePause(true);
        return;
      }

      if (renderer.fx.hitStop > 0) {
        renderer.fx.hitStop -= dt;
        return; // hold the frame of impact
      }

      const inputs = { [HUMAN]: steering.axis() };
      for (const pl of world.players) {
        if (pl.kind === "bot" && pl.alive) {
          inputs[pl.id] = brains[pl.id].think(world, pl);
        }
      }
      match.step(dt, inputs);

      const events = match.drain();
      renderer.ingest(events, world, HUMAN);
      audio.ingest(events, world, HUMAN);
      audio.frame(world, HUMAN);

      for (const ev of events) {
        if (ev.type === "countTick") setCountN(ev.n);
        else if (ev.type === "go") {
          setCountN(0);
          setTimeout(() => setCountN(null), 700);
        } else if (ev.type === "danger") {
          setDangerFlash(true);
          setTimeout(() => setDangerFlash(false), 2600);
        }
      }

      if (world.phase === "over") {
        finishAndReport();
      } else if (now - hudAt >= 120) {
        hudAt = now;
        setHud(buildHud(world, modeNow));
      }

      renderer.update(dt);
      renderer.draw(world, HUMAN, state);
      canvas.dataset.score = String(world.players[HUMAN].score);
      canvas.dataset.phase = world.phase;
    };

    /* --- api for React handlers -------------------------------------- */

    api.current = {
      start: startMatch,
      rememberOpts: (opts) => {
        optsRef = opts;
      },
      togglePause: (force) => {
        if (uiRef.current !== "game") return;
        const world = match?.world;
        if (!world || world.phase !== "run") return;
        const next = force === true ? true : !pausedRef.current;
        setPausedBoth(next);
        audio.setIntensity(next ? 0 : world.danger ? 2 : 1);
      },
      restart: () => startMatch(modeNow, optsRef),
      skipSpectate: () => match?.finishNow(),
      toMenu: () => {
        match = null;
        setPausedBoth(false);
        setResults(null);
        setUiState("menu");
        audio.setIntensity(0);
      },
      setSfx: (m) => audio.setSfxMuted(m),
      setMusic: (m) => audio.setMusicMuted(m),
      click: () => audio.kit.click(),
    };

    /* --- wiring ------------------------------------------------------- */

    const onMetaKey = (event) => {
      if (event.repeat) return;
      const state = uiRef.current;
      if ((event.key === "p" || event.key === "P") && state === "game") {
        api.current.togglePause();
      } else if (event.key === "Escape") {
        event.stopPropagation();
        if (state === "game") api.current.togglePause();
        else if (state === "setup" || state === "over") api.current.toMenu();
        else if (state === "menu") closeRef.current();
      }
    };
    const onBlur = () => {
      if (uiRef.current === "game" && !pausedRef.current) {
        api.current.togglePause(true);
      }
    };
    const resize = () => {
      renderer.resize();
      if (match) match.world.viewAhead = renderer.view.bufH + 120;
    };
    resize();
    raf = requestAnimationFrame(frame);
    steering.attach(canvas);
    window.addEventListener("resize", resize);
    window.addEventListener("keydown", onMetaKey, true);
    window.addEventListener("blur", onBlur);
    document.addEventListener("visibilitychange", onBlur);

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    // Menus get a quiet bed; the race turns it up.
    audio.startMusic(0);

    // A debug handle for tests and curious consoles.
    window.__dodgerun = {
      get world() {
        return match?.world ?? null;
      },
      get ui() {
        return uiRef.current;
      },
      get audio() {
        return audio.state();
      },
      api: api.current,
    };

    return () => {
      cancelAnimationFrame(raf);
      steering.detach(canvas);
      window.removeEventListener("resize", resize);
      window.removeEventListener("keydown", onMetaKey, true);
      window.removeEventListener("blur", onBlur);
      document.removeEventListener("visibilitychange", onBlur);
      document.body.style.overflow = previousOverflow;
      delete window.__dodgerun;
      audio.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
