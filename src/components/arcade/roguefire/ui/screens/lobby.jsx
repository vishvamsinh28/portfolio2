"use client";

import { cn } from "@/lib/utils";
import { useEffect, useState } from "react";
import { getLevel } from "../../content/levels/index";
import { WARZONE_MAPS } from "../../content/warzone-maps";
import { TEAM } from "../../core/constants";
import { Portrait } from "../dialogue";
import { Button, Chip, Divider, Heading, Label, Panel, Reveal, Row, Tabs, TextField, pixel } from "../kit";

const SKINS = ["riko", "nadia", "deke", "sable"];
const SKIN_NAMES = ["Ember", "Cinder", "Anvil", "Ghost"];

export function OnlineHome({ mode, save, initialCode = "", busy, error, onCreate, onJoin, onQuick, onBack, stop }) {
  const [code, setCode] = useState(initialCode);
  const [teamSize, setTeamSize] = useState(2);
  const [map, setMap] = useState("yard");
  const [levelId, setLevelId] = useState(Math.min(save.unlocked, 30));
  useEffect(() => {
    if (initialCode) setCode(initialCode);
  }, [initialCode]);
  const wz = mode === "warzone";
  return (
    <div className="flex w-full flex-col items-center gap-3 pt-6" onPointerDown={stop}>
      <Heading size="lg">{wz ? "Warzone" : "Co-op"}</Heading>
      <Label className="text-center">{wz ? "Two teams, five minutes, most points wins. Bots fill empty seats." : "Two players, the whole campaign. Revive each other. Share the code."}</Label>
      {error && <span className={cn(pixel.className, "text-[7px] text-[#ff6b6b]")}>{error}</span>}
      <Reveal className="w-full">
        <Panel className="flex w-full flex-col gap-2 p-3">
          <Label>Host a room</Label>
          {wz ? (
            <>
              <div className="flex items-center justify-between gap-2">
                <Label>Teams</Label>
                <Tabs small value={String(teamSize)} onChange={(v) => setTeamSize(Number(v))} options={[2, 3, 4].map((n) => ({ key: String(n), label: `${n}v${n}` }))} />
              </div>
              <div className="flex items-center justify-between gap-2">
                <Label>Map</Label>
                <Tabs small value={map} onChange={setMap} options={WARZONE_MAPS.map((m) => ({ key: m.id, label: m.name }))} />
              </div>
            </>
          ) : (
            <div className="flex items-center justify-between gap-2">
              <Label>Mission</Label>
              <select data-selectable value={levelId} onChange={(e) => setLevelId(Number(e.target.value))} className={cn(pixel.className, "border-2 border-[#0d0a14] bg-[#0d0a14]/70 px-2 py-1.5 text-[7px] uppercase text-white")}>
                {Array.from({ length: Math.min(save.unlocked, 30) }).map((_, i) => (
                  <option key={i + 1} value={i + 1}>
                    {i + 1}. {getLevel(i + 1)?.name}
                  </option>
                ))}
              </select>
            </div>
          )}
          <Button primary full disabled={busy} onClick={() => onCreate(wz ? { teamSize, map } : { level: levelId })}>
            {busy ? "Connecting…" : "Create room"}
          </Button>
        </Panel>
      </Reveal>
      <Reveal delay={0.06} className="w-full">
        <Panel className="flex w-full flex-col gap-2 p-3">
          <Label>Join with a code</Label>
          <Row>
            <TextField value={code} onChange={(v) => setCode(v.toUpperCase())} placeholder="X7K2P9" maxLength={6} className="flex-1" />
            <Button disabled={busy || code.replace(/[^A-Z0-9]/g, "").length !== 6} onClick={() => onJoin(code)}>
              Join
            </Button>
          </Row>
          {wz && (
            <Button full disabled={busy} onClick={() => onQuick({ teamSize, map })}>
              Quick match {teamSize}v{teamSize}
            </Button>
          )}
        </Panel>
      </Reveal>
      <Button full onClick={onBack}>
        Back
      </Button>
    </div>
  );
}

