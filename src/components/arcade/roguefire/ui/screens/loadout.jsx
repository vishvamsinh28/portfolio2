"use client";

import { cn } from "@/lib/utils";
import { useState } from "react";
import { GRENADES, WEAPONS, WEAPON_IDS } from "../../content/weapons";
import { CHARACTERS } from "../../content/story";
import { PLAYER_SKINS } from "../../render/rig";
import { Portrait } from "../dialogue";
import {
  Button,
  Chip,
  Heading,
  Label,
  Panel,
  Reveal,
  Row,
  TextField,
  pixel,
} from "../kit";

const SKIN_INFO = [
  {
    skin: "riko",
    name: "Riko Vale",
    callsign: "Ember",
    desc: "Balanced. The one the story follows.",
  },
  {
    skin: "nadia",
    name: "Nadia Okoro",
    callsign: "Cinder",
    desc: "Faster reloads, louder everything.",
  },
  {
    skin: "deke",
    name: "Deke Marlow",
    callsign: "Anvil",
    desc: "Unlocks after Chapter 1. Built like a door.",
  },
  {
    skin: "sable",
    name: "Sable Quinn",
    callsign: "Ghost",
    desc: "Unlocks after Chapter 2. Never seen coming.",
  },
];

function WeaponCard({ id, chosen, locked, onPick, slot }) {
  const w = WEAPONS[id];
  return (
    <button
      type="button"
      disabled={locked}
      onClick={onPick}
      className={cn(
        pixel.className,
        "flex flex-col gap-1 border-2 border-[#0d0a14] p-2 text-left uppercase transition-[filter]",
        chosen
          ? "bg-[#ff6b35] text-[#1a0a04]"
          : locked
            ? "bg-[#0d0a14]/50 text-white/30"
            : "bg-[#1e222e] text-white hover:brightness-125",
      )}
    >
      <span className="flex items-center justify-between text-[7px]">
        <span style={{ color: chosen ? "#1a0a04" : w.color }}>{w.name}</span>
        {chosen ? (
          <span className="text-[6px]">SLOT {slot}</span>
        ) : locked ? (
          <span className="text-[6px]">◆ {w.cost}</span>
        ) : null}
      </span>
      <span className="text-[5px] leading-3 opacity-80">
        DMG {w.dmg}
        {w.pellets > 1 ? `x${w.pellets}` : ""} · {w.rate}/s · MAG {w.mag} ·{" "}
        {w.reload}s
      </span>
      <span className="text-[5px] leading-3 opacity-70">{w.desc}</span>
    </button>
  );
}

export function LoadoutScreen({ save, onChange, onBack, stop }) {
  const lo = save.loadout;
  const [name, setName] = useState(save.name);
  const pick = (id) => {
    const cur = [...lo.weapons];
    if (cur[0] === id || cur[1] === id) return;
    // Replace the slot not most recently picked.
    const next = [cur[1], id];
    onChange({ loadout: { ...lo, weapons: next } });
  };
  const skinsUnlocked = save.skinsUnlocked ?? [0, 1];
  return (
    <div
      className="flex w-full flex-col items-center gap-3 pt-5 lg:grid lg:grid-cols-2 lg:items-start lg:justify-items-center"
      onPointerDown={stop}
    >
      <Heading size="lg" className="lg:col-span-2">
        Loadout
      </Heading>
      <Reveal className="w-full">
        <Panel className="w-full p-3">
          <Label>Operative</Label>
          <div className="mt-2 grid grid-cols-4 gap-1.5">
            {SKIN_INFO.map((s, i) => {
              const locked = !skinsUnlocked.includes(i);
              return (
                <button
                  key={s.skin}
                  type="button"
                  disabled={locked}
                  onClick={() => onChange({ loadout: { ...lo, skin: i } })}
                  className={cn(
                    "flex flex-col items-center gap-1 border-2 border-[#0d0a14] p-1.5",
                    lo.skin === i
                      ? "bg-[#ff6b35]"
                      : locked
                        ? "bg-[#0d0a14]/50 opacity-40"
                        : "bg-[#1e222e]",
                  )}
                >
                  <Portrait who={s.skin} size={40} />
                  <span
                    className={cn(
                      pixel.className,
                      "text-[5px] uppercase",
                      lo.skin === i ? "text-[#1a0a04]" : "text-white",
                    )}
                  >
                    {s.callsign}
                  </span>
                </button>
              );
            })}
          </div>
          <span
            className={cn(
              pixel.className,
              "mt-2 block text-[6px] leading-3 text-white/60",
            )}
          >
            {SKIN_INFO[lo.skin]?.name} — {SKIN_INFO[lo.skin]?.desc}
          </span>
          <div className="mt-2 flex items-center gap-2">
            <Label>Callsign</Label>
            <TextField
              value={name}
              onChange={(v) => {
                setName(v);
                onChange({ name: v.trim().slice(0, 12) });
              }}
              placeholder={CHARACTERS.riko.callsign}
              maxLength={12}
              className="max-w-[160px]"
            />
          </div>
        </Panel>
      </Reveal>
      <Reveal delay={0.06} className="w-full lg:row-span-2">
        <Panel className="w-full p-3">
          <div className="flex items-center justify-between">
            <Label>Primary weapons · pick two</Label>
            <Chip color="#ffd23e">◆ {save.scrap}</Chip>
          </div>
          <div className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
            {WEAPON_IDS.map((id) => (
              <WeaponCard
                key={id}
                id={id}
                chosen={lo.weapons.includes(id)}
                slot={lo.weapons.indexOf(id) + 1}
                locked={!save.weapons.includes(id)}
                onPick={() => pick(id)}
              />
            ))}
          </div>
          <Label className="mt-2 block">
            Locked guns are bought in Upgrades, or found in missions.
          </Label>
        </Panel>
      </Reveal>
      <Reveal delay={0.12} className="w-full">
        <Panel className="w-full p-3">
          <Label>Grenade</Label>
          <Row className="mt-2">
            {Object.values(GRENADES).map((g) => {
              const locked = !save.grenades.includes(g.id);
              return (
                <button
                  key={g.id}
                  type="button"
                  disabled={locked}
                  onClick={() =>
                    onChange({ loadout: { ...lo, grenade: g.id } })
                  }
                  className={cn(
                    pixel.className,
                    "border-2 border-[#0d0a14] px-2 py-2 text-[7px] uppercase",
                    lo.grenade === g.id
                      ? "bg-[#ff6b35] text-[#1a0a04]"
                      : locked
                        ? "bg-[#0d0a14]/50 text-white/30"
                        : "bg-[#1e222e] text-white",
                  )}
                  style={
                    lo.grenade !== g.id && !locked
                      ? { color: g.color }
                      : undefined
                  }
                >
                  {g.name}
                  {locked ? ` ◆${g.cost}` : ""}
                </button>
              );
            })}
          </Row>
          <span
            className={cn(
              pixel.className,
              "mt-2 block text-[6px] text-white/60",
            )}
          >
            {GRENADES[lo.grenade]?.desc}
          </span>
        </Panel>
      </Reveal>
      <Button full onClick={onBack} className="lg:col-span-2 lg:max-w-[400px]">
        Back
      </Button>
    </div>
  );
}
