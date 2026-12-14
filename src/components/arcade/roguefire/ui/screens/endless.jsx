"use client";

import { cn } from "@/lib/utils";
import { Button, Chip, Heading, Label, Panel, Reveal, Row, Stat, pixel } from "../kit";

const fmtTime = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

export function EndlessScreen({ save, themes, onStart, onBack, stop }) {
  const e = save.endless;
  return (
    <div className="flex w-full flex-col items-center gap-3 pt-6" onPointerDown={stop}>
      <Reveal>
        <Heading size="lg">Endless Run</Heading>
      </Reveal>
      <Reveal delay={0.06} className="w-full">
        <Panel className="w-full p-3">
          <span className={cn(pixel.className, "block text-[6px] leading-3 text-white/60")}>
            Sectors get meaner every wave. Clear a sector, pick a boon, keep going. Elites from wave 4, a mini-boss every third sector, a chapter boss every sixth.
          </span>
          <Row className="mt-2">
            {themes.map((t) => (
              <Chip key={t} color="#7cf5ff">
                {t}
              </Chip>
            ))}
            <Chip color="#ffd23e">◆ {save.scrap}</Chip>
          </Row>
        </Panel>
      </Reveal>
      <Reveal delay={0.12} className="w-full">
        <Panel className="w-full p-3">
          <Stat label="Best score" value={e.best.toLocaleString()} color="#ff7ad9" />
          <Stat label="Best wave" value={e.bestWave} />
          <Stat label="Best distance" value={`${Math.round(e.bestDist)}m`} />
          <Stat label="Runs" value={e.runs} />
          {e.board.length > 0 && (
            <div className="mt-2 border-t-2 border-[#0d0a14] pt-2">
              <Label>Leaderboard · this browser</Label>
              {e.board.slice(0, 8).map((r, i) => (
                <div key={r.at} className="flex items-center justify-between gap-2 py-0.5">
                  <span className={cn(pixel.className, "text-[6px] text-white/70")}>
                    {i + 1}. {r.name}
                  </span>
                  <span className={cn(pixel.className, "text-[6px] text-white")}>
                    {r.score.toLocaleString()} · W{r.wave} · {r.dist}m · {fmtTime(r.time)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </Panel>
      </Reveal>
      <Reveal delay={0.18} className="flex w-full flex-col gap-2">
        <Button primary full onClick={onStart}>
          Start run
        </Button>
        <Button full onClick={onBack}>
          Back
        </Button>
      </Reveal>
    </div>
  );
}

export function BoonScreen({ boons, run, onPick, stop }) {
  return (
    <div className="flex w-full flex-col items-center gap-3 pt-8" onPointerDown={stop}>
      <Reveal>
        <Label>Sector {run.n} cleared</Label>
        <Heading size="lg" className="text-[#ff7ad9]">
          Choose a boon
        </Heading>
      </Reveal>
      <div className="flex w-full flex-col gap-2">
        {boons.map((b, i) => (
          <Reveal key={b.id} delay={0.06 + i * 0.06}>
            <button type="button" onClick={() => onPick(b)} className={cn(pixel.className, "flex w-full flex-col gap-1 border-2 border-[#0d0a14] bg-[#1e222e] p-3 text-left uppercase shadow-[0_4px_0_0_#0d0a14] transition-[filter] hover:brightness-125 active:translate-y-[3px]")}>
              <span className="text-[9px] text-[#ff7ad9]">{b.name}</span>
              <span className="text-[6px] leading-3 text-white/70">{b.desc}</span>
            </button>
          </Reveal>
        ))}
      </div>
      <Reveal delay={0.3}>
        <Row className="justify-center">
          <Chip color="#ffd23e">{run.score.toLocaleString()} pts</Chip>
          <Chip color="#7cf5ff">{Math.round(run.dist)}m</Chip>
          <Chip color="#ff6b6b">{run.kills} kills</Chip>
        </Row>
      </Reveal>
    </div>
  );
}