export function LobbyScreen({ lobby, save, onReady, onTeam, onSkin, onSettings, onStart, onLeave, stop }) {
  const { roster, settings, code, link, isHost, selfPeer, status } = lobby;
  const [copied, setCopied] = useState(false);
  const wz = settings.mode === "warzone";
  const me = roster.players.find((p) => p.peer === selfPeer) ?? (isHost ? roster.players[0] : null);
  const everyoneReady = roster.players.length >= 1 && roster.players.every((p) => p.ready);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {}
  };
  const teamRows = (team) => roster.players.filter((p) => (wz ? p.team === team : true));
  const Seat = ({ p }) => (
    <div className={cn("flex items-center gap-2 border-2 border-[#0d0a14] px-2 py-1.5", p.peer === selfPeer ? "bg-[#1e222e]" : "bg-[#12141c]")}>
      <Portrait who={SKINS[p.skin % SKINS.length]} size={28} />
      <span className={cn(pixel.className, "flex-1 truncate text-[7px] uppercase text-white")}>
        {p.name} {p.host ? <span className="text-[#ffd23e]">★</span> : null} {p.peer === selfPeer ? <span className="text-white/40">(you)</span> : null}
      </span>
      <span className={cn(pixel.className, "text-[6px]", p.ready ? "text-[#43dd85]" : "text-white/40")}>{p.ready ? "READY" : "…"}</span>
    </div>
  );
  return (
    <div className="flex w-full flex-col items-center gap-3 pt-5" onPointerDown={stop}>
      <Heading size="lg">{wz ? "Warzone lobby" : "Co-op lobby"}</Heading>
      <Reveal className="w-full">
        <Panel className="flex w-full flex-col gap-2 p-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <Label>Room code</Label>
              <span className={cn(pixel.className, "block text-[16px] tracking-[0.2em] text-[#ffd23e]")} data-selectable>
                {code}
              </span>
            </div>
            <Button small onClick={copy}>
              {copied ? "Copied" : "Copy link"}
            </Button>
          </div>
          <span className={cn(pixel.className, "block truncate text-[6px] text-white/45")} data-selectable>
            {link}
          </span>
          <span className={cn(pixel.className, "block text-[6px] text-white/45")}>
            {status === "joining" ? "Connecting to the host…" : `${roster.players.length} in room · ${wz ? `${settings.teamSize}v${settings.teamSize} · ${WARZONE_MAPS.find((m) => m.id === settings.map)?.name}` : `Mission ${settings.level}: ${getLevel(settings.level)?.name}`}`}
          </span>
        </Panel>
      </Reveal>
      <Reveal delay={0.06} className="w-full">
        <Panel className="flex w-full flex-col gap-1.5 p-3">
          {wz ? (
            <>
              <Label className="text-[#ff6b35]">Alpha</Label>
              {teamRows(TEAM.ALPHA).map((p) => (
                <Seat key={p.pid} p={p} />
              ))}
              <Label className="text-[#3a7aff]">Bravo</Label>
              {teamRows(TEAM.BRAVO).map((p) => (
                <Seat key={p.pid} p={p} />
              ))}
              <Label>Empty seats are filled by bots.</Label>
            </>
          ) : (
            <>
              {roster.players.map((p) => (
                <Seat key={p.pid} p={p} />
              ))}
              {roster.players.length < 2 && <Label>Waiting for a second operative…</Label>}
            </>
          )}
        </Panel>
      </Reveal>
      <Reveal delay={0.12} className="w-full">
        <Panel className="flex w-full flex-col gap-2 p-3">
          <div className="flex items-center justify-between gap-2">
            <Label>Operative</Label>
            <Tabs small value={String(me?.skin ?? 0)} onChange={(v) => onSkin(Number(v))} options={SKIN_NAMES.map((n, i) => ({ key: String(i), label: n, disabled: !(save.skinsUnlocked ?? [0, 1]).includes(i) }))} />
          </div>
          {wz && (
            <div className="flex items-center justify-between gap-2">
              <Label>Team</Label>
              <Tabs small value={String(me?.team ?? TEAM.ALPHA)} onChange={(v) => onTeam(Number(v))} options={[{ key: String(TEAM.ALPHA), label: "Alpha" }, { key: String(TEAM.BRAVO), label: "Bravo" }]} />
            </div>
          )}
          {isHost && wz && (
            <>
              <div className="flex items-center justify-between gap-2">
                <Label>Teams</Label>
                <Tabs small value={String(settings.teamSize)} onChange={(v) => onSettings({ teamSize: Number(v) })} options={[2, 3, 4].map((n) => ({ key: String(n), label: `${n}v${n}` }))} />
              </div>
              <div className="flex items-center justify-between gap-2">
                <Label>Map</Label>
                <Tabs small value={settings.map} onChange={(v) => onSettings({ map: v })} options={WARZONE_MAPS.map((m) => ({ key: m.id, label: m.name }))} />
              </div>
            </>
          )}
          {isHost && !wz && (
            <div className="flex items-center justify-between gap-2">
              <Label>Mission</Label>
              <select data-selectable value={settings.level} onChange={(e) => onSettings({ level: Number(e.target.value) })} className={cn(pixel.className, "border-2 border-[#0d0a14] bg-[#0d0a14]/70 px-2 py-1.5 text-[7px] uppercase text-white")}>
                {Array.from({ length: Math.min(save.unlocked, 30) }).map((_, i) => (
                  <option key={i + 1} value={i + 1}>
                    {i + 1}. {getLevel(i + 1)?.name}
                  </option>
                ))}
              </select>
            </div>
          )}
          <Divider className="my-1" />
          <Row>
            {!isHost && (
              <Button primary={!me?.ready} onClick={() => onReady(!me?.ready)} className="flex-1">
                {me?.ready ? "Not ready" : "Ready"}
              </Button>
            )}
            {isHost && (
              <Button primary disabled={!everyoneReady} onClick={onStart} className="flex-1">
                {everyoneReady ? "Start" : "Waiting for ready"}
              </Button>
            )}
            <Button danger onClick={onLeave}>
              Leave
            </Button>
          </Row>
        </Panel>
      </Reveal>
    </div>
  );
}

