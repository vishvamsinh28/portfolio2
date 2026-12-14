/**
 * RogueFire's sound, assembled: core + kit (samples over synth) +
 * music (recorded tracks over the sequencer), and the mapping from
 * world events to sounds. Sounds far from the camera are quieter; the
 * music follows the fight.
 */

import { createAudioCore } from "./audio-core.js";
import { createKit } from "./kit.js";
import { createMusic } from "./music.js";
import { createSamples } from "./samples.js";
import { withSamples } from "./sample-map.js";
import { createTrackPlayer } from "./music-tracks.js";

export function createAudio() {
  const core = createAudioCore();
  const samples = createSamples(core);
  const kit = withSamples(createKit(core), samples);
  const music = createMusic(core);
  const tracks = createTrackPlayer(core);
  core.setTeardown(() => {
    music.stop();
    tracks.stop();
  });
  let stepT = 0;
  let calmT = 0;
  let baseIntensity = 1;
  let forced = null;
  let theme = "menu";
  let intensity = 0;

  /** First user gesture: start the context, decode samples, start the track. */
  const unlock = () => {
    const ac = core.ensure();
    if (!ac) return null;
    if (ac.state === "suspended") ac.resume().catch(() => {});
    if (ac.state === "running") {
      samples.load();
      tracks.poke();
    }
    return ac;
  };

  const setTheme = (t) => {
    theme = t;
    music.setTheme(t);
    tracks.setTheme(t);
  };
  const setIntensity = (i) => {
    intensity = i;
    music.setIntensity(i);
    tracks.setIntensity(i);
  };

  const loud = (ev, cam) => {
    if (!cam || ev.x == null) return 1;
    const cx = cam.x + cam.w / 2;
    const d = Math.abs(ev.x - cx);
    return Math.max(0.15, 1 - Math.max(0, d - cam.w * 0.6) / 400);
  };

  const ingest = (events, world, localId) => {
    const cam = world?.cam;
    let combat = false;
    for (const ev of events) {
      const v = loud(ev, cam);
      switch (ev.type) {
        case "shot":
          if (ev.enemy) {
            kit.gun(ev.sfx, v * 0.7);
            combat = true;
          } else kit.gun(ev.sfx, ev.pid === localId ? 1 : 0.7);
          break;
        case "hit":
          if (ev.tkind === "player") break;
          kit.hitEnemy(ev.big, ev.crit);
          break;
        case "impact":
          if (ev.solid && ev.kind !== "flame") kit.hitWall(v);
          break;
        case "block":
          kit.block();
          break;
        case "explosion":
          if (ev.kind === "plasma") kit.plasmaPop();
          else if (ev.kind === "emp") kit.emp();
          else kit.explosion(ev.big, v);
          break;
        case "playerHurt":
          if (ev.pid === localId) kit.hurt(1);
          else kit.hurt(0.5);
          break;
        case "playerDead":
          kit.die();
          break;
        case "downed":
          kit.downed();
          break;
        case "revive":
          kit.revive();
          break;
        case "respawn":
          kit.respawn();
          break;
        case "jump":
          if (ev.pid === localId) kit.jump();
          break;
        case "land":
          if (ev.pid === localId) kit.land(ev.force ?? 0.3);
          break;
        case "dash":
          kit.dash();
          break;
        case "slide":
          kit.slide();
          break;
        case "melee":
          kit.melee();
          break;
        case "meleeHit":
          kit.meleeHit();
          break;
        case "reload":
          if (ev.pid !== localId) break;
          if (ev.phase === "start") kit.reloadStart(ev.wid);
          else kit.reloadDone();
          break;
        case "empty":
          if (ev.pid === localId) kit.empty();
          break;
        case "swap":
          if (ev.pid === localId) kit.swap();
          break;
        case "charge":
          kit.charge(ev.level);
          break;
        case "grenadeThrow":
          kit.grenadeThrow();
          break;
        case "bounce":
          kit.bounce();
          break;
        case "pickup":
          if (ev.pid === localId || localId == null) kit.pickup(ev.kind);
          break;
        case "weaponGet":
          kit.pickup("weapon");
          break;
        case "intel":
          kit.pickup("intel");
          break;
        case "checkpoint":
          if (ev.auto) kit.autoCheckpoint();
          else kit.checkpoint();
          break;
        case "resumed":
          kit.confirm();
          break;
        case "objective":
          kit.objective();
          break;
        case "secret":
          kit.secret();
          break;
        case "wave":
          kit.wave();
          combat = true;
          forced = 3;
          break;
        case "cartStart":
          kit.elevator();
          break;
        case "countdownEnd":
          kit.explosion(true, 1);
          break;
        case "rockfall":
          kit.collapse();
          break;
        case "waveClear":
          kit.waveClear();
          if (!ev.more) forced = null;
          break;
        case "detect":
          kit.detect();
          combat = true;
          break;
        case "telegraph":
          kit.telegraph(ev.kind);
          break;
        case "bossStart":
          kit.bossStart();
          forced = ev.mini ? 3 : world?.level?.id === 30 ? 5 : 4;
          break;
        case "bossPhase":
          kit.bossPhase();
          break;
        case "bossDead":
          kit.bossDead();
          forced = null;
          calmT = 8;
          break;
        case "enemyDie":
          kit.enemyDie(ev.big, ev.robot);
          break;
        case "propBreak":
          kit.propBreak(ev.big);
          break;
        case "tileBreak":
          kit.tileBreak(ev.glass);
          break;
        case "levelClear":
          kit.levelClear();
          forced = 0;
          tracks.setTheme("results");
          break;
        case "gameOver":
          kit.gameOver();
          forced = 0;
          break;
        case "dialogue":
          break;
        case "creak":
          kit.creak();
          break;
        case "collapse":
          kit.collapse();
          break;
        case "blink":
          if (!ev.out) kit.blink();
          break;
        case "spring":
          kit.spring();
          break;
        case "elevatorStart":
          kit.elevator();
          break;
        case "switch":
        case "gateOpen":
          kit.switchOn();
          break;
        case "emp":
          break;
        case "kill":
          if (ev.combo >= 3 && ev.combo % 2 === 1) kit.killFeed();
          combat = true;
          break;
        case "music":
          forced = ev.intensity;
          break;
        default:
          break;
      }
    }
    if (combat) calmT = 5;
  };

  /** Per-frame: footsteps, the music's intensity envelope, and the synth fallback. */
  const frame = (world, localId, dt) => {
    const p = world?.players?.find((x) => x.id === localId);
    if (p && p.anim === "run" && p.onGround) {
      stepT -= dt;
      if (stepT <= 0) {
        stepT = 0.26;
        kit.step();
      }
    }
    if (calmT > 0) calmT -= dt;
    let want = forced ?? (calmT > 0 ? 2 : baseIntensity);
    if (world?.boss && !world.boss.dead && forced == null) want = 4;
    if (intensity !== want) setIntensity(want);
    syncFallback();
  };

  /** Recorded tracks when they play; the sequencer when they cannot. */
  let pokeAt = 0;
  const syncFallback = () => {
    if (core.state() !== "running") return;
    samples.load();
    if (tracks.playing()) {
      if (music.active()) music.stop();
      return;
    }
    const now = performance.now();
    if (now - pokeAt > 1000) {
      pokeAt = now;
      tracks.poke();
    }
    if (tracks.failed() && !music.active()) music.start(intensity, theme);
  };

  return {
    unlock,
    kit,
    ingest,
    frame,
    startMusic: (i, wantTheme) => {
      if (wantTheme) setTheme(wantTheme);
      setIntensity(i);
      syncFallback();
    },
    stopMusic: () => {
      music.stop();
      tracks.stop();
    },
    setTheme,
    setIntensity: (i) => {
      forced = i;
      setIntensity(i);
    },
    setBase: (i) => {
      baseIntensity = i;
      forced = null;
    },
    setSfxMuted: core.setSfxMuted,
    setMusicMuted: (m) => {
      core.setMusicMuted(m);
      tracks.setEnabled(!m);
    },
    setVolumes: core.setVolumes,
    state: () => ({
      ctx: core.state(),
      music: music.active(),
      tracks: tracks.playing(),
      samples: samples.has("rifle"),
      intensity,
      theme,
    }),
    dispose: core.dispose,
  };
}
