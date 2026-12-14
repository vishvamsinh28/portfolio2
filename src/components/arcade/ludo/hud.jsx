"use client";

import { cn } from "@/lib/utils";
import { useEffect, useState } from "react";

import { progressOf } from "./engine";
import { GUJARATI_DIGITS } from "./kodi";
import { KodiTray } from "./kodi-tray";
import { Token } from "./pieces";
import { colorOf } from "./theme";
import { Btn, bodyClass, displayClass } from "./ui-kit";

/** Everything around the board while a game is on: the players, whose
 *  turn it is, the kodi readout, the tray and the big throw button. */

export function PlayerChips({ state, vertical = false, className, myClientId = null, roster = null }) {
  return (
    <div className={cn("flex gap-1.5", vertical ? "flex-col" : "flex-row flex-wrap justify-center", className)}>
      {state.players.map((p) => {
        const col = colorOf(p.color);
        const prog = progressOf(state, p.id);
        const active = state.current === p.id && state.phase !== "over";
        const won = state.winner === p.id;
        const mine = !!myClientId && p.clientId === myClientId;
        const seat = roster ? roster.find((r) => r.clientId === p.clientId) : null;
        const away = !!seat && !p.out && p.kind === "human" && seat.connected === false;
        const hosting = !!seat?.host;
        const strikes = p.strikes || 0;
        const maxStrikes = state.rules.maxStrikes || 0;
        return (
          <div
            key={p.id}
            className={cn(
              "flex items-center gap-1.5 rounded-full py-1 pl-1 pr-2.5 transition-all duration-300",
              vertical ? "w-full" : "",
              active || won ? "scale-[1.03]" : p.out ? "opacity-45" : "opacity-80",
            )}
            style={{
              background: active || won ? "rgba(0,0,0,.45)" : "rgba(0,0,0,.25)",
              boxShadow: active || won ? `inset 0 0 0 1.5px ${col.light}, 0 0 14px -2px ${col.glow}` : "inset 0 0 0 1px rgba(201,162,74,.28)",
            }}
          >
            <span className={cn("relative block shrink-0", vertical ? "size-8" : "size-6")}>
              <Token color={p.color} className="size-full" />
            </span>
            <span className="flex min-w-0 flex-col leading-none">
              <span className={cn(displayClass, "truncate uppercase tracking-[0.04em] text-[#f4e6c8]", vertical ? "text-[14px]" : "text-[12px]", away && "opacity-60")}>
                {p.name}
                {p.kind === "ai" && <span className={cn(bodyClass, "ml-1.5 text-[10px] font-bold tracking-wide text-[#e2c98f]/70")}>AI</span>}
                {mine && (
                  <span className={cn(bodyClass, "ml-1.5 rounded-full px-1.5 text-[9px] font-bold uppercase tracking-wide text-[#2a1708]")} style={{ background: "#ead088" }}>
                    you
                  </span>
                )}
                {hosting && <span className={cn(bodyClass, "ml-1.5 text-[10px] font-bold tracking-wide text-[#c9a24a]/80")}>host</span>}
                {away && <span className={cn(bodyClass, "ml-1.5 text-[10px] font-bold tracking-wide text-[#e2c98f]/60")}>away</span>}
                {p.out && <span className={cn(bodyClass, "ml-1.5 text-[10px] font-bold tracking-wide text-[#ff8f7a]/80")}>out</span>}
              </span>
              <span className="mt-1 flex items-center gap-1">
                {p.out && <span className={cn(bodyClass, "text-[10px] font-semibold leading-none text-[#e2c98f]/60")}>out of the game</span>}
                {!p.out && strikes > 0 && (
                  <span className={cn(bodyClass, "mr-1 text-[10px] font-bold leading-none text-[#ff8f7a]")} title="Turns skipped on the clock">
                    ⏱ {strikes}
                    {maxStrikes > 0 ? `/${maxStrikes}` : ""}
                  </span>
                )}
                {!p.out && Array.from({ length: prog.total }, (_, i) => {
                  const home = i < prog.home;
                  const out = !home && i < prog.home + prog.out;
                  return (
                    <span
                      key={i}
                      className="block size-1.5 rounded-full"
                      style={{
                        background: home ? "#ead088" : out ? col.light : "rgba(255,255,255,.22)",
                        boxShadow: home ? "0 0 4px #ead088" : "none",
                      }}
                    />
                  );
                })}
                {!p.out && (
                  <span className={cn(bodyClass, "ml-1 text-[10px] font-semibold leading-none text-[#e2c98f]/80")}>
                    {prog.home}/{prog.total}
                  </span>
                )}
              </span>
            </span>
          </div>
        );
      })}
    </div>
  );
}

/** Seconds left on a deadline, ticking; null without one. */
function useCountdown(deadline) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!deadline) return undefined;
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [deadline]);
  return deadline ? Math.max(0, Math.ceil((deadline - now) / 1000)) : null;
}

