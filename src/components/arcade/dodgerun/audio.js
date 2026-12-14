/**
 * Dodgerun's sound, assembled: the context/bus core, the SFX kit and the
 * chiptune sequencer, plus the engine-event → sound mapping. Everything
 * is synthesized — no audio files — and music and effects mute
 * independently.
 */

import { laserPhase } from "./chunks.js";
import { createAudioCore } from "./audio-core.js";
import { createKit } from "./audio-kit.js";
import { createMusic } from "./audio-music.js";

export function createAudio() {
  const core = createAudioCore();
  const kit = createKit(core);
  const music = createMusic(core);
  core.setTeardown(music.stop); // page teardown silences the sequencer too

  /* --- engine events → sounds -------------------------------------- */

  const ingest = (events, world, humanId) => {
    for (const ev of events) {
      switch (ev.type) {
        case "coin":
          if (ev.pid === humanId) {
            if (ev.kind === "coin") kit.coin(ev.streak);
            else kit.rich(ev.kind);
          }
          break;
        case "combo":
          if (ev.pid === humanId) kit.combo(ev.mult);
          break;
        case "hit":
          if (ev.pid === humanId) kit.hit();
          else kit.bump(0.4);
          break;
        case "shieldBreak":
          if (ev.pid === humanId) kit.shieldBreak();
          break;
        case "eliminated":
          kit.eliminated(ev.pid === humanId);
          break;
        case "power":
          if (ev.pid === humanId) kit.power(ev.kind);
          break;
        case "powerEnd":
          if (ev.pid === humanId) kit.powerEnd();
          break;
        case "bump":
          kit.bump(ev.force);
          break;
        case "countTick":
          kit.countTick(ev.n);
          break;
        case "go":
          kit.go();
          break;
        case "danger":
          kit.danger();
          music.setIntensity(2);
          break;
        default:
          break;
      }
    }
  };

  /** Per-frame listening: nearby lasers announce themselves when they fire. */
  const laserStates = new Map();
  const frame = (world, humanId) => {
    const human = world.players[humanId];
    if (!human) return;
    const pp = world.dist + human.off + human.surge;
    for (const ob of world.obstacles) {
      if (ob.kind !== "laser") continue;
      const dy = ob.p - pp;
      if (dy < -60 || dy > 420) {
        laserStates.delete(ob.id);
        continue;
      }
      const state = laserPhase(ob, world.t).state;
      const prev = laserStates.get(ob.id);
      if (prev && prev !== "on" && state === "on") {
        kit.laser(Math.max(0.25, 1 - dy / 420));
      }
      laserStates.set(ob.id, state);
    }
    // Culled lasers never revisit their entries; don't let a long session
    // hoard them. Losing all states costs at most one duplicate zap.
    if (laserStates.size > 80) laserStates.clear();
  };

  return {
    unlock: core.ensure,
    kit,
    ingest,
    frame,
    startMusic: music.start,
    stopMusic: music.stop,
    setIntensity: music.setIntensity,
    setSfxMuted: core.setSfxMuted,
    setMusicMuted: core.setMusicMuted,
    /** Debug/test probe: what the context and sequencer are doing. */
    state: () => ({ ctx: core.state(), music: music.active() }),
    dispose: core.dispose,
  };
}