export function ScoreboardScreen({ board, localTeam, onAgain, onLeave, isHost, stop }) {
  const winner = board.winner;
  const won = winner === localTeam;
  const rows = (list, color) =>
    list.map((r) => (
      <div key={r.id} className="flex items-center justify-between gap-2 py-0.5">
        <span className={cn(pixel.className, "flex-1 truncate text-[6px] uppercase")} style={{ color }}>
          {r.name}
          {r.bot ? " (bot)" : ""}
        </span>
        <span className={cn(pixel.className, "text-[6px] text-white/70")}>
          K{r.kills} D{r.deaths} C{r.captures} · <span className="text-white">{r.points}</span>
        </span>
      </div>
    ));
  return (
    <div className="flex w-full flex-col items-center gap-3 pt-6" onPointerDown={stop}>
      <Reveal>
        <Heading size="lg" className={winner == null ? "text-white" : won ? "text-[#ffd23e]" : "text-[#ff6b6b]"}>
          {winner == null ? "Draw" : won ? "Victory" : "Defeat"}
        </Heading>
      </Reveal>
      <Reveal delay={0.06} className="w-full">
        <Panel className="w-full p-3">
          <div className="flex items-center justify-around">
            <div className="text-center">
              <Label className="text-[#ff6b35]">Team A</Label>
              <span className={cn(pixel.className, "block text-[18px] text-[#ff6b35]")}>{board.scores[0]}</span>
            </div>
            <div className="text-center">
              <Label className="text-[#3a7aff]">Team B</Label>
              <span className={cn(pixel.className, "block text-[18px] text-[#3a7aff]")}>{board.scores[1]}</span>
            </div>
          </div>
          <Divider />
          {rows(board.alpha, "#ff6b35")}
          <Divider className="my-1" />
          {rows(board.bravo, "#3a7aff")}
        </Panel>
      </Reveal>
      <Reveal delay={0.12} className="flex w-full flex-col gap-2">
        {isHost !== null && (
          <Button primary full onClick={onAgain}>
            {isHost ? "Back to lobby" : "Back to lobby"}
          </Button>
        )}
        <Button full onClick={onLeave}>
          Leave
        </Button>
      </Reveal>
    </div>
  );
}

export function NetBanner({ status }) {
  if (status !== "stalled" && status !== "joining") return null;
  return (
    <div className="pointer-events-none absolute left-1/2 top-[40%] z-30 -translate-x-1/2 border-2 border-[#0d0a14] bg-[#12141c]/90 px-4 py-2">
      <span className={cn(pixel.className, "text-[8px] uppercase text-[#ffd23e]")}>{status === "stalled" ? "Reconnecting…" : "Connecting…"}</span>
    </div>
  );
}

export { Chip };
