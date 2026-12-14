"use client";

import { cn } from "@/lib/utils";
import { useEffect, useState } from "react";

import { BoardView } from "./board-view";
import { PlayerChips, Readout, TableToast, ThrowRow, TurnRibbon } from "./hud";
import { SPEEDS } from "./keys";
import { IconBtn, MenuGlyph, MusicGlyph, SoundGlyph, bodyClass, displayClass } from "./ui-kit";

/**
 * The table while a game is on. Phones stack it: players across the
 * top, the board, then the readout, tray and throw button within thumb
 * reach. Desktops sit the board on the left and everything else in a
 * column beside it.
 */
const DESKTOP = "(min-width: 1024px)";

/** True on desktop-sized viewports; tracks resizes. Client-only. */
function useIsDesktop() {
  const [wide, setWide] = useState(() => typeof window !== "undefined" && window.matchMedia(DESKTOP).matches);
  useEffect(() => {
    const mq = window.matchMedia(DESKTOP);
    const sync = () => setWide(mq.matches);
    sync();
    // The media query's own event is the precise signal; resize and
    // orientation cover the browsers that only announce one of them.
    mq.addEventListener("change", sync);
    window.addEventListener("resize", sync);
    window.addEventListener("orientationchange", sync);
    return () => {
      mq.removeEventListener("change", sync);
      window.removeEventListener("resize", sync);
      window.removeEventListener("orientationchange", sync);
    };
  }, []);
  return wide;
}

export function Table({ game, settings, online = null, onMenu, onToggleSound, onToggleMusic }) {
  const { state, ui } = game.view;
  // One layout at a time: rendering both would run two kodi trays and
  // sound every shell landing twice.
  const desktop = useIsDesktop();
  const speed = (SPEEDS[settings.speed] || SPEEDS.normal).throw;
  const local = game.isLocal(state.current);
  const chipProps = online ? { myClientId: online.myId, roster: online.players } : {};

  const controls = (
    <div className="flex shrink-0 items-center gap-1.5 lg:gap-2">
      <IconBtn label={settings.sound ? "Mute sound" : "Unmute sound"} active={settings.sound} onClick={onToggleSound} className="size-9 lg:size-10">
        <SoundGlyph muted={!settings.sound} />
      </IconBtn>
      <IconBtn label={settings.music ? "Music off" : "Music on"} active={settings.music} onClick={onToggleMusic} className="size-9 lg:size-10">
        <MusicGlyph muted={!settings.music} />
      </IconBtn>
      <IconBtn label="Menu" onClick={onMenu} className="size-9 lg:size-10">
        <MenuGlyph />
      </IconBtn>
    </div>
  );

  const throwRow = (wide) => (
    <ThrowRow
      state={state}
      ui={ui}
      animator={game.animator}
      speed={speed}
      local={local}
      onThrow={game.actions.throwKodi}
      onLand={game.actions.onShellLand}
      onSettled={game.actions.onThrowSettled}
      shellWidth={wide ? 40 : 34}
      className="w-full"
    />
  );

  return (
    <div
      className="absolute inset-0 flex flex-col lg:flex-row lg:items-stretch lg:justify-center lg:gap-8 lg:px-10"
      data-phase={ui.phase}
      data-turn={state.current}
    >
      <TableToast toast={ui.toast} />
      {/* Phone: players and controls across the top. */}
      {!desktop && (
        <div
          className="flex shrink-0 items-start justify-between gap-2 px-3 pb-1"
          style={{ paddingTop: "max(0.6rem, env(safe-area-inset-top))" }}
        >
          <PlayerChips state={state} className="min-w-0 flex-1 justify-start" {...chipProps} />
          {controls}
        </div>
      )}

      <div className="min-h-0 min-w-0 flex-1 px-2 py-1 lg:flex lg:items-center lg:justify-end lg:py-8">
        <BoardView game={game} className="size-full lg:aspect-square lg:h-full lg:w-auto lg:max-w-full" />
      </div>

      {/* Phone: the readout, tray and button at the bottom. */}
      {!desktop && (
        <div
          className="flex shrink-0 flex-col items-stretch gap-2 px-4 pt-1"
          style={{ paddingBottom: "max(0.9rem, env(safe-area-inset-bottom))" }}
        >
          <TurnRibbon ui={ui} state={state} />
          <Readout ui={ui} />
          {throwRow(false)}
        </div>
      )}

      {/* Desktop: the side column. */}
      {desktop && (
        <div className="flex w-[380px] shrink-0 flex-col justify-center gap-5 py-8">
          <div className="flex items-center justify-between">
            <div>
              <p className={cn(displayClass, "text-[22px] uppercase leading-none tracking-[0.05em] text-[#f4e6c8]")} style={{ textShadow: "0 2px 0 #2a160a" }}>
                Ludo
              </p>
            </div>
            {controls}
          </div>
          <PlayerChips state={state} vertical {...chipProps} />
          <div className="rounded-2xl p-4" style={{ background: "rgba(0,0,0,.28)", boxShadow: "inset 0 0 0 1px rgba(201,162,74,.3)" }}>
            <TurnRibbon ui={ui} state={state} />
            <Readout ui={ui} className="mt-2" />
            <div className="mt-4">{throwRow(true)}</div>
          </div>
        </div>
      )}
    </div>
  );
}
