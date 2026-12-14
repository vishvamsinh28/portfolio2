"use client";

import { cn } from "@/lib/utils";
import { useState } from "react";
import { CHAPTERS } from "../../content/story";
import { getLevel } from "../../content/levels/index";
import { THEMES } from "../../content/themes";
import {
  Button,
  Chip,
  Heading,
  Label,
  Panel,
  Reveal,
  Row,
  Tabs,
  pixel,
} from "../kit";

const fmtTime = (s) =>
  `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

export function StoryScreen({ save, onDeploy, onLoadout, onBack, stop }) {
  const unlockedChapter =
    CHAPTERS.find((c) => c.levels.includes(save.unlocked)) ?? CHAPTERS[0];
  const [chapter, setChapter] = useState(unlockedChapter.n);
  const [picked, setPicked] = useState(save.unlocked);
  const ch = CHAPTERS.find((c) => c.n === chapter);
  const theme = THEMES[ch.theme];
  const level = getLevel(picked);
  const rec = save.completed[picked];
  return (
    <div
      className="flex w-full flex-col items-center gap-3 pt-5 lg:grid lg:grid-cols-2 lg:items-start lg:justify-items-center"
      onPointerDown={stop}
    >
      <Heading size="lg" className="lg:col-span-2">
        Campaign
      </Heading>
      <div className="lg:col-span-2">
        <Tabs
          value={String(chapter)}
          onChange={(v) => {
            const n = Number(v);
            setChapter(n);
            const c = CHAPTERS.find((x) => x.n === n);
            setPicked(Math.min(save.unlocked, c.levels[0]));
          }}
          options={CHAPTERS.map((c) => ({
            key: String(c.n),
            label: `Ch ${c.n}`,
            disabled: c.levels[0] > save.unlocked,
          }))}
        />
      </div>
      <Reveal key={`ch-${chapter}`} className="w-full">
        <Panel className="w-full p-3" style={{ borderColor: theme.accent }}>
          <Label>
            Chapter {ch.n} · {theme.name}
          </Label>
          <span
            className={cn(
              pixel.className,
              "mt-1 block text-[10px] uppercase text-white",
            )}
          >
            {ch.title}
          </span>
          <span
            className={cn(
              pixel.className,
              "mt-1 block text-[6px] leading-3 text-white/55",
            )}
          >
            {ch.blurb}
          </span>
          <div className="mt-3 flex flex-col gap-1">
            {ch.levels.map((id) => {
              const lv = getLevel(id);
              const locked = id > save.unlocked;
              const done = save.completed[id];
              const boss = id % 5 === 0;
              return (
                <button
                  key={id}
                  type="button"
                  disabled={locked}
                  onClick={() => setPicked(id)}
                  className={cn(
                    pixel.className,
                    "flex items-center justify-between gap-2 border-2 border-[#0d0a14] px-2 py-2 text-left text-[7px] uppercase transition-[filter]",
                    picked === id
                      ? "bg-[#ff6b35] text-[#1a0a04]"
                      : locked
                        ? "bg-[#0d0a14]/50 text-white/25"
                        : "bg-[#1e222e] text-white hover:brightness-125",
                  )}
                >
                  <span className="truncate">
                    {id}. {lv ? lv.name : "???"} {boss ? "☠" : ""}
                  </span>
                  <span className="shrink-0 text-[6px] opacity-80">
                    {locked
                      ? "LOCKED"
                      : done
                        ? `${done.score.toLocaleString()} · ${done.objectives}/${done.total}★`
                        : "NEW"}
                  </span>
                </button>
              );
            })}
          </div>
        </Panel>
      </Reveal>
      {level && (
        <Reveal key={`lv-${picked}`} className="w-full">
          <Panel className="w-full p-3">
            <div className="flex items-baseline justify-between gap-2">
              <span
                className={cn(
                  pixel.className,
                  "text-[9px] uppercase text-white",
                )}
              >
                {level.name}
              </span>
              <span className={cn(pixel.className, "text-[6px] text-white/45")}>
                {level.subtitle}
              </span>
            </div>
            <Row className="mt-2">
              <Chip color="#ffd23e">
                {level.objectives.filter((o) => o.optional).length} bonus
                objectives
              </Chip>
              {level.secrets > 0 && (
                <Chip color="#c58bff">{level.secrets} secret</Chip>
              )}
              {rec && <Chip color="#43dd85">best {fmtTime(rec.time)}</Chip>}
              {rec?.noDeath && <Chip color="#7cf5ff">no deaths</Chip>}
            </Row>
            <Row className="mt-3">
              <Button
                primary
                onClick={() => onDeploy(picked)}
                className="flex-1"
              >
                Deploy
              </Button>
              <Button onClick={onLoadout}>Loadout</Button>
            </Row>
          </Panel>
        </Reveal>
      )}
      <Button full onClick={onBack} className="lg:col-span-2 lg:max-w-[400px]">
        Back
      </Button>
    </div>
  );
}
