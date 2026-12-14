/**
 * RogueFire's runtime as one hook: renderer, audio, controls, the world,
 * the fixed-step loop with hit-stop and slow-mo, HUD mirroring at a
 * throttle, radio/cutscene sequencing, results and saving — plus the
 * Endless run controller and online sessions (co-op, Warzone), which
 * replace the local world with a hosted or mirrored one. The React
 * component owns screens and buttons; everything here is imperative.
 */

import { useEffect } from "react";

import { createAudio } from "./audio/audio.js";
import { createEndlessRun } from "./content/endless.js";
import { getLevel } from "./content/levels/index.js";
import { CHAPTERS, scriptOf } from "./content/story.js";
import { modsFrom, weaponModsFrom } from "./content/upgrades.js";
import { WEAPONS } from "./content/weapons.js";
import { createControls } from "./controls.js";
import { DT, TEAM } from "./core/constants.js";
import { randomSeed } from "./core/rng.js";
import { respawnPlayer } from "./engine/player.js";
import { scoreboard } from "./engine/warzone.js";
import { createWorld } from "./engine/world.js";
import { createBotBrain } from "./engine/bot.js";
import { applyWorld, captureWorld } from "./engine/snapshot.js";
import { clearResume, loadResume, writeResume } from "./progression/resume.js";
import { clientId, genCode, normalizeCode, shareLink } from "./net/codes.js";
import { createDiscovery } from "./net/discovery.js";
import { createClientSession, createHostSession } from "./net/session.js";
import { openRoom } from "./net/transport.js";
import {
  loadSave,
  recordEndless,
  recordMission,
  recordWarzone,
  unlockWeapon,
  updateSave,
} from "./progression/save.js";
import { assets, loadAssets } from "./render/assets.js";
import { PLAYER_SKINS } from "./render/rig.js";
import { createRenderer } from "./render/renderer.js";
import { setFont } from "./render/sprites.js";

