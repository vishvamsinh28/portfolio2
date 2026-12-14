"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useLayoutEffect, useRef, useState } from "react";

import { useArcadeShell } from "../shared/use-arcade-shell";
import { getLevel } from "./content/levels/index";
import {
  buyGrenade,
  buyTrack,
  buyWeapon,
  buyWeaponMod,
} from "./content/upgrades";
import {
  loadSave,
  resetSave,
  setSettings,
  updateSave,
} from "./progression/save";
import { Cutscene, Radio } from "./ui/dialogue";
import { Hud } from "./ui/hud";
import { Button, HudButton, Panel, Screen, SoundGlyph, pixel } from "./ui/kit";
import { BoonScreen, EndlessScreen } from "./ui/screens/endless";
import {
  LobbyScreen,
  NetBanner,
  OnlineHome,
  ScoreboardScreen,
} from "./ui/screens/lobby";
import { LoadoutScreen } from "./ui/screens/loadout";
import {
  CreditsScreen,
  GameOverScreen,
  MenuScreen,
  PauseScreen,
  ResultsScreen,
  SettingsScreen,
} from "./ui/screens/menu";
import { StoryScreen } from "./ui/screens/story";
import { UpgradesScreen } from "./ui/screens/upgrades";
import { TouchControls } from "./ui/touch";
import { useRoguefireLoop } from "./use-roguefire";

export { RoguefireBanner, RoguefireCard, RoguefireIcon } from "./store-front";

// A phone or tablet held upright: the game is drawn sideways into the
// portrait window, so the player never has to rotate the device.
const PORTRAIT_PHONE =
  "(hover: none) and (pointer: coarse) and (orientation: portrait)";
("(hover: none) and (pointer: coarse) and (orientation: portrait) and (max-width: 560px)");

/**
 * RogueFire — the arcade's run-and-gun. A 30-mission campaign, an
 * endless run, online co-op and Warzone. The simulation lives in
 * ./engine (headless, sim-tested), rendering in ./render, sound in
 * ./audio, networking in ./net, the runtime loop in ./use-roguefire;
 * this component owns screens, buttons and the save.
 */
