"use client";

import { cn } from "@/lib/utils";
import { useState } from "react";
import {
  CATEGORIES,
  TRACKS,
  WEAPON_MODS,
  levelOf,
  nextCost,
} from "../../content/upgrades";
import { GRENADES, WEAPONS, WEAPON_IDS } from "../../content/weapons";
import {
  Button,
  Chip,
  Heading,
  Label,
  Panel,
  Reveal,
  Tabs,
  pixel,
} from "../kit";

export function UpgradesScreen({
  save,
  onBuyTrack,
  onBuyWeapon,
  onBuyGrenade,
  onBuyMod,
  onBack,
  stop,
}) {
  const [cat, setCat] = useState("body");
  const [wid, setWid] = useState(save.weapons[0] ?? "rifle");
  const tracks = TRACKS.filter((t) => t.cat === cat);
  return (
    <div
      className="flex w-full flex-col items-center gap-3 pt-5 lg:max-w-[760px]"
      onPointerDown={stop}
    >
      <div className="flex w-full items-center justify-between">
        <Heading size="lg">The Foundry</Heading>
        <Chip color="#ffd23e" className="text-[8px]">
          ◆ {save.scrap}
        </Chip>
      </div>
      <Tabs
        value={cat}
        onChange={setCat}
        options={CATEGORIES.map((c) => ({ key: c.id, label: c.name }))}
        small
      />
      <Reveal key={cat} className="w-full">
        {cat !== "weapons" ? (
          <Panel className="flex w-full flex-col gap-1.5 p-3">
            {tracks.map((t) => {
              const lv = levelOf(save, t.id);
              const cost = nextCost(t, lv);
              const maxed = cost == null;
              const can = !maxed && save.scrap >= cost;
              return (
                <div
                  key={t.id}
                  className="flex items-center justify-between gap-2 border-b border-[#0d0a14] py-1.5 last:border-b-0"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span
                        className={cn(
                          pixel.className,
                          "text-[7px] uppercase text-white",
                        )}
                      >
                        {t.name}
                      </span>
                      <span className="flex gap-0.5">
                        {t.costs.map((_, i) => (
                          <span
                            key={i}
                            className={cn(
                              "block h-1.5 w-2.5",
                              i < lv ? "bg-[#ffd23e]" : "bg-white/15",
                            )}
                          />
                        ))}
                      </span>
                    </div>
                    <span
                      className={cn(
                        pixel.className,
                        "block text-[5px] leading-3 text-white/55",
                      )}
                    >
                      {t.desc}
                    </span>
                  </div>
                  <Button
                    small
                    primary={can}
                    disabled={!can}
                    onClick={() => onBuyTrack(t)}
                    className="min-w-[64px]"
                  >
                    {maxed ? "MAX" : `◆ ${cost}`}
                  </Button>
                </div>
              );
            })}
          </Panel>
        ) : (
          <div className="flex w-full flex-col gap-2 lg:grid lg:grid-cols-2 lg:items-start">
            <Panel className="flex w-full flex-col gap-1.5 p-3">
              <Label>Unlock weapons</Label>
              {WEAPON_IDS.filter((id) => !save.weapons.includes(id)).map(
                (id) => {
                  const w = WEAPONS[id];
                  const can = save.scrap >= w.cost;
                  return (
                    <div
                      key={id}
                      className="flex items-center justify-between gap-2 border-b border-[#0d0a14] py-1.5 last:border-b-0"
                    >
                      <div className="min-w-0 flex-1">
                        <span
                          className={cn(
                            pixel.className,
                            "block text-[7px] uppercase",
                          )}
                          style={{ color: w.color }}
                        >
                          {w.name}
                        </span>
                        <span
                          className={cn(
                            pixel.className,
                            "block text-[5px] leading-3 text-white/55",
                          )}
                        >
                          {w.desc}
                        </span>
                      </div>
                      <Button
                        small
                        primary={can}
                        disabled={!can}
                        onClick={() => onBuyWeapon(id)}
                        className="min-w-[64px]"
                      >
                        ◆ {w.cost}
                      </Button>
                    </div>
                  );
                },
              )}
              {WEAPON_IDS.every((id) => save.weapons.includes(id)) && (
                <Label>Every gun in the armoury is yours.</Label>
              )}
            </Panel>
            <div className="flex w-full flex-col gap-2">
              <Panel className="flex w-full flex-col gap-1.5 p-3">
                <Label>Weapon mods</Label>
                <Tabs
                  small
                  value={wid}
                  onChange={setWid}
                  options={save.weapons.map((id) => ({
                    key: id,
                    label: WEAPONS[id].short,
                  }))}
                />
                {WEAPON_MODS.map((m) => {
                  const key = `w:${wid}:${m.id}`;
                  const lv = save.upgrades?.[key] ?? 0;
                  const cost = lv < m.costs.length ? m.costs[lv] : null;
                  const can = cost != null && save.scrap >= cost;
                  return (
                    <div
                      key={m.id}
                      className="flex items-center justify-between gap-2 py-1"
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className={cn(
                            pixel.className,
                            "w-[64px] text-[7px] uppercase text-white",
                          )}
                        >
                          {m.name}
                        </span>
                        <span className="flex gap-0.5">
                          {m.costs.map((_, i) => (
                            <span
                              key={i}
                              className={cn(
                                "block h-1.5 w-2.5",
                                i < lv ? "bg-[#ffd23e]" : "bg-white/15",
                              )}
                            />
                          ))}
                        </span>
                        <span
                          className={cn(
                            pixel.className,
                            "text-[5px] text-white/50",
                          )}
                        >
                          {m.per > 0 ? "+" : ""}
                          {Math.round(m.per * 100)}% each
                        </span>
                      </div>
                      <Button
                        small
                        primary={can}
                        disabled={!can}
                        onClick={() => onBuyMod(wid, m.id)}
                        className="min-w-[64px]"
                      >
                        {cost == null ? "MAX" : `◆ ${cost}`}
                      </Button>
                    </div>
                  );
                })}
              </Panel>
              <Panel className="flex w-full flex-col gap-1.5 p-3">
                <Label>Grenades</Label>
                {Object.values(GRENADES)
                  .filter((g) => !save.grenades.includes(g.id))
                  .map((g) => (
                    <div
                      key={g.id}
                      className="flex items-center justify-between gap-2 py-1"
                    >
                      <span
                        className={cn(pixel.className, "text-[7px] uppercase")}
                        style={{ color: g.color }}
                      >
                        {g.name}{" "}
                        <span className="text-[5px] text-white/50">
                          {g.desc}
                        </span>
                      </span>
                      <Button
                        small
                        primary={save.scrap >= g.cost}
                        disabled={save.scrap < g.cost}
                        onClick={() => onBuyGrenade(g.id)}
                        className="min-w-[64px]"
                      >
                        ◆ {g.cost}
                      </Button>
                    </div>
                  ))}
                {Object.values(GRENADES).every((g) =>
                  save.grenades.includes(g.id),
                ) && <Label>Every grenade type is unlocked.</Label>}
              </Panel>
            </div>
          </div>
        )}
      </Reveal>
      <Button full onClick={onBack}>
        Back
      </Button>
    </div>
  );
}