export function useRoguefireLoop({
  canvasRef,
  uiRef,
  setUiState,
  pausedRef,
  setPaused,
  setHud,
  setRadio,
  setScene,
  setResults,
  setGameOver,
  setSave,
  setBoons,
  setLobby,
  setBoard,
  setNotice,
  api,
  closeRef,
  blockedRef,
  fontFamily,
}) {
  useEffect(() => {
    const canvas = canvasRef.current;
    setFont(fontFamily);
    const renderer = createRenderer(canvas);
    // The canvas fills its surface, which on a portrait phone is the
    // rotated (landscape) container rather than the window.
    renderer.setViewport(() => {
      const el = canvas.parentElement;
      return el && el.clientWidth > 40 && el.clientHeight > 40
        ? { w: el.clientWidth, h: el.clientHeight }
        : { w: window.innerWidth, h: window.innerHeight };
    });
    loadAssets();
    const audio = createAudio();
    const controls = createControls({
      isActive: () => uiRef.current === "game" && !pausedRef.current,
      onAnyPress: audio.unlock,
    });
    let save = loadSave();
    audio.setSfxMuted(save.settings.sfxMuted);
    audio.setMusicMuted(save.settings.musicMuted);
    audio.setVolumes(save.settings.sfx * 0.75, save.settings.music * 0.5);

    let world = null;
    let mode = "story";
    let levelId = 1;
    let level = null;
    let localId = 0;
    let menuTheme = "jungle";
    let acc = 0;
    let hudAt = 0;
    let sceneAfter = null;
    const radioQueue = [];
    let radioLine = null;
    let radioT = 0;
    let radioKey = 0;
    let clearAt = null;
    let overAt = null;
    let endless = null;
    let endlessMeta = null; // { seed, unlockedThemes } the run was created with
    let carry = null; // endless: what the player brings into the next sector
    let session = null;
    let room = null;
    let discovery = null;
    let lobbyMeta = { code: "", link: "" };
    let matchEndAt = null;

    const settings = () => save.settings;

    /* --- helpers ------------------------------------------------------------ */

    const playerSpec = (slot = 0, over = {}) => {
      const lo = save.loadout;
      return {
        id: slot,
        slot,
        name:
          save.name ||
          ["Ember", "Cinder", "Anvil", "Ghost"][lo.skin ?? 0] ||
          "Ember",
        skin: lo.skin ?? 0,
        loadout: { weapons: [...lo.weapons], grenade: lo.grenade },
        mods: modsFrom(save),
        wmods: weaponModsFrom(save),
        ...over,
      };
    };

    const pushRadio = (id) => {
      const script = scriptOf(id);
      if (!script || script.scene) return;
      for (const line of script.lines)
        radioQueue.push({ ...line, key: ++radioKey });
    };
    const stepRadio = (dt) => {
      if (radioLine) {
        radioT -= dt;
        if (radioT <= 0) {
          radioLine = null;
          setRadio(null);
        }
      }
      if (!radioLine && radioQueue.length) {
        radioLine = radioQueue.shift();
        radioT = 1.4 + radioLine.text.length * 0.045;
        setRadio(radioLine);
      }
    };
    const clearRadio = () => {
      radioQueue.length = 0;
      radioLine = null;
      setRadio(null);
    };

    /* --- resume snapshots ------------------------------------------------- */

    const resumable = () =>
      !!world &&
      !session &&
      (mode === "story" || mode === "endless") &&
      world.phase === "play";
    /** Write the run's resumable state (level start, every checkpoint, each sector). */
    const saveRun = (stage = "play") => {
      if (!resumable()) return;
      const snap = {
        mode,
        levelId: mode === "story" ? level?.id : null,
        levelName: level?.name ?? "",
        world: captureWorld(world),
      };
      if (mode === "endless" && endless && endlessMeta) {
        const { world: _w, activeEvent: _e, ...run } = endless.run;
        snap.endless = { ...endlessMeta, run, carry, stage };
      }
      writeResume(snap);
    };
    const resumeLabel = (snap) => {
      if (!snap) return null;
      if (snap.mode === "endless")
        return `Endless · sector ${snap.endless?.run?.n ?? 1}`;
      const def = snap.levelId ? getLevel(snap.levelId) : null;
      return def
        ? `Mission ${def.id}${snap.world?.cp?.authored || snap.world?.cp?.auto ? " · checkpoint" : ""}`
        : null;
    };

    const showScene = (id, then) => {
      const script = scriptOf(id);
      if (!script || !script.scene) {
        then?.();
        return;
      }
      sceneAfter = () => {
        updateSave((s) => {
          s.seen = { ...s.seen, [id]: true };
        });
        save = loadSave();
        setScene(null);
        then?.();
      };
      setScene({ id, ...script });
      setUiState("cutscene");
    };

    const buildHud = () => {
      const w = world;
      if (!w) return null;
      const p = w.players.find((x) => x.id === localId) ?? w.players[0];
      if (!p) return null;
      const slot = p.weapons[p.cur];
      const wd = WEAPONS[slot.id];
      const oslot = p.weapons[1 - p.cur] ?? slot;
      const mag = Math.round(
        wd.mag * p.mods.mag * (p.wmods?.[wd.id]?.mag ?? 1),
      );
      const main = w.objectives?.find((o) => !o.optional && !o.done);
      let objective = main?.text ?? "";
      if (w.cam.lock && !w.boss) objective = "CLEAR THE AREA";
      if (w.boss && !w.boss.dead) objective = `DESTROY ${w.boss.name}`;
      if (w.exitOpen && w.phase === "play" && !main && w.mode !== "warzone")
        objective =
          w.mode === "endless"
            ? "REACH THE SECTOR EXIT"
            : "REACH THE EXTRACTION POINT";
      if (w.mode === "warzone" && w.matchPhase === "countdown")
        objective = `MATCH STARTS IN ${Math.ceil(w.countdownT ?? 0)}`;
      const mates = w.players
        .filter((o) => o !== p && o.team === p.team)
        .map((o) => ({
          id: o.id,
          name: o.name,
          hp: o.hp,
          hpMax: o.hpMax,
          dead: o.dead,
          downed: o.downed,
          respawn: o.dead ? Math.max(0, 4 + o.respawnT) : 0,
        }));
      let hint = p.downed
        ? "WAIT FOR A REVIVE"
        : p.reviving != null
          ? "REVIVING…"
          : null;
      if (session && session.status() === "stalled") hint = "RECONNECTING…";
      return {
        mode: w.mode,
        me: {
          name: p.name,
          hp: p.hp,
          hpMax: p.hpMax,
          armor: p.armor,
          armorMax: p.armorMax,
          kills: p.kills,
          deathsMatch: p.deathsMatch,
          score: p.score,
        },
        weapon: {
          name: wd.name,
          short: wd.short,
          color: wd.color,
          ammo: slot.ammo,
          mag,
          reserve: slot.reserve,
          temp: slot.temp,
          reloading:
            p.reloadT > 0 ? 1 - p.reloadT / Math.max(0.01, p.reloadTotal) : 0,
          charge: wd.charge ? p.charge : null,
        },
        other: { short: WEAPONS[oslot.id].short },
        grenades: p.grenades,
        grenadeCap: p.mods.grenadeCap,
        dashCharges: p.dashCharges,
        dashMax: p.mods.dashCharges,
        lives: w.lives,
        score: w.score,
        scrap: w.scrap,
        objective,
        mates,
        teamScores: w.teamScores ?? [0, 0],
        timer: w.matchTimer ?? 0,
        feed: w.feed ?? [],
        flags:
          w.mode === "warzone"
            ? w.props
                .filter((pr) => pr.capture)
                .map((pr) => ({ label: pr.label, owner: pr.capture.owner }))
            : null,
        wave: endless?.run.n ?? 0,
        dist: endless?.run.dist ?? 0,
        time: endless ? endless.run.time : w.levelTime,
        hint,
        countdown: w.countdown,
      };
    };

    /* --- world lifecycle ------------------------------------------------------ */

    const enterWorld = (w, wantMode, def) => {
      world = w;
      mode = wantMode;
      level = def;
      world.localTeam = world.players.find((p) => p.id === localId)?.team ?? 0;
      renderer.reset();
      renderer.resize();
      world.cam.w = renderer.view.bufW;
      world.cam.h = renderer.view.bufH;
      acc = 0;
      clearAt = null;
      overAt = null;
      matchEndAt = null;
      clearRadio();
      setResults(null);
      setGameOver(null);
      setBoard(null);
      pausedRef.current = false;
      setPaused(false);
      audio.setTheme(def?.music ?? def?.theme ?? "jungle");
      audio.setBase(wantMode === "warzone" ? 2 : 1);
      audio.startMusic(1, def?.music ?? def?.theme ?? "jungle");
      setHud(buildHud());
      setUiState("game");
      canvas.dataset.level = String(def?.id ?? "");
      saveRun(wantMode === "endless" ? "sector" : "play");
    };

    const startWorld = (def, wantMode, opts = {}) => {
      const specs = opts.specs ?? [playerSpec(0)];
      const w = createWorld({
        level: def,
        mode: wantMode,
        players: specs,
        seed: opts.seed ?? randomSeed(),
        opts: {
          lives: wantMode === "coop" ? 5 : 3,
          onUnlockWeapon: (wid) => unlockWeapon(wid),
          ...(opts.worldOpts ?? {}),
        },
      });
      localId = opts.localId ?? 0;
      opts.setup?.(w);
      enterWorld(w, wantMode, def);
      return w;
    };

    const startStory = (id) => {
      const def = getLevel(id);
      if (!def) return;
      levelId = id;
      menuTheme = def.theme;
      endless = null;
      const go = () => startWorld(def, "story");
      if (def.intro && !save.seen?.[def.intro]) showScene(def.intro, go);
      else go();
    };

    /* --- endless ---------------------------------------------------------------- */

    const unlockedThemes = () => {
      const done = save.completed;
      const list = ["jungle"];
      for (const ch of CHAPTERS)
        if (ch.levels.every((l) => done[l]) && !list.includes(ch.theme))
          list.push(ch.theme);
      // The next chapter's world joins once its first mission is done.
      for (const ch of CHAPTERS)
        if (done[ch.levels[0]] && !list.includes(ch.theme)) list.push(ch.theme);
      return list;
    };

    const startSector = (resume = null) => {
      const { def, opts } = endless.nextSector();
      const spec = playerSpec(0);
      startWorld(def, "endless", {
        worldOpts: { ...opts, lives: 3, scrapMul: 1 },
        seed: resume?.seed ?? randomSeed(),
        setup: (w) => {
          w.score = endless.run.score;
          w.scrap = endless.run.scrap;
          w.kills = endless.run.kills;
          if (carry) {
            const p = w.players[0];
            Object.assign(p.mods, carry.mods);
            p.hpMax = carry.hpMax;
            p.hp = Math.min(p.hpMax, carry.hp);
            p.armorMax = carry.armorMax;
            p.armor = carry.armor;
            p.weapons = carry.weapons;
            p.grenades = carry.grenades;
            p.secondWind = carry.secondWind;
            p.dashCharges = p.mods.dashCharges;
            w.lives = carry.lives;
          }
          w.scrapMul = carry?.scrapMul ?? 1;
          if (resume?.world) applyWorld(w, resume.world);
        },
      });
      menuTheme = def.theme;
      renderer.ingest(
        [
          {
            type: "event",
            title: `SECTOR ${endless.run.n}`,
            sub: def.theme.toUpperCase(),
          },
        ],
        world,
        localId,
      );
      void spec;
    };

    const startEndless = () => {
      endlessMeta = { seed: randomSeed(), unlockedThemes: unlockedThemes() };
      endless = createEndlessRun(endlessMeta);
      carry = null;
      startSector();
    };

    /** Rebuild an endless run from its snapshot: the same seed replays the same sectors. */
    const resumeEndless = (snap) => {
      const e = snap.endless;
      endlessMeta = { seed: e.seed, unlockedThemes: e.unlockedThemes };
      endless = createEndlessRun(endlessMeta);
      Object.assign(endless.run, e.run, {
        n: (e.run.n ?? 1) - 1,
        world: null,
        activeEvent: null,
        eventLeft: 0,
      });
      carry = e.carry ?? null;
      startSector({
        seed: snap.world.seed,
        world: e.stage === "boons" ? null : snap.world,
      });
      if (e.stage === "boons") sectorCleared();
    };

    const sectorCleared = () => {
      const p = world.players[0];
      carry = {
        mods: { ...p.mods },
        hpMax: p.hpMax,
        hp: p.hp,
        armorMax: p.armorMax,
        armor: p.armor,
        weapons: p.weapons.map((s) => ({ ...s })),
        grenades: p.grenades,
        secondWind: p.secondWind,
        lives: world.lives,
        scrapMul: world.scrapMul,
      };
      world.phase = "play";
      saveRun("boons");
      world.phase = "cleared";
      setBoons({ boons: endless.boonsFor(), run: { ...endless.run } });
      setUiState("boons");
      audio.setIntensity(0);
    };

    const pickBoon = (boon) => {
      const p = world.players[0];
      endless.takeBoon(boon, p, world);
      carry = {
        mods: { ...p.mods },
        hpMax: p.hpMax,
        hp: p.hp,
        armorMax: p.armorMax,
        armor: p.armor,
        weapons: p.weapons.map((s) => ({ ...s })),
        grenades: p.grenades,
        secondWind: p.secondWind,
        lives: world.lives,
        scrapMul: world.scrapMul,
      };
      setBoons(null);
      startSector();
    };

    /* --- results --------------------------------------------------------------- */

    const finishMission = () => {
      const ev = world.lastClear;
      if (mode === "endless") {
        sectorCleared();
        return;
      }
      const objectivesDone = ev.objectives.filter((o) => o.done).length;
      const { unlockedNew, newBest } = recordMission(level.id, {
        score: ev.score,
        time: ev.time,
        kills: ev.kills,
        scrap: ev.scrap,
        objectives: objectivesDone,
        total: ev.objectives.length,
        noDeaths: ev.noDeaths,
        deaths: world.players[0].deaths,
        boss: !!world.boss,
      });
      updateSave((s) => {
        const list = new Set(s.skinsUnlocked ?? [0, 1]);
        if (level.id >= 5) list.add(2);
        if (level.id >= 10) list.add(3);
        s.skinsUnlocked = [...list];
        if (mode === "coop")
          s.coop = { ...s.coop, missions: (s.coop?.missions ?? 0) + 1 };
      });
      save = loadSave();
      setSave(save);
      setResults({ ...ev, newBest, unlockedNew, coop: mode === "coop" });
      setUiState("results");
      audio.setIntensity(0);
      if (!session) clearResume();
    };

    const endGameOver = () => {
      const p = world.players.find((x) => x.id === localId) ?? world.players[0];
      if (mode === "endless" && endless) {
        const run = endless.summary(world);
        const { newBest } = recordEndless(run);
        save = loadSave();
        setSave(save);
        setGameOver({ ...run, newBest, mode });
        clearResume();
      } else {
        const kept = Math.round(world.scrap * 0.5);
        updateSave((s) => {
          s.scrap += kept;
          s.scrapEarned += kept;
        });
        save = loadSave();
        setSave(save);
        setGameOver({
          score: world.score,
          kills: world.kills,
          scrap: kept,
          mode,
          deaths: p.deaths,
        });
      }
      setUiState("over");
      audio.setIntensity(0);
    };

    const endMatch = () => {
      const board = scoreboard(world);
      const me = world.players.find((p) => p.id === localId);
      const won = board.winner === me?.team;
      const stats = world.stats?.[localId] ?? {
        kills: 0,
        deaths: 0,
        points: 0,
      };
      recordWarzone({
        won,
        draw: board.winner == null,
        kills: stats.kills,
        deaths: stats.deaths,
        score: stats.points,
        map: level?.name ?? "",
        scrap: Math.round(stats.points / 10) + (won ? 60 : 20),
      });
      save = loadSave();
      setSave(save);
      setBoard({
        ...board,
        localTeam: me?.team,
        isHost: session?.isHost ?? null,
      });
      setUiState("scoreboard");
      audio.setIntensity(0);
      session?.endMatch?.();
    };

    /* --- online --------------------------------------------------------------- */

    const publishLobby = () => {
      if (!session) return setLobby(null);
      setLobby({
        roster: { players: session.roster.players.map((p) => ({ ...p })) },
        settings: { ...session.roster.settings },
        code: lobbyMeta.code,
        link: lobbyMeta.link,
        isHost: !!session.isHost,
        selfPeer: room?.selfId ?? null,
        status: session.status(),
      });
    };

    const me = () => {
      const s = playerSpec(0);
      return {
        name: s.name,
        skin: s.skin,
        loadout: s.loadout,
        mods: s.mods,
        wmods: s.wmods,
      };
    };

    const onSessionStart = (w) => {
      localId = session.localId ?? session.myPid ?? 0;
      const def = w.level;
      enterWorld(
        w,
        session.roster.settings.mode === "warzone" ? "warzone" : "coop",
        def,
      );
      if (mode === "coop" && def?.intro && !save.seen?.[def.intro])
        pushRadio(def.intro);
      publishLobby();
    };

    const onSessionEnd = (why) => {
      const msg =
        why === "host"
          ? "The host left the room."
          : why === "timeout"
            ? "Lost the connection to the host."
            : null;
      if (msg) setNotice(msg);
      leaveOnline(true);
    };

    const leaveOnline = (silent) => {
      discovery?.leave();
      discovery = null;
      const s = session;
      session = null; // before leave(): a session callback must not re-enter
      s?.leave?.();
      room = null;
      world = null;
      setLobby(null);
      setBoard(null);
      clearRadio();
      audio.setBase(0);
      audio.setIntensity(0);
      setUiState("menu");
      void silent;
    };

    const hostRoom = async (wantMode, settingsIn) => {
      const code = genCode();
      lobbyMeta = { code, link: shareLink(code) };
      const handlers = {};
      room = await openRoom(code, {
        onPeerJoin: (p) => handlers.onPeerJoin?.(p),
        onPeerLeave: (p) => handlers.onPeerLeave?.(p),
        onMessage: (m, p) => handlers.onMessage?.(m, p),
        onError: () =>
          setNotice("Could not reach the relay. Check your connection."),
      });
      session = createHostSession({
        room,
        me: me(),
        mode: wantMode,
        settings: settingsIn,
        onRoster: publishLobby,
        onStart: onSessionStart,
        onEnd: onSessionEnd,
      });
      Object.assign(handlers, session.handlers);
      if (wantMode === "warzone") {
        try {
          discovery = await createDiscovery({
            mode: wantMode,
            size: settingsIn.teamSize,
            open: (id, h) => openRoom(id, { onMessage: h.onMessage }),
          });
          discovery.announce({
            code,
            map: settingsIn.map,
            size: settingsIn.teamSize,
          });
        } catch {}
      }
      setUiState("lobby");
      publishLobby();
      return code;
    };

    const joinRoom = async (codeRaw) => {
      const code = normalizeCode(codeRaw);
      if (!code) {
        setNotice("That is not a room code.");
        return false;
      }
      lobbyMeta = { code, link: shareLink(code) };
      const handlers = {};
      room = await openRoom(code, {
        onPeerJoin: (p) => handlers.onPeerJoin?.(p),
        onPeerLeave: (p) => handlers.onPeerLeave?.(p),
        onMessage: (m, p) => handlers.onMessage?.(m, p),
        onError: () =>
          setNotice("Could not reach the relay. Check your connection."),
      });
      session = createClientSession({
        room,
        me: me(),
        onRoster: publishLobby,
        onStart: onSessionStart,
        onEnd: onSessionEnd,
        onFull: (reason) => {
          setNotice(
            reason === "started"
              ? "That match already started."
              : "That room is full.",
          );
          leaveOnline(true);
        },
      });
      Object.assign(handlers, session.handlers);
      setUiState("lobby");
      publishLobby();
      return true;
    };

    const quickMatch = async (settingsIn) => {
      try {
        const d = await createDiscovery({
          mode: "warzone",
          size: settingsIn.teamSize,
          open: (id, h) => openRoom(id, { onMessage: h.onMessage }),
        });
        const code = await d.find(6000);
        d.leave();
        if (code) return joinRoom(code);
      } catch {}
      return hostRoom("warzone", settingsIn);
    };

    /* --- the loop ------------------------------------------------------------ */

    let raf = 0;
    let last = performance.now();
    const frame = (now) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;
      const state = uiRef.current;
      canvas.dataset.ui = state;
      const menuUp = state !== "game" || pausedRef.current;
      if (menuUp) {
        const showWorld =
          world &&
          (state === "results" ||
            state === "over" ||
            state === "boons" ||
            state === "scoreboard" ||
            (state === "game" && pausedRef.current));
        if (showWorld) {
          renderer.update(0, world, localId);
          renderer.draw(world, localId, { shake: false, flash: false });
        } else
          renderer.drawMenu(dt, menuTheme, {
            skin: PLAYER_SKINS[save.loadout?.skin ?? 0] ?? "riko",
            dim: state === "menu" ? 0.3 : 0.55,
          });
        // Online lobbies keep the wire alive while the menu is up.
        if (session && !world) session.frame?.(dt);
        return;
      }
      if (!world) return;
      if (blockedRef?.current && world.phase === "play" && !session) {
        api.current.togglePause(true);
        return;
      }
      if (controls.pausePressed()) {
        api.current.togglePause();
        return;
      }
      const fx = renderer.fx.state;
      if (fx.hitStop > 0 && !session) {
        fx.hitStop -= dt;
        renderer.update(dt * 0.15, world, localId);
        renderer.draw(world, localId, settings());
        return;
      }
      if (fx.hitStop > 0) fx.hitStop -= dt;
      const slow = fx.slowmo > 0 && !session ? 0.35 : 1;
      acc += dt * slow;
      let steps = 0;
      const inputs = {};
      while (acc >= DT && steps < 4) {
        acc -= DT;
        steps += 1;
        if (session) session.step(controls.read());
        else {
          inputs[localId] = controls.read();
          world.step(inputs);
        }
        const events = world.drain();
        renderer.ingest(events, world, localId);
        audio.ingest(events, world, localId);
        for (const ev of events) {
          if (ev.type === "dialogue") pushRadio(ev.id);
          else if (ev.type === "checkpoint") saveRun();
          else if (ev.type === "levelClear") {
            world.lastClear = ev;
            clearAt = mode === "endless" ? 1.2 : 2.4;
          } else if (ev.type === "gameOver") overAt = 1.6;
          else if (ev.type === "matchEnd") matchEndAt = 2.5;
          else if (ev.type === "bossStart" && !ev.mini && level?.id === 5)
            pushRadio("l5-arena");
        }
        endless?.step?.(world, events);
      }
      if (session) session.frame?.(dt);
      audio.frame(world, localId, dt);
      stepRadio(dt);
      if (clearAt != null) {
        clearAt -= dt;
        if (clearAt <= 0) {
          clearAt = null;
          finishMission();
        }
      }
      if (overAt != null) {
        overAt -= dt;
        if (overAt <= 0) {
          overAt = null;
          endGameOver();
        }
      }
      if (matchEndAt != null) {
        matchEndAt -= dt;
        if (matchEndAt <= 0) {
          matchEndAt = null;
          endMatch();
        }
      }
      if (now - hudAt >= 100) {
        hudAt = now;
        setHud(buildHud());
      }
      renderer.update(dt, world, localId);
      renderer.draw(world, localId, settings());
      const meP = world.players.find((p) => p.id === localId);
      if (meP) {
        canvas.dataset.x = String(Math.round(meP.x));
        canvas.dataset.hp = String(Math.round(meP.hp));
      }
      canvas.dataset.phase = world.phase;
    };

    /* --- api for React handlers ------------------------------------------- */

    api.current = {
      startStory,
      startEndless,
      /** Pick the saved run back up at its last checkpoint. */
      resumeRun: ({ paused = false } = {}) => {
        const snap = loadResume();
        if (!snap) return false;
        try {
          if (snap.mode === "story") {
            const def = getLevel(snap.levelId);
            if (!def) throw new Error("level");
            levelId = def.id;
            menuTheme = def.theme;
            endless = null;
            carry = null;
            startWorld(def, "story", {
              seed: snap.world.seed,
              setup: (w) => applyWorld(w, snap.world),
            });
          } else if (snap.mode === "endless" && snap.endless)
            resumeEndless(snap);
          else throw new Error("mode");
        } catch {
          clearResume();
          world = null;
          setUiState("menu");
          return false;
        }
        if (paused && world && uiRef.current === "game") {
          pausedRef.current = true;
          setPaused(true);
          audio.setIntensity(0);
        }
        return true;
      },
      resumeInfo: () => {
        const snap = loadResume();
        const label = resumeLabel(snap);
        return label ? { label, mode: snap.mode } : null;
      },
      clearRun: clearResume,
      pickBoon,
      hostRoom,
      joinRoom,
      quickMatch,
      leaveOnline,
      lobbyReady: (ready) => {
        if (!session || session.isHost) return;
        session.setReady(ready);
      },
      lobbyTeam: (team) => {
        if (!session) return;
        if (session.isHost) session.setMe({ team });
        else
          session.setReady(
            session.roster.players.find((p) => p.peer === room.selfId)?.ready ??
              false,
            { team },
          );
      },
      lobbySkin: (skin) => {
        if (!session) return;
        updateSave((s) => {
          s.loadout = { ...s.loadout, skin };
        });
        save = loadSave();
        setSave(save);
        if (session.isHost) session.setMe({ skin });
        else
          session.setReady(
            session.roster.players.find((p) => p.peer === room.selfId)?.ready ??
              false,
            { skin },
          );
      },
      lobbySettings: (patch) => session?.isHost && session.setSettings(patch),
      startMatch: () =>
        session?.isHost && session.canStart() && session.start(),
      backToLobby: () => {
        if (!session) return;
        session.backToLobby?.();
        world = null;
        setBoard(null);
        setResults(null);
        setUiState("lobby");
        publishLobby();
        audio.setBase(0);
      },
      get world() {
        return world;
      },
      togglePause: (force) => {
        if (uiRef.current !== "game" || !world || world.phase !== "play")
          return;
        if (session) return;
        const next = force === true ? true : !pausedRef.current;
        pausedRef.current = next;
        setPaused(next);
        if (next) audio.setIntensity(0);
        else audio.setBase(mode === "warzone" ? 2 : 1);
      },
      restart: () => {
        if (mode === "story") startWorld(level, "story");
        else if (mode === "endless") startEndless();
      },
      retryCheckpoint: () => {
        if (!world || mode !== "story") return;
        world.phase = "play";
        world.lives = world.livesMax;
        world.noDeaths = false;
        world.combo = 0;
        world.overT = 0;
        const cp = world.checkpoints[world.cpIndex];
        world.players.forEach((p, i) =>
          respawnPlayer(world, p, cp.x - i * 16, cp.y, { inv: 2.5 }),
        );
        setGameOver(null);
        pausedRef.current = false;
        setPaused(false);
        audio.setBase(1);
        setUiState("game");
      },
      toMenu: () => {
        if (session) {
          leaveOnline(true);
          return;
        }
        world = null;
        endless = null;
        carry = null;
        pausedRef.current = false;
        setPaused(false);
        setResults(null);
        setGameOver(null);
        setBoons(null);
        setBoard(null);
        clearRadio();
        audio.setBase(0);
        audio.setIntensity(0);
        audio.setTheme("menu");
        setUiState("menu");
      },
      showScene,
      endScene: () => {
        const fn = sceneAfter;
        sceneAfter = null;
        if (fn) fn();
        else {
          setScene(null);
          setUiState("menu");
        }
      },
      pushRadio,
      unlockedThemes,
      setMenuTheme: (t) => {
        menuTheme = t;
      },
      applySettings: (s) => {
        save = loadSave();
        audio.setSfxMuted(s.sfxMuted);
        audio.setMusicMuted(s.musicMuted);
        audio.setVolumes(s.sfx * 0.75, s.music * 0.5);
      },
      refreshSave: () => {
        save = loadSave();
      },
      click: () => audio.kit.click(),
      confirm: () => audio.kit.confirm(),
      back: () => audio.kit.back(),
      buy: () => audio.kit.buy(),
      denied: () => audio.kit.denied(),
      unlock: audio.unlock,
      touch: controls.touch,
      // Touch controls shown: lift the drawn world clear of the thumbs.
      setTouchView: (on) => {
        renderer.view.padY = on ? 44 : 0;
      },
      resize: () => resize(),
      audio,
      renderer,
      controls,
      levelId: () => levelId,
      level: () => level,
      mode: () => mode,
      session: () => session,
    };

    /* --- wiring -------------------------------------------------------------- */

    const onMetaKey = (event) => {
      if (event.repeat) return;
      const state = uiRef.current;
      if (
        (event.code === "KeyP" || event.code === "Escape") &&
        state === "game"
      ) {
        event.stopPropagation();
        api.current.togglePause();
      } else if (event.code === "Escape" && state === "menu") {
        event.stopPropagation();
        closeRef.current();
      }
    };
    const onBlur = () => {
      if (uiRef.current === "game" && !pausedRef.current && !session)
        api.current.togglePause(true);
    };
    const resize = () => {
      if (renderer.resize() && world) {
        world.cam.w = renderer.view.bufW;
        world.cam.h = renderer.view.bufH;
      }
    };
    resize();
    raf = requestAnimationFrame(frame);
    controls.attach();
    window.addEventListener("resize", resize);
    const ro =
      typeof ResizeObserver !== "undefined" && canvas.parentElement
        ? new ResizeObserver(() => resize())
        : null;
    ro?.observe(canvas.parentElement);
    window.addEventListener("keydown", onMetaKey, true);
    window.addEventListener("pointerdown", audio.unlock, true);
    window.addEventListener("blur", onBlur);
    document.addEventListener("visibilitychange", onBlur);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    audio.setTheme("menu");
    audio.startMusic(0, "menu");
    clientId();
    // A refresh mid-run comes back to the run, paused at its last checkpoint.
    let invite = false;
    try {
      invite = !!new URLSearchParams(window.location.search).get("room");
    } catch {}
    if (!invite && loadResume())
      queueMicrotask(() => api.current.resumeRun({ paused: true }));

    window.__roguefire = {
      get world() {
        return world;
      },
      get ui() {
        return uiRef.current;
      },
      get audio() {
        return audio.state();
      },
      get session() {
        return session;
      },
      api: api.current,
      renderer,
      assets,
      frame,
      bot: createBotBrain, // tests can let a bot drive the local player
    };

    return () => {
      cancelAnimationFrame(raf);
      controls.detach();
      window.removeEventListener("resize", resize);
      ro?.disconnect();
      window.removeEventListener("keydown", onMetaKey, true);
      window.removeEventListener("pointerdown", audio.unlock, true);
      window.removeEventListener("blur", onBlur);
      document.removeEventListener("visibilitychange", onBlur);
      document.body.style.overflow = previousOverflow;
      discovery?.leave();
      session?.leave?.();
      delete window.__roguefire;
      audio.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}

export { TEAM };
