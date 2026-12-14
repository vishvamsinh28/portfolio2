"use client";

import { cn } from "@/lib/utils";
import { useState } from "react";
import { WORLD } from "../../content/story";
import { AUTO_HELP, KEY_LABELS, PAD_LABELS } from "../../controls";
import {
  Button,
  Chip,
  Divider,
  Heading,
  Label,
  Panel,
  Reveal,
  Row,
  Stat,
  Tabs,
  Toggle,
  pixel,
} from "../kit";

const fmtTime = (s) =>
  `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

export function MenuScreen({
  save,
  onStory,
  onEndless,
  onCoop,
  onWarzone,
  onLoadout,
  onUpgrades,
  onSettings,
  onCredits,
  onContinue,
  resume,
  stop,
}) {
  const done = Object.keys(save.completed).length;
  return (
    <div
      className="flex w-full flex-col items-center gap-3 pt-6"
      onPointerDown={stop}
    >
      <Reveal>
        <div className="flex flex-col items-center">
          <span
            className={cn(
              pixel.className,
              "text-[7px] uppercase tracking-[0.3em] text-[#ff6b35]",
            )}
          >
            Ember Cell presents
          </span>
          <span
            className={cn(
              pixel.className,
              "mt-2 text-[30px] uppercase leading-9 text-white",
            )}
            style={{
              textShadow: "4px 4px 0 #0d0a14, 0 0 24px rgba(255,107,53,.45)",
            }}
          >
            Rogue<span className="text-[#ff6b35]">Fire</span>
          </span>
          <span
            className={cn(
              pixel.className,
              "mt-2 text-center text-[6px] uppercase leading-4 text-white/55",
            )}
          >
            {WORLD.tagline}
          </span>
        </div>
      </Reveal>
      <Reveal delay={0.08} className="mt-3 grid w-full grid-cols-2 gap-2">
        {resume && (
          <Button primary onClick={onContinue} className="col-span-2">
            Continue · {resume.label}
          </Button>
        )}
        <Button primary={!resume} onClick={onStory} className="col-span-2">
          Story {done > 0 ? `· ${done}/30` : ""}
        </Button>
        <Button onClick={onEndless}>Endless</Button>
        <Button onClick={onCoop}>Co-op</Button>
        <Button onClick={onWarzone} className="col-span-2">
          Warzone
        </Button>
        <Button onClick={onLoadout}>Loadout</Button>
        <Button onClick={onUpgrades}>Upgrades</Button>
        <Button onClick={onSettings}>Settings</Button>
        <Button onClick={onCredits}>Credits</Button>
      </Reveal>
      <Reveal delay={0.16}>
        <Row className="justify-center">
          <Chip color="#ffd23e">◆ {save.scrap} scrap</Chip>
          {save.endless.best > 0 && (
            <Chip color="#ff7ad9">
              Endless best {save.endless.best.toLocaleString()}
            </Chip>
          )}
          {save.warzone.wins > 0 && (
            <Chip color="#7cf5ff">Warzone {save.warzone.wins}W</Chip>
          )}
        </Row>
      </Reveal>
    </div>
  );
}

export function PauseScreen({
  mode,
  settings,
  onResume,
  onRestart,
  onCheckpoint,
  onQuit,
  onSettings,
  stop,
}) {
  return (
    <div
      className="flex w-full flex-col items-center gap-3 pt-10"
      onPointerDown={stop}
    >
      <Heading size="lg">Paused</Heading>
      <Panel className="flex w-full flex-col gap-2 p-3">
        <Button primary full onClick={onResume}>
          Resume
        </Button>
        {mode !== "warzone" && mode !== "coop" && (
          <Button full onClick={onRestart}>
            Restart {mode === "endless" ? "run" : "mission"}
          </Button>
        )}
        <Button full onClick={onSettings}>
          Settings
        </Button>
        <Button full danger onClick={onQuit}>
          {mode === "warzone" || mode === "coop"
            ? "Leave match"
            : "Quit to base"}
        </Button>
      </Panel>
      <Label>Esc or P resumes</Label>
      {onCheckpoint}
      {settings}
    </div>
  );
}

export function ResultsScreen({
  results,
  level,
  nextUnlocked,
  onContinue,
  onReplay,
  onNext,
  stop,
}) {
  const r = results;
  return (
    <div
      className="flex w-full flex-col items-center gap-3 pt-6"
      onPointerDown={stop}
    >
      <Reveal>
        <Label>
          Mission {level.id} · {level.name}
        </Label>
        <Heading size="lg" className="mt-1 text-[#ffd23e]">
          Complete
        </Heading>
      </Reveal>
      <Reveal delay={0.08} className="w-full">
        <Panel className="w-full p-3">
          <Stat
            label="Score"
            value={r.score.toLocaleString()}
            color="#ffd23e"
          />
          <Stat label="Time" value={fmtTime(r.time)} />
          <Stat label="Time bonus" value={`+${r.timeBonus}`} />
          <Stat label="Kills" value={r.kills} />
          <Stat label="Scrap earned" value={`◆ ${r.scrap}`} color="#ffd23e" />
          <Divider />
          {r.objectives.map((o) => (
            <div
              key={o.id}
              className="flex items-center justify-between gap-2 py-0.5"
            >
              <span
                className={cn(
                  pixel.className,
                  "text-[6px] uppercase leading-3",
                  o.done ? "text-white" : "text-white/35",
                )}
              >
                {o.optional ? "★ " : ""}
                {o.text}
              </span>
              <span
                className={cn(pixel.className, "text-[7px]")}
                style={{ color: o.done ? "#43dd85" : "#ff6b6b" }}
              >
                {o.done ? "DONE" : "—"}
              </span>
            </div>
          ))}
          {r.newBest && (
            <div
              className={cn(
                pixel.className,
                "mt-2 text-center text-[7px] text-[#ff7ad9]",
              )}
            >
              NEW BEST SCORE
            </div>
          )}
        </Panel>
      </Reveal>
      <Reveal delay={0.16} className="flex w-full flex-col gap-2">
        {nextUnlocked && (
          <Button primary full onClick={onNext}>
            Next mission
          </Button>
        )}
        <Button full onClick={onContinue}>
          Return to base
        </Button>
        <Button full onClick={onReplay}>
          Replay
        </Button>
      </Reveal>
    </div>
  );
}

export function GameOverScreen({
  stats,
  mode,
  onCheckpoint,
  onRestart,
  onQuit,
  stop,
}) {
  return (
    <div
      className="flex w-full flex-col items-center gap-3 pt-8"
      onPointerDown={stop}
    >
      <Reveal>
        <Heading size="lg" className="text-[#ff3a5a]">
          {mode === "endless" ? "Run over" : "Mission failed"}
        </Heading>
      </Reveal>
      <Reveal delay={0.08} className="w-full">
        <Panel className="w-full p-3">
          <Stat
            label="Score"
            value={stats.score.toLocaleString()}
            color="#ffd23e"
          />
          <Stat label="Kills" value={stats.kills} />
          <Stat label="Scrap kept" value={`◆ ${stats.scrap}`} color="#ffd23e" />
          {mode === "endless" && (
            <Stat label="Wave" value={stats.wave} color="#ff7ad9" />
          )}
          {mode === "endless" && (
            <Stat label="Distance" value={`${Math.round(stats.dist)}m`} />
          )}
          {mode === "endless" && stats.newBest && (
            <div
              className={cn(
                pixel.className,
                "mt-2 text-center text-[7px] text-[#ff7ad9]",
              )}
            >
              NEW BEST RUN
            </div>
          )}
        </Panel>
      </Reveal>
      <Reveal delay={0.16} className="flex w-full flex-col gap-2">
        {onCheckpoint && (
          <Button primary full onClick={onCheckpoint}>
            Continue from checkpoint
          </Button>
        )}
        <Button full onClick={onRestart} primary={!onCheckpoint}>
          {mode === "endless" ? "Run again" : "Restart mission"}
        </Button>
        <Button full onClick={onQuit}>
          Return to base
        </Button>
      </Reveal>
    </div>
  );
}

export function SettingsScreen({
  settings,
  onChange,
  onBack,
  onReset,
  inGame = false,
  stop,
}) {
  const [confirm, setConfirm] = useState(false);
  const [tab, setTab] = useState("audio");
  const vol = (key, label) => (
    <div className="flex items-center justify-between gap-2">
      <Label>{label}</Label>
      <Tabs
        small
        value={String(Math.round(settings[key] * 4))}
        onChange={(v) => onChange({ [key]: Number(v) / 4 })}
        options={[0, 1, 2, 3, 4].map((n) => ({
          key: String(n),
          label: n === 0 ? "off" : `${n * 25}`,
        }))}
      />
    </div>
  );
  return (
    <div
      className="flex w-full flex-col items-center gap-3 pt-6"
      onPointerDown={stop}
    >
      <Heading size="lg">Settings</Heading>
      <Tabs
        value={tab}
        onChange={setTab}
        options={[
          { key: "audio", label: "Audio" },
          { key: "video", label: "Feel" },
          { key: "controls", label: "Controls" },
          ...(inGame ? [] : [{ key: "data", label: "Data" }]),
        ]}
      />
      <Panel className="flex w-full flex-col gap-2.5 p-3">
        {tab === "audio" && (
          <>
            {vol("sfx", "Effects")}
            {vol("music", "Music")}
            <Row>
              <Toggle
                small
                on={!settings.sfxMuted}
                label="SFX"
                onClick={() => onChange({ sfxMuted: !settings.sfxMuted })}
              />
              <Toggle
                small
                on={!settings.musicMuted}
                label="Music"
                onClick={() => onChange({ musicMuted: !settings.musicMuted })}
              />
            </Row>
          </>
        )}
        {tab === "video" && (
          <Row>
            <Toggle
              small
              on={settings.shake}
              label="Screen shake"
              onClick={() => onChange({ shake: !settings.shake })}
            />
            <Toggle
              small
              on={settings.flash}
              label="Hit flash"
              onClick={() => onChange({ flash: !settings.flash })}
            />
            <Toggle
              small
              on={settings.numbers}
              label="Damage numbers"
              onClick={() => onChange({ numbers: !settings.numbers })}
            />
            <div className="flex w-full items-center justify-between gap-2">
              <Label>Touch controls</Label>
              <Tabs
                small
                value={settings.touch}
                onChange={(v) => onChange({ touch: v })}
                options={[
                  { key: "auto", label: "auto" },
                  { key: "on", label: "on" },
                  { key: "off", label: "off" },
                ]}
              />
            </div>
          </Row>
        )}
        {tab === "controls" && (
          <div className="grid grid-cols-2 gap-x-3 gap-y-1">
            {Object.entries(KEY_LABELS).map(([k, v]) => (
              <div key={k} className="contents">
                <Label>{k}</Label>
                <span className={cn(pixel.className, "text-[6px] text-white")}>
                  {v}
                </span>
              </div>
            ))}
            <Divider className="col-span-2 my-1" />
            {Object.entries(PAD_LABELS).map(([k, v]) => (
              <div key={`p${k}`} className="contents">
                <Label>Pad {k}</Label>
                <span
                  className={cn(pixel.className, "text-[6px] text-[#7cf5ff]")}
                >
                  {v}
                </span>
              </div>
            ))}
            <Divider className="col-span-2 my-1" />
            <span
              className={cn(
                pixel.className,
                "col-span-2 text-[6px] leading-3 text-[#ffd23e]/80",
              )}
            >
              {AUTO_HELP}
            </span>
          </div>
        )}
        {tab === "data" && (
          <div className="flex flex-col gap-2">
            <Label>Progress, scrap and unlocks live in this browser.</Label>
            {!confirm ? (
              <Button danger small onClick={() => setConfirm(true)}>
                Erase save
              </Button>
            ) : (
              <Row>
                <Button
                  danger
                  small
                  onClick={() => {
                    onReset();
                    setConfirm(false);
                  }}
                >
                  Yes, erase everything
                </Button>
                <Button small onClick={() => setConfirm(false)}>
                  Keep it
                </Button>
              </Row>
            )}
          </div>
        )}
      </Panel>
      <Button full onClick={onBack}>
        Back
      </Button>
    </div>
  );
}

export function CreditsScreen({ onBack, stop }) {
  const rows = [
    ["Design, code, characters", "Made for this portfolio"],
    ["Engine", "Canvas 2D · WebAudio · fixed-tick simulation"],
    ["Networking", "WebRTC peer-to-peer via Trystero (MIT)"],
    ["Pixel font", "Press Start 2P by CodeMan38 (SIL OFL 1.1)"],
    ["Music", "5 Chiptunes (Action) by Juhani Junkala (CC0)"],
    [
      "Sound effects",
      "512 Sound Effects (8-bit style) by Juhani Junkala (CC0)",
    ],
    [
      "Backgrounds",
      "Forest by MatiasVME · Industrial, Space and Warped City by Luis Zuno (ansimuz) · Cave rock by Emcee Flesher — all CC0",
    ],
    [
      "Tilesets",
      "2D Cave and Sci-fi platformer tilesets by RottingPixels (CC0)",
    ],
    ["Explosion", "Pixel Explosion (12 frames) by JROB774 (CC-BY 3.0)"],
    ["Characters, enemies, weapons", "Original, generated in code"],
    ["Inspired by", "The arcade run-and-guns of the 16-bit era"],
  ];
  return (
    <div
      className="flex w-full flex-col items-center gap-3 pt-6"
      onPointerDown={stop}
    >
      <Heading size="lg">Credits</Heading>
      <Panel className="w-full p-3 lg:columns-2 lg:gap-6">
        {rows.map(([k, v]) => (
          <div key={k} className="flex flex-col py-1 lg:break-inside-avoid">
            <Label>{k}</Label>
            <span
              className={cn(pixel.className, "text-[7px] leading-3 text-white")}
            >
              {v}
            </span>
          </div>
        ))}
        <span
          className={cn(
            pixel.className,
            "mt-2 block text-[6px] leading-3 text-white/55 lg:break-inside-avoid",
          )}
        >
          Free assets from OpenGameArt.org; every pack, creator and license is
          listed in ASSET_CREDITS.md in the repository.
        </span>
        <Divider />
        <span
          className={cn(
            pixel.className,
            "block text-[6px] leading-3 text-white/55",
          )}
        >
          Riko, Nadia, Tobi, Mara, Teodor, Weir, Brandt, Dresk and the Custodian
          are original characters. Any resemblance to other games' people is
          coincidental; the genre is old and the trench coats are shared.
        </span>
      </Panel>
      <Button full onClick={onBack}>
        Back
      </Button>
    </div>
  );
}

export function ComingScreen({ title, text, onBack, stop }) {
  return (
    <div
      className="flex w-full flex-col items-center gap-3 pt-10"
      onPointerDown={stop}
    >
      <Heading size="lg">{title}</Heading>
      <Panel className="w-full p-3">
        <span
          className={cn(
            pixel.className,
            "block text-[7px] leading-4 text-white/70",
          )}
        >
          {text}
        </span>
      </Panel>
      <Button full onClick={onBack}>
        Back
      </Button>
    </div>
  );
}
