"use client";

import { motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";

import { RotateGate } from "../shared/rotate-gate";
import { useArcadeShell } from "../shared/use-arcade-shell";
import { createAudio } from "./audio";
import {
  DEFAULT_SETTINGS,
  clearLocalGame,
  loadLocalGame,
  loadNames,
  loadOnlineName,
  loadRecord,
  loadSettings,
  saveLocalGame,
  saveNames,
  saveOnlineName,
  saveSettings,
} from "./keys";
import { resolveRules } from "./rules";
import {
  AwayToast,
  HostDownOverlay,
  LobbyScreen,
  MenuScreen,
  OnlineScreen,
  OutToast,
  PauseScreen,
  RulesScreen,
  SettingsScreen,
  SetupScreen,
  VictoryScreen,
} from "./screens";
import { TokenDefs } from "./pieces";
import { Table } from "./table";
import { AI_NAMES } from "./theme";
import { TABLE_BG, displayClass } from "./ui-kit";
import { useLudo } from "./use-ludo";
import { HOST_GRACE_MS, useOnline } from "./use-online";

export { LudoBanner, LudoCard, LudoIcon } from "./store-front";

/**
 * Ludo — the arcade's board game. Four cowrie shells for dice,
 * four pieces each, a cross-shaped race board on a walnut table. The
 * rules live in ./engine (pure, sim-tested), the computer players in
 * ./ai, the turn runtime in ./use-ludo, online tables in
 * ./use-online; this component owns the screens and the settings.
 * Leaving is the browser's back button — the game is its own route,
 * and a reload of that route walks back into whatever game was on: a
 * local one from its save here, an online table through use-online.
 */
export function LudoGame() {
  const [screen, setScreen] = useState("menu"); // menu | setup | rules | settings | online | lobby | game
  const [overlay, setOverlay] = useState(null); // in-game: null | pause | rules | settings
  const [setupMode, setSetupMode] = useState("local");
  const [settings, setSettingsState] = useState(DEFAULT_SETTINGS);
  const [record, setRecord] = useState({ games: 0, wins: 0 });
  const [humanNames, setHumanNames] = useState([]);
  const [notice, setNotice] = useState("");
  const [onlineName, setOnlineName] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const settingsRef = useRef(DEFAULT_SETTINGS);
  const audioRef = useRef(null);

  const game = useLudo({ settingsRef, audioRef });
  const online = useOnline({
    game,
    settingsRef,
    onEnterGame: () => {
      clearLocalGame();
      setOverlay(null);
      setNotice("");
      setScreen("game");
    },
    onLeft: (message) => {
      setOverlay(null);
      setNotice(message || "");
      setRecord(loadRecord());
      setScreen("menu");
    },
    // A link with a room code lands on the online screen; the hook joins
    // by itself when it knows the name (which is also how a reload rejoins).
    onBoot: (code) => {
      setJoinCode(code);
      setScreen("online");
    },
  });
  const { net } = online;
  const { state, ui } = game.view;
  const inGame = screen === "game" && !!state;
  const onlineGame = inGame && net.status === "playing";
  const localGame = inGame && !onlineGame;
  const mySeat = onlineGame ? state.players.find((p) => p.clientId === net.myId) : null;
  const meOut = !!mySeat?.out;

  // A local game is saved after every action and cleared when it ends,
  // so a reload lands back on the board. (Online tables save themselves.)
  useEffect(() => {
    if (!localGame) return;
    if (state.phase === "over") {
      clearLocalGame();
      return;
    }
    const snap = game.actions.snapshot();
    if (snap) saveLocalGame({ state: snap.state, startedAt: ui.startedAt });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [localGame, state, ui.phaseKey]);


  // The lobby follows the room; a failed join lands back on the online form.
  useEffect(() => {
    if (net.status === "lobby") setScreen("lobby");
    else if (net.status === "idle") setScreen((s) => (s === "lobby" ? "online" : s));
  }, [net.status]);

  // Phones play upright; the runtime pauses itself behind the gate.
  const { landscape } = useArcadeShell();
  useEffect(() => {
    if (screen !== "game") return;
    if (landscape) game.actions.setPaused(true);
    else if (!overlay) game.actions.setPaused(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [landscape]);
  // Offline, a hidden tab is a paused game: the clock waits until you're back.
  const hiddenRef = useRef(false);
  useEffect(() => {
    const onVisibility = () => {
      const hidden = document.visibilityState === "hidden";
      if (hidden === hiddenRef.current) return;
      hiddenRef.current = hidden;
      if (!localGame) return;
      if (hidden) game.actions.setPaused(true);
      else if (!overlay && !landscape) game.actions.setPaused(false);
    };
    onVisibility(); // a game picked up in a background tab starts paused
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [localGame, overlay]);

  useEffect(() => {
    const stored = loadSettings();
    settingsRef.current = stored;
    setSettingsState(stored);
    setRecord(loadRecord());
    setHumanNames(loadNames());
    const savedName = loadOnlineName();
    setOnlineName(savedName);
    const audio = createAudio();
    audio.setSfxMuted(!stored.sound);
    audio.setMusicMuted(!stored.music);
    audioRef.current = audio;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    // No room in the link: pick up the local game that was on, if any.
    try {
      const room = new URLSearchParams(window.location.search).get("room");
      const saved = room ? null : loadLocalGame();
      if (saved) {
        game.actions.loadLocal(saved.state, saved.startedAt);
        setOverlay(null);
        setScreen("game");
      }
    } catch {}

    return () => {
      audio.dispose();
      audioRef.current = null;
      document.body.style.overflow = previousOverflow;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** Any deliberate tap may start the audio context and the room tone. */
  const poke = () => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.unlock();
    if (settingsRef.current.music) audio.startMusic();
  };

  const updateSettings = (patch) => {
    const next = { ...settingsRef.current, ...patch };
    settingsRef.current = next;
    setSettingsState(next);
    saveSettings(next);
    const audio = audioRef.current;
    if (audio) {
      audio.setSfxMuted(!next.sound);
      audio.setMusicMuted(!next.music);
      if (next.music) {
        audio.unlock();
        audio.startMusic();
      }
    }
  };
  const toggleSound = () => {
    updateSettings({ sound: !settingsRef.current.sound });
    audioRef.current?.kit.click();
  };
  const toggleMusic = () => updateSettings({ music: !settingsRef.current.music });

  const click = () => {
    poke();
    audioRef.current?.kit.click();
  };

  const go = (next) => {
    click();
    setNotice("");
    setScreen(next);
  };

  /* --- local games ---------------------------------------------------- */

  const startGame = (players) => {
    click();
    const names = players.filter((p) => p.kind === "human").map((p) => p.name);
    if (names.length) {
      saveNames(names);
      setHumanNames(names);
    }
    setOverlay(null);
    setNotice("");
    setScreen("game");
    game.actions.start({ players });
  };

  const quickGame = () =>
    startGame([
      {
        name: humanNames[0] && !AI_NAMES.includes(humanNames[0]) && !/^Player \d$/.test(humanNames[0]) ? humanNames[0] : "You",
        color: "red",
        kind: "human",
      },
      { name: AI_NAMES[0], color: "blue", kind: "ai", diff: settingsRef.current.aiLevel },
    ]);

  const openSetup = (mode) => {
    setSetupMode(mode);
    go("setup");
  };

  const toMenu = () => {
    click();
    game.actions.stop();
    clearLocalGame();
    setOverlay(null);
    setNotice("");
    setRecord(loadRecord());
    setScreen("menu");
  };

  /* --- online tables -------------------------------------------------- */

  const rememberName = () => {
    const name = onlineName.trim().slice(0, 12);
    saveOnlineName(name);
    setOnlineName(name);
    return name;
  };
  const hostTable = () => {
    click();
    const name = rememberName();
    if (name) online.host(name);
  };
  const joinTable = () => {
    click();
    const name = rememberName();
    if (name) online.join(joinCode, name);
  };
  const leaveOnline = () => {
    click();
    online.leave();
  };
  const backFromOnline = () => {
    if (net.status === "idle") go("menu");
    else leaveOnline();
  };
  const renameOnline = (name) => {
    saveOnlineName(name);
    setOnlineName(name);
    online.setName(name);
  };

  /* --- in-game ------------------------------------------------------- */

  const pause = () => {
    click();
    game.actions.setPaused(true);
    setOverlay("pause");
  };
  const resume = () => {
    click();
    setOverlay(null);
    game.actions.setPaused(false);
  };
  const leaveGame = onlineGame ? leaveOnline : toMenu;
  const playAgain = () => {
    click();
    if (onlineGame) online.playAgain();
    else game.actions.restart();
  };

  // Desktop keys: Esc pauses or steps back, Enter / Space throws.
  const keyRef = useRef(null);
  keyRef.current = { screen, overlay, inGame, phase: ui.phase, netStatus: net.status };
  useEffect(() => {
    const onKey = (event) => {
      if (event.defaultPrevented) return;
      const tag = event.target?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      const k = keyRef.current;
      if (event.key === "Escape") {
        if (k.inGame) {
          if (k.overlay === "pause") resume();
          else if (k.overlay) {
            click();
            setOverlay("pause");
          } else if (k.phase !== "over") pause();
        } else if (k.screen === "rules" || k.screen === "settings" || k.screen === "setup") {
          go("menu");
        } else if (k.screen === "online" && k.netStatus === "idle") {
          go("menu");
        }
      } else if ((event.key === "Enter" || event.key === " ") && k.inGame && !k.overlay) {
        event.preventDefault();
        game.actions.throwKodi();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pickMenu = (key) => {
    if (key === "quick") quickGame();
    else if (key === "local") openSetup("local");
    else if (key === "online") go("online");
    else if (key === "battle") openSetup("battle");
    else if (key === "rules") go("rules");
    else if (key === "settings") go("settings");
  };

  return (
    // No exit animation on the root: unmount must never wait on a
    // requestAnimationFrame tick (a hidden tab never fires one).
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.18 }}
      className="game-surface fixed inset-0 z-[120] overflow-hidden"
      style={TABLE_BG}
    >
      {/* The token gradients, defined once for every screen that draws a goti. */}
      <TokenDefs />

      {/* A faint warm spotlight over the table. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{ background: "radial-gradient(ellipse at 50% 20%, rgba(255,214,150,.10), transparent 60%)" }}
      />

      {inGame && (
        <motion.div
          key={ui.gameId}
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="absolute inset-0"
        >
          <Table
            game={game}
            settings={settings}
            online={onlineGame ? net : null}
            onMenu={pause}
            onToggleSound={toggleSound}
            onToggleMusic={toggleMusic}
          />
        </motion.div>
      )}

      {/* Online: who's away (the clock handles their turns), whether we're
          out, and — the one thing that stops the table — a missing host. */}
      {onlineGame && ui.phase !== "over" && !overlay && !net.hostDown && (
        <AwayToast players={net.players} isHost={online.isHost} onReplace={(id) => online.replaceWithAi(id)} onRemove={(id) => online.removePlayer(id)} />
      )}
      {onlineGame && ui.phase !== "over" && !overlay && !net.hostDown && meOut && <OutToast reason={mySeat.outReason} onLeave={leaveOnline} />}
      {onlineGame && !overlay && net.hostDown && <HostDownOverlay net={net} graceMs={HOST_GRACE_MS} onLeave={leaveOnline} />}

      {screen === "menu" && (
          <MenuScreen
            key="menu"
            record={record}
            settings={settings}
            notice={notice}
            onSelect={pickMenu}
            onToggleSound={toggleSound}
            onToggleMusic={toggleMusic}
          />
        )}
        {screen === "setup" && (
          <SetupScreen
            key={`setup-${setupMode}`}
            mode={setupMode}
            humanNames={humanNames}
            aiLevel={settings.aiLevel}
            onStart={startGame}
            onBack={() => go("menu")}
          />
        )}
        {screen === "rules" && <RulesScreen key="rules" rules={resolveRules(settings.rules)} onBack={() => go("menu")} />}
        {screen === "settings" && <SettingsScreen key="settings" settings={settings} onChange={updateSettings} onBack={() => go("menu")} />}
        {screen === "online" && (
          <OnlineScreen
            key="online"
            name={onlineName}
            onName={setOnlineName}
            code={joinCode}
            onCode={setJoinCode}
            status={net.status}
            error={net.error}
            onHost={hostTable}
            onJoin={joinTable}
            onBack={backFromOnline}
          />
        )}
        {screen === "lobby" && (
          <LobbyScreen
            key="lobby"
            net={net}
            isHost={online.isHost}
            link={online.link}
            aiLevel={settings.aiLevel}
            onStart={() => {
              click();
              online.startGame();
            }}
            onLeave={leaveOnline}
            onAddComputer={() => {
              click();
              online.addComputer();
            }}
            onRemove={(id) => online.removeComputer(id)}
            onCycleColor={() => {
              click();
              online.cycleColor();
            }}
            onName={renameOnline}
          />
        )}

        {inGame && overlay && (
          <div
            key={`overlay-${overlay}`}
            className="ludo-fade-in absolute inset-0 z-40"
            style={{ background: "rgba(20,10,4,.74)", backdropFilter: "blur(4px)" }}
          >
            {overlay === "pause" && (
              <PauseScreen
                settings={settings}
                online={onlineGame}
                isHost={online.isHost}
                onResume={resume}
                onRules={() => {
                  click();
                  setOverlay("rules");
                }}
                onSettings={() => {
                  click();
                  setOverlay("settings");
                }}
                onRestart={() => {
                  click();
                  setOverlay(null);
                  game.actions.restart();
                }}
                onMenu={leaveGame}
                onToggleSound={toggleSound}
                onToggleMusic={toggleMusic}
              />
            )}
            {overlay === "rules" && (
              <RulesScreen
                rules={state.rules}
                onBack={() => {
                  click();
                  setOverlay("pause");
                }}
              />
            )}
            {overlay === "settings" && (
              <SettingsScreen
                settings={settings}
                onChange={updateSettings}
                inGame
                onBack={() => {
                  click();
                  setOverlay("pause");
                }}
              />
            )}
          </div>
        )}

        {inGame && ui.phase === "over" && !overlay && (
          <VictoryScreen
            key={`victory-${ui.gameId}`}
            state={state}
            elapsed={Date.now() - ui.startedAt}
            online={onlineGame}
            isHost={online.isHost}
            onAgain={playAgain}
            onMenu={leaveGame}
          />
        )}

      {landscape && <RotateGate fontClass={displayClass} accent="#ead088" />}
    </motion.div>
  );
}
