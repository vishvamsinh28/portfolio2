"use client";

import { cn } from "@/lib/utils";
import { Bar, HudButton, pixel } from "./kit";

/**
 * The in-game HUD. Story/endless: health, armour, lives, weapon and
 * ammo, grenades, scrap, score and the current objective. Multiplayer
 * adds teammates, team scores, the match timer and the kill feed. The
 * boss bar, banners and damage numbers are drawn on the canvas.
 */

const fmtTime = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

export function Hud({ hud, onPause, stop, touch, touchState, touchMode }) {
  if (!hud) return null;
  const me = hud.me;
  const w = hud.weapon;
  const other = hud.other;
  const mp = hud.mode === "coop" || hud.mode === "warzone";
  // On touch, tapping the weapon panel swaps guns — pulse the shared
  // touch state like any other button so the sim sees a clean edge.
  // data-hold-control cancels the touch (no iOS magnifier / Android
  // menu), which also kills :active — data-pressed carries the look.
  const swapPress = touchMode && touchState
    ? {
        "data-hold-control": "",
        onPointerDown: (e) => {
          e.preventDefault();
          e.currentTarget.setAttribute("data-pressed", "");
          touchState.swap = true;
        },
        onPointerUp: (e) => {
          e.currentTarget.removeAttribute("data-pressed");
          touchState.swap = false;
        },
        onPointerCancel: (e) => {
          e.currentTarget.removeAttribute("data-pressed");
          touchState.swap = false;
        },
        onPointerLeave: (e) => {
          e.currentTarget.removeAttribute("data-pressed");
          touchState.swap = false;
        },
      }
    : null;
  return (
    <div className="pointer-events-none absolute inset-0 z-10 select-none" onPointerDown={stop}>
      {/* Top-left: the player. */}
      <div className="absolute left-3 flex flex-col gap-1.5" style={{ top: "max(0.75rem, env(safe-area-inset-top))" }}>
        <div className="flex items-end gap-2">
          <div className="w-[132px]">
            <div className="mb-0.5 flex items-baseline justify-between">
              <span className={cn(pixel.className, "text-[7px] text-white/70")}>{me.name}</span>
              <span className={cn(pixel.className, "text-[7px]", me.hp / me.hpMax < 0.3 ? "text-[#ff3a5a]" : "text-white")}>{Math.ceil(me.hp)}</span>
            </div>
            <Bar value={me.hp} max={me.hpMax} color={me.hp / me.hpMax < 0.3 ? "#ff3a5a" : "#43dd85"} segments={Math.max(4, Math.round(me.hpMax / 25))} h={10} />
            {me.armorMax > 0 || me.armor > 0 ? <Bar value={me.armor} max={Math.max(me.armorMax, me.armor, 1)} color="#8ab8ff" h={6} className="mt-1 w-[100px]" /> : null}
          </div>
          {hud.mode !== "warzone" && (
            <div className="flex gap-0.5 pb-0.5">
              {Array.from({ length: Math.max(0, Math.min(6, hud.lives)) }).map((_, i) => (
                <span key={i} className="block size-2 bg-[#ff6b35] shadow-[0_0_4px_rgba(255,107,53,.6)]" />
              ))}
            </div>
          )}
        </div>
        {/* Weapon panel — on touch, a tap swaps to the other gun. */}
        <div
          className={cn(
            "flex items-center gap-2 border-2 border-[#0d0a14] bg-[#12141c]/80 px-2 py-1.5",
            swapPress && "pointer-events-auto select-none active:translate-y-[1px] active:border-[#7cf5ff]/60 data-[pressed]:translate-y-[1px] data-[pressed]:border-[#7cf5ff]/60",
          )}
          {...swapPress}
        >
          <div className="flex flex-col">
            <span className={cn(pixel.className, "text-[8px] uppercase leading-3")} style={{ color: w.color }}>
              {w.name}
              {w.temp ? <span className="ml-1 text-[6px] text-white/50">PICKUP</span> : null}
            </span>
            <div className="flex items-baseline gap-1.5">
              <span className={cn(pixel.className, "text-[14px] leading-4", w.ammo === 0 ? "text-[#ff3a5a]" : "text-white")}>{w.charge != null ? `${w.ammo}` : w.ammo}</span>
              <span className={cn(pixel.className, "text-[7px] text-white/45")}>/ {w.mag}</span>
              {w.reserve !== Infinity && <span className={cn(pixel.className, "text-[7px] text-[#ffe38a]")}>+{w.reserve}</span>}
            </div>
            {w.reloading > 0 ? <Bar value={w.reloading} max={1} color="#ffe38a" h={4} className="mt-0.5 w-[70px]" /> : null}
          </div>
          <div className="ml-1 flex flex-col items-end gap-1 border-l border-white/10 pl-2">
            <span className={cn(pixel.className, "text-[6px] uppercase text-white/45")}>
              {other.short}
              {swapPress ? <span className="ml-1 text-[#7cf5ff]/80">TAP</span> : null}
            </span>
            <div className="flex items-center gap-1">
              {Array.from({ length: hud.grenadeCap }).map((_, i) => (
                <span key={i} className={cn("block size-[7px] rounded-full border border-[#0d0a14]", i < hud.grenades ? "bg-[#9dbf6b]" : "bg-white/10")} />
              ))}
            </div>
            {hud.dashMax > 1 || hud.dashCharges < hud.dashMax ? (
              <div className="flex gap-0.5">
                {Array.from({ length: hud.dashMax }).map((_, i) => (
                  <span key={i} className={cn("block h-1 w-3", i < hud.dashCharges ? "bg-[#7cf5ff]" : "bg-white/15")} />
                ))}
              </div>
            ) : null}
          </div>
        </div>
        {/* Teammates. */}
        {mp &&
          hud.mates.map((m) => (
            <div key={m.id} className="flex items-center gap-2">
              <span className={cn(pixel.className, "w-[52px] truncate text-[6px]", m.dead ? "text-white/30" : m.downed ? "text-[#ff6b6b]" : "text-[#7cf5ff]")}>{m.name}</span>
              <Bar value={m.hp} max={m.hpMax} color={m.downed ? "#ff6b6b" : "#43dd85"} h={6} className="w-[70px]" />
              {m.downed && <span className={cn(pixel.className, "text-[6px] text-[#ff6b6b]")}>DOWN</span>}
              {m.dead && <span className={cn(pixel.className, "text-[6px] text-white/40")}>{m.respawn > 0 ? `${Math.ceil(m.respawn)}s` : "KO"}</span>}
            </div>
          ))}
      </div>

      {/* Top-right: score, scrap, pause. */}
      <div className="absolute right-3 flex items-start gap-2" style={{ top: "max(0.75rem, env(safe-area-inset-top))" }}>
        <div className="flex flex-col items-end gap-0.5 pt-1">
          {hud.mode !== "warzone" && (
            <>
              <span className={cn(pixel.className, "text-[10px] text-white")}>{hud.score.toLocaleString()}</span>
              <span className={cn(pixel.className, "text-[7px] text-[#ffd23e]")}>◆ {hud.scrap}</span>
              {hud.mode === "endless" && <span className={cn(pixel.className, "text-[7px] text-[#ff7ad9]")}>WAVE {hud.wave}</span>}
              {hud.mode === "endless" && <span className={cn(pixel.className, "text-[6px] text-white/50")}>{Math.round(hud.dist)}m · {fmtTime(hud.time)}</span>}
            </>
          )}
          {hud.mode === "warzone" && (
            <div className="flex flex-col items-end">
              <span className={cn(pixel.className, "text-[7px] text-white/60")}>K {me.kills} · D {me.deathsMatch}</span>
              <span className={cn(pixel.className, "text-[7px] text-[#ffd23e]")}>{me.score} PTS</span>
            </div>
          )}
        </div>
        <div className="pointer-events-auto flex items-center gap-1.5">
          <HudButton label="Pause" onClick={onPause}>
            <svg viewBox="0 0 14 14" className="size-3.5 fill-current">
              <rect x="2" y="2" width="3.5" height="10" />
              <rect x="8.5" y="2" width="3.5" height="10" />
            </svg>
          </HudButton>
        </div>
      </div>

      {/* Top-centre: objective, or the warzone scoreboard strip. */}
      <div className="absolute left-1/2 flex -translate-x-1/2 flex-col items-center gap-1" style={{ top: "max(0.75rem, env(safe-area-inset-top))" }}>
        {hud.countdown != null && (
          <span className={cn(pixel.className, "text-[14px]", hud.countdown < 20 ? "text-[#ff3a5a]" : "text-[#ffd23e]")} style={{ textShadow: "2px 2px 0 #0d0a14" }}>
            {fmtTime(Math.max(0, hud.countdown))}
          </span>
        )}
        {hud.mode === "warzone" ? (
          <div className="flex items-center gap-3 border-2 border-[#0d0a14] bg-[#12141c]/85 px-3 py-1.5">
            <span className={cn(pixel.className, "text-[10px] text-[#ff6b35]")}>{hud.teamScores[0]}</span>
            <span className={cn(pixel.className, "text-[9px]", hud.timer < 30 ? "text-[#ff3a5a]" : "text-white")}>{fmtTime(hud.timer)}</span>
            <span className={cn(pixel.className, "text-[10px] text-[#3a7aff]")}>{hud.teamScores[1]}</span>
          </div>
        ) : hud.objective ? (
          <span className={cn(pixel.className, "max-w-[280px] text-center text-[6px] uppercase leading-3 text-white/70")} style={{ textShadow: "1px 1px 0 #0d0a14" }}>
            {hud.objective}
          </span>
        ) : null}
        {hud.mode === "warzone" && hud.flags?.length ? (
          <div className="flex gap-1.5">
            {hud.flags.map((f) => (
              <span key={f.label} className={cn(pixel.className, "border border-[#0d0a14] px-1.5 py-0.5 text-[6px]")} style={{ background: f.owner === 2 ? "#ff6b35" : f.owner === 3 ? "#3a7aff" : "rgba(255,255,255,0.15)", color: f.owner ? "#0d0a14" : "#fff" }}>
                {f.label}
              </span>
            ))}
          </div>
        ) : null}
      </div>

      {/* Kill feed. */}
      {mp && hud.feed?.length ? (
        <div className="absolute right-3 top-[64px] flex flex-col items-end gap-0.5">
          {hud.feed.map((f) => (
            <span key={f.id} className={cn(pixel.className, "text-[6px] text-white/80")} style={{ textShadow: "1px 1px 0 #0d0a14" }}>
              <span style={{ color: f.killerTeam === 2 ? "#ff6b35" : f.killerTeam === 3 ? "#3a7aff" : "#7cf5ff" }}>{f.killer}</span>
              <span className="text-white/40"> {f.how} </span>
              <span style={{ color: f.victimTeam === 2 ? "#ff6b35" : f.victimTeam === 3 ? "#3a7aff" : "#ff6b6b" }}>{f.victim}</span>
            </span>
          ))}
        </div>
      ) : null}

      {/* Bottom-left hint line (tutorial / interact prompts). */}
      {hud.hint ? (
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2" style={{ bottom: "max(0.75rem, env(safe-area-inset-bottom))" }}>
          <span className={cn(pixel.className, "text-[6px] uppercase text-[#ffd23e]")} style={{ textShadow: "1px 1px 0 #0d0a14" }}>
            {hud.hint}
          </span>
        </div>
      ) : null}
      {touch}
    </div>
  );
}