export function RoguefireGame({ onClose }) {
  const canvasRef = useRef(null);
  const uiRef = useRef("menu");
  const pausedRef = useRef(false);
  const api = useRef({});
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  const [ui, setUi] = useState("menu");
  const [paused, setPaused] = useState(false);
  const [hud, setHud] = useState(null);
  const [radio, setRadio] = useState(null);
  const [scene, setScene] = useState(null);
  const [results, setResults] = useState(null);
  const [gameOver, setGameOver] = useState(null);
  const [boons, setBoons] = useState(null);
  const [lobby, setLobby] = useState(null);
  const [board, setBoard] = useState(null);
  const [notice, setNotice] = useState(null);
  const [save, setSaveState] = useState(null); // loaded after mount: the save lives in localStorage
  const [pauseSettings, setPauseSettings] = useState(false);
  const [touchMode, setTouchMode] = useState(false);
  const [rotated, setRotated] = useState(false);
  const [vp, setVp] = useState({ w: 0, h: 0 });
  const [onlineMode, setOnlineMode] = useState("coop");
  const [busy, setBusy] = useState(false);
  const [roomCode, setRoomCode] = useState("");
  const [resumeInfo, setResumeInfo] = useState(null);

  const setUiState = (value) => {
    uiRef.current = value;
    setUi(value);
  };
  const setSave = (s) => setSaveState({ ...s });

  useArcadeShell();
  const blockedRef = useRef(false);

  // Orientation and touch preference. A portrait phone gets the rotated
  // surface; a landscape phone or any desktop fills the window as is.
  useEffect(() => {
    const mq = window.matchMedia(PORTRAIT_PHONE);
    const coarse = window.matchMedia("(hover: none) and (pointer: coarse)");
    const sync = () => {
      setRotated(mq.matches);
      setVp({ w: window.innerWidth, h: window.innerHeight });
      const pref = loadSave().settings.touch;
      setTouchMode(pref === "on" || (pref === "auto" && coarse.matches));
    };
    sync();
    mq.addEventListener("change", sync);
    window.addEventListener("resize", sync);
    window.visualViewport?.addEventListener("resize", sync);
    return () => {
      mq.removeEventListener("change", sync);
      window.removeEventListener("resize", sync);
      window.visualViewport?.removeEventListener("resize", sync);
    };
  }, []);

  useEffect(() => {
    setSaveState(loadSave());
    // An invite link lands straight in the join screen with the code filled in.
    try {
      const code = new URLSearchParams(window.location.search).get("room");
      if (code) {
        setRoomCode(code.toUpperCase());
        setOnlineMode("coop");
        setUiState("online");
        window.history.replaceState(null, "", window.location.pathname);
      }
    } catch {}
  }, []);

  useEffect(() => {
    if (ui === "menu") setResumeInfo(api.current.resumeInfo?.() ?? null);
  }, [ui]);

  // Thumbs cover the bottom corners, so the renderer lifts the world
  // clear of them whenever the touch controls are on screen.
  useEffect(() => {
    api.current.setTouchView?.(touchMode);
  }, [touchMode]);

  // Playing on touch goes fullscreen (Android hides its bars; iPhone has
  // no element fullscreen and simply ignores this). Entering flows from
  // a tap — deploy, resume — so the gesture requirement is met; back at
  // the base, or on close, the browser chrome returns.
  const playing = ui === "game" || ui === "cutscene";
  useEffect(() => {
    if (playing && touchMode && !document.fullscreenElement) {
      try {
        document.documentElement
          .requestFullscreen?.({ navigationUI: "hide" })
          ?.catch(() => {});
      } catch {}
    } else if (ui === "menu" && document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => {});
    }
  }, [playing, ui, touchMode]);
  useEffect(
    () => () => {
      if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
    },
    [],
  );

  useRoguefireLoop({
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
    fontFamily: pixel.style.fontFamily,
  });

  /* --- handlers -------------------------------------------------------------- */

  const click = () => api.current.click?.();
  const go = (state) => {
    click();
    setUiState(state);
  };
  const stop = (event) => event.stopPropagation();
  const mutate = (fn) => {
    const s = updateSave(fn);
    api.current.refreshSave?.();
    setSave(s);
    return s;
  };
  const changeSettings = (patch) => {
    const s = setSettings(patch);
    api.current.applySettings?.(s);
    setSave(loadSave());
    const coarse = window.matchMedia(
      "(hover: none) and (pointer: coarse)",
    ).matches;
    setTouchMode(s.touch === "on" || (s.touch === "auto" && coarse));
  };
  const deploy = (id) => {
    api.current.confirm?.();
    api.current.startStory(id);
  };
  const buy = (fn) => {
    let ok = false;
    mutate((s) => {
      ok = fn(s);
    });
    if (ok) api.current.buy?.();
    else api.current.denied?.();
  };
  const online = async (fn) => {
    setBusy(true);
    setNotice(null);
    try {
      await fn();
    } catch (e) {
      setNotice("Could not connect. Try again in a moment.");
      api.current.leaveOnline?.(true);
    }
    setBusy(false);
  };

  const showChrome = ui !== "game" && ui !== "cutscene";
  const level = api.current.level?.() ?? null;
  const mode = api.current.mode?.() ?? "story";
  const inSession = !!api.current.session?.();

  // The surface everything lives in. Rotated: a landscape box (window
  // height wide, window width tall) turned a quarter turn clockwise so
  // it exactly covers the portrait window.
  const sideways = rotated && vp.w > 0;
  const surfaceStyle = sideways
    ? {
        position: "absolute",
        top: 0,
        left: 0,
        width: vp.h,
        height: vp.w,
        transform: "rotate(90deg) translateY(-100%)",
        transformOrigin: "top left",
      }
    : { position: "absolute", inset: 0 };
  const topInset = sideways
    ? "max(0.875rem, env(safe-area-inset-right))"
    : "max(0.875rem, env(safe-area-inset-top))";

  // The canvas re-measures its surface the moment the rotation or the
  // window size changes, without waiting for a resize observer.
  useLayoutEffect(() => {
    api.current.resize?.();
  }, [sideways, vp.w, vp.h]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.18 }}
      className="game-surface fixed inset-0 z-[120] overflow-hidden bg-[#05060a]"
      data-rotated={sideways ? "1" : "0"}
    >
      <div style={surfaceStyle} className="overflow-hidden">
        <canvas ref={canvasRef} className="absolute inset-0 size-full" />

        {ui === "game" && !paused && hud && (
          <Hud
            hud={hud}
            onPause={() => api.current.togglePause()}
            stop={stop}
            touchState={api.current.touch}
            touchMode={touchMode}
            touch={
              <TouchControls
                touch={api.current.touch}
                visible={touchMode}
                rotated={sideways}
              />
            }
          />
        )}
        {ui === "game" && !paused && <Radio line={radio} top={touchMode} />}
        {ui === "game" && lobby && <NetBanner status={lobby.status} />}

        {showChrome && (
          <div
            className="absolute right-4 z-20 flex items-center gap-2"
            style={{ top: topInset }}
            onPointerDown={stop}
          >
            {save && (
              <HudButton
                label={save.settings.sfxMuted ? "Unmute" : "Mute"}
                onClick={() =>
                  changeSettings({
                    sfxMuted: !save.settings.sfxMuted,
                    musicMuted: !save.settings.sfxMuted,
                  })
                }
              >
                <SoundGlyph muted={save.settings.sfxMuted} />
              </HudButton>
            )}
            <HudButton
              label="Exit game"
              onClick={() => {
                api.current.leaveOnline?.(true);
                onClose();
              }}
            >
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

        {notice && (
          <div
            className="pointer-events-auto absolute left-1/2 top-16 z-40 -translate-x-1/2"
            onPointerDown={stop}
          >
            <Panel className="flex items-center gap-3 px-3 py-2">
              <span
                className={`${pixel.className} text-[7px] uppercase text-[#ffd23e]`}
              >
                {notice}
              </span>
              <Button small onClick={() => setNotice(null)}>
                OK
              </Button>
            </Panel>
          </div>
        )}

        <AnimatePresence>
          {ui === "menu" && save && (
            <Screen key="menu">
              <MenuScreen
                save={save}
                onStory={() => go("story")}
                onEndless={() => go("endless")}
                onCoop={() => {
                  setOnlineMode("coop");
                  go("online");
                }}
                onWarzone={() => {
                  setOnlineMode("warzone");
                  go("online");
                }}
                onLoadout={() => go("loadout")}
                onUpgrades={() => go("upgrades")}
                onSettings={() => go("settings")}
                onCredits={() => go("credits")}
                onContinue={() => {
                  api.current.confirm?.();
                  if (!api.current.resumeRun?.()) setResumeInfo(null);
                }}
                resume={resumeInfo}
                stop={stop}
              />
            </Screen>
          )}
          {ui === "story" && save && (
            <Screen key="story" wide>
              <StoryScreen
                save={save}
                onDeploy={deploy}
                onLoadout={() => go("loadout")}
                onBack={() => go("menu")}
                stop={stop}
              />
            </Screen>
          )}
          {ui === "loadout" && save && (
            <Screen key="loadout" wide>
              <LoadoutScreen
                save={save}
                onChange={(patch) => mutate((s) => Object.assign(s, patch))}
                onBack={() => go("menu")}
                stop={stop}
              />
            </Screen>
          )}
          {ui === "upgrades" && save && (
            <Screen key="upgrades" wide>
              <UpgradesScreen
                save={save}
                onBuyTrack={(t) => buy((s) => buyTrack(s, t))}
                onBuyWeapon={(id) => buy((s) => buyWeapon(s, id))}
                onBuyGrenade={(id) => buy((s) => buyGrenade(s, id))}
                onBuyMod={(w, m) => buy((s) => buyWeaponMod(s, w, m))}
                onBack={() => go("menu")}
                stop={stop}
              />
            </Screen>
          )}
          {ui === "settings" && save && (
            <Screen key="settings" wide>
              <SettingsScreen
                settings={save.settings}
                onChange={changeSettings}
                onReset={() => {
                  resetSave();
                  api.current.clearRun?.();
                  api.current.refreshSave?.();
                  setSave(loadSave());
                }}
                onBack={() => go("menu")}
                stop={stop}
              />
            </Screen>
          )}
          {ui === "credits" && (
            <Screen key="credits" wide>
              <CreditsScreen onBack={() => go("menu")} stop={stop} />
            </Screen>
          )}
          {ui === "endless" && save && (
            <Screen key="endless">
              <EndlessScreen
                save={save}
                themes={api.current.unlockedThemes?.() ?? ["jungle"]}
                onStart={() => {
                  api.current.confirm?.();
                  api.current.startEndless();
                }}
                onBack={() => go("menu")}
                stop={stop}
              />
            </Screen>
          )}
          {ui === "boons" && boons && (
            <Screen key="boons">
              <BoonScreen
                boons={boons.boons}
                run={boons.run}
                onPick={(b) => {
                  api.current.confirm?.();
                  api.current.pickBoon(b);
                }}
                stop={stop}
              />
            </Screen>
          )}
          {ui === "online" && save && (
            <Screen key="online" wide>
              <OnlineHome
                mode={onlineMode}
                save={save}
                initialCode={roomCode}
                busy={busy}
                error={null}
                onCreate={(settings) =>
                  online(() => api.current.hostRoom(onlineMode, settings))
                }
                onJoin={(code) => online(() => api.current.joinRoom(code))}
                onQuick={(settings) =>
                  online(() => api.current.quickMatch(settings))
                }
                onBack={() => go("menu")}
                stop={stop}
              />
            </Screen>
          )}
          {ui === "lobby" && save && lobby && (
            <Screen key="lobby" wide>
              <LobbyScreen
                lobby={lobby}
                save={save}
                onReady={(r) => api.current.lobbyReady(r)}
                onTeam={(t) => api.current.lobbyTeam(t)}
                onSkin={(s) => api.current.lobbySkin(s)}
                onSettings={(p) => api.current.lobbySettings(p)}
                onStart={() => {
                  api.current.confirm?.();
                  api.current.startMatch();
                }}
                onLeave={() => {
                  click();
                  api.current.leaveOnline();
                }}
                stop={stop}
              />
            </Screen>
          )}
          {ui === "game" && paused && save && (
            <Screen key="paused" wide={pauseSettings}>
              {pauseSettings ? (
                <SettingsScreen
                  settings={save.settings}
                  onChange={changeSettings}
                  onBack={() => setPauseSettings(false)}
                  inGame
                  stop={stop}
                />
              ) : (
                <PauseScreen
                  mode={mode}
                  onResume={() => api.current.togglePause()}
                  onRestart={() => {
                    click();
                    api.current.restart();
                  }}
                  onSettings={() => setPauseSettings(true)}
                  onQuit={() => {
                    click();
                    api.current.toMenu();
                  }}
                  stop={stop}
                />
              )}
            </Screen>
          )}
          {ui === "results" && results && level && (
            <Screen key="results">
              <ResultsScreen
                results={results}
                level={level}
                nextUnlocked={
                  !inSession && level.id < 30 && !!getLevel(level.id + 1)
                }
                onContinue={() => {
                  click();
                  if (inSession) {
                    api.current.backToLobby();
                    return;
                  }
                  const outro = level.outro;
                  api.current.toMenu();
                  if (outro && !save.seen?.[outro])
                    api.current.showScene(outro, () => setUiState("story"));
                  else setUiState("story");
                }}
                onReplay={() => {
                  click();
                  if (inSession) api.current.backToLobby();
                  else api.current.startStory(level.id);
                }}
                onNext={() => {
                  click();
                  const outro = level.outro;
                  const next = level.id + 1;
                  if (outro && !save.seen?.[outro])
                    api.current.showScene(outro, () =>
                      api.current.startStory(next),
                    );
                  else api.current.startStory(next);
                }}
                stop={stop}
              />
            </Screen>
          )}
          {ui === "over" && gameOver && (
            <Screen key="over">
              <GameOverScreen
                stats={gameOver}
                mode={gameOver.mode}
                onCheckpoint={
                  gameOver.mode === "story" && !inSession
                    ? () => {
                        click();
                        api.current.retryCheckpoint();
                      }
                    : null
                }
                onRestart={() => {
                  click();
                  if (inSession) api.current.backToLobby();
                  else api.current.restart();
                }}
                onQuit={() => {
                  click();
                  api.current.toMenu();
                }}
                stop={stop}
              />
            </Screen>
          )}
          {ui === "scoreboard" && board && (
            <Screen key="scoreboard" wide>
              <ScoreboardScreen
                board={board}
                localTeam={board.localTeam}
                isHost={board.isHost}
                onAgain={() => {
                  click();
                  api.current.backToLobby();
                }}
                onLeave={() => {
                  click();
                  api.current.leaveOnline();
                }}
                stop={stop}
              />
            </Screen>
          )}
          {ui === "cutscene" && scene && (
            <Cutscene
              key={scene.id}
              scene={scene}
              onEnd={() => api.current.endScene()}
              stop={stop}
            />
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}
