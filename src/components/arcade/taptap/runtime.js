/**
 * The run loop and global wiring: the rAF frame that substeps physics,
 * advances effects and draws; the key/blur handlers; and the cleanup
 * that unwinds all of it. The component composes this with its world,
 * refs and callbacks.
 */

import { STEP } from "./config";
import { drawFrame } from "./draw-scene";
import { step } from "./step";
import { updateFx } from "./world";

export function createRuntime({
  world,
  canvas,
  ctx,
  uiRef,
  setUiState,
  stepDeps,
  finishRun,
  hop,
  closeRef,
}) {
  let raf = 0;
  let last = performance.now();

  const frame = (now) => {
    raf = requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    const state = uiRef.current;
    // Cheap state mirror so tests (and curious consoles) can watch a run.
    canvas.dataset.ui = state;
    canvas.dataset.score = String(world.score);
    if (state === "paused") {
      // Keep painting so the menu sits on the bare shaft; the sim stays
      // frozen exactly where it was, so Resume picks up mid-hop.
      drawFrame(ctx, world, state);
      return;
    }
    if (world.freeze > 0) {
      world.freeze -= dt;
      return; // hit-stop: hold the frame of impact
    }
    world.t += dt;

    if (state === "playing") {
      if (!world.dead) {
        let rem = dt;
        while (rem > 0 && !world.dead) {
          const sub = Math.min(rem, STEP);
          rem -= sub;
          step(world, sub, stepDeps);
        }
      } else {
        world.deathT += dt;
        if (world.deathT > 0.6 && !world.overShown) finishRun();
      }
    }
    updateFx(world, dt);
    drawFrame(ctx, world, state);
    canvas.dataset.score = String(world.score);
  };

  const onKey = (event) => {
    const state = uiRef.current;
    if (event.key === "ArrowLeft" || event.key === "a") {
      event.preventDefault();
      hop(-1);
    } else if (event.key === "ArrowRight" || event.key === "d") {
      event.preventDefault();
      hop(1);
    } else if (
      event.key === "p" &&
      (state === "playing" || state === "paused")
    ) {
      setUiState(state === "playing" ? "paused" : "playing");
    } else if (event.key === "Escape") {
      event.stopPropagation();
      if (state === "playing") setUiState("paused");
      else closeRef.current();
    }
  };

  const onBlur = () => {
    if (uiRef.current === "playing" && !world.dead) setUiState("paused");
  };

  return {
    start() {
      raf = requestAnimationFrame(frame);
      window.addEventListener("keydown", onKey, true);
      window.addEventListener("blur", onBlur);
      document.addEventListener("visibilitychange", onBlur);
    },
    dispose() {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onKey, true);
      window.removeEventListener("blur", onBlur);
      document.removeEventListener("visibilitychange", onBlur);
    },
  };
}