/** Online: the turn clock. Brass while there's time, red and pulsing at the end. */
export function TurnClock({ ui, className }) {
  const live = ui.deadline > 0 && !ui.frozen && (ui.phase === "throw" || ui.phase === "select");
  const left = useCountdown(live ? ui.deadline : 0);
  if (left == null) return null;
  const urgent = left <= 10;
  return (
    <span
      className={cn(displayClass, "rounded-full px-2 py-0.5 text-[13px] tabular-nums tracking-[0.06em]", urgent ? "ludo-urgent text-[#fff0e8]" : "text-[#2a1708]", className)}
      style={{
        background: urgent ? "#c8321f" : "#ead088",
        boxShadow: urgent ? "0 0 12px rgba(200,50,31,.65)" : "0 2px 0 #8a6a24",
      }}
      aria-label={`${left} seconds left`}
    >
      {left}s
    </span>
  );
}

/** A short notice over the table (someone's back, someone's out). */
export function TableToast({ toast }) {
  if (!toast) return null;
  return (
    <div
      key={toast.id}
      className="pointer-events-none absolute inset-x-0 z-30 flex justify-center px-4"
      style={{ top: "max(3.6rem, calc(env(safe-area-inset-top) + 3.2rem))" }}
    >
      <span
        className={cn(bodyClass, "ludo-fade-up rounded-full px-3.5 py-1.5 text-[13px] font-semibold text-[#f4e6c8]")}
        style={{ background: "rgba(0,0,0,.6)", boxShadow: "inset 0 0 0 1px rgba(201,162,74,.45)" }}
      >
        {toast.text}
      </span>
    </div>
  );
}

export function TurnRibbon({ ui, className }) {
  const banner = ui.banner;
  if (!banner) return null;
  const col = colorOf(banner.color);
  return (
    <div className={cn("relative flex h-9 items-center justify-center overflow-hidden", className)}>
      <TurnClock ui={ui} className="absolute right-0 top-1/2 -translate-y-1/2" />
      <div
        key={banner.text}
        className={cn(displayClass, "ludo-fade-up rounded-full px-5 py-1 text-[15px] uppercase tracking-[0.08em] text-[#fff8e8]")}
        style={{
          background: `linear-gradient(180deg, ${col.light}, ${col.dark})`,
          boxShadow: `0 3px 0 0 ${col.dark}, inset 0 1px 0 rgba(255,255,255,.35), 0 0 22px -4px ${col.glow}`,
          textShadow: "0 1px 0 rgba(0,0,0,.35)",
        }}
      >
        {banner.text}
      </div>
    </div>
  );
}

export function Readout({ ui, className }) {
  const digit = ui.kodi ? GUJARATI_DIGITS[ui.kodi] : null;
  return (
    <div className={cn("flex flex-col items-center text-center", className)}>
      {/* Keyed on the text so each new line rises in; plain CSS, no presence bookkeeping. */}
      <div
        key={ui.message || "blank"}
        data-ludo="message"
        className={cn(displayClass, "ludo-fade-up flex items-baseline gap-2 text-[20px] uppercase tracking-[0.06em] text-[#f4e6c8]")}
        style={{ textShadow: "0 2px 0 #2a160a, 0 6px 16px rgba(0,0,0,.5)" }}
      >
        {ui.message || "\u00a0"}
        {digit && (
          <span className={cn(bodyClass, "rounded-md px-1.5 text-[15px] font-bold text-[#2a1708]")} style={{ background: "#ead088" }}>
            {digit}
          </span>
        )}
      </div>
      <p
        key={ui.sub || "blank"}
        data-ludo="sub"
        className={cn(bodyClass, "ludo-fade-up mt-0.5 min-h-5 text-[14px] leading-5 text-[#e2c98f]/85")}
      >
        {ui.sub || "\u00a0"}
      </p>
    </div>
  );
}

export function ThrowRow({ state, ui, animator, speed, local = true, onThrow, onLand, onSettled, shellWidth = 34, className }) {
  const me = state.players[state.current];
  const canThrow = ui.phase === "throw" && me.kind === "human" && local && !ui.paused && !ui.frozen && state.phase !== "over";
  const busy = ui.phase === "throwing";
  let label = "Throw kodi";
  if (state.phase === "over") label = `${state.players[state.winner].name} wins`;
  else if (ui.frozen) label = "On hold";
  else if (busy) label = "Throwing…";
  else if (ui.phase === "select") label = me.kind === "ai" || !local ? `${me.name} moves` : "Pick a piece";
  else if (ui.phase === "moving") label = "Moving…";
  else if (ui.phase === "nomove") label = "No move";
  else if (ui.phase === "throw" && (me.kind === "ai" || !local)) label = `${me.name} throws`;
  return (
    <div className={cn("flex flex-col items-stretch gap-2.5", className)}>
      <div className="flex justify-center">
        <KodiTray
          shells={ui.shells}
          throwId={ui.throwId}
          result={ui.throwResult}
          animator={animator}
          speed={speed}
          onLand={onLand}
          onSettled={onSettled}
          shellWidth={shellWidth}
          className="relative z-30"
        />
      </div>
      <Btn data-ludo="throw" primary={canThrow} disabled={!canThrow} onClick={onThrow} className={cn("w-full", busy && "translate-y-[2px]")}>
        {label}
      </Btn>
    </div>
  );
}
