"use client";

import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import { useEffect, useMemo, useState } from "react";

import { AI_LEVELS, AI_LEVEL_ORDER } from "./ai";
import { HOME_STEP, N } from "./board";
import { BoardArt, PAD } from "./board-art";
import { createGame, progressOf } from "./engine";
import { AI_PACE, AI_PACE_ORDER, SPEEDS, SPEED_ORDER } from "./keys";
import { ShellFace } from "./kodi-tray";
import { PieceLayer, Token } from "./pieces";
import { DEFAULT_RULES, RULE_OPTIONS } from "./rules";
import { AI_NAMES, COLOR_ORDER, colorOf } from "./theme";
import {
  Btn,
  Fade,
  Hint,
  Label,
  MenuList,
  Page,
  Panel,
  Reveal,
  Tabs,
  Toggle,
  bodyClass,
  displayClass,
  fieldClass,
  fieldStyle,
} from "./ui-kit";

/* ------------------------------------------------------------------ */
/* Shared bits                                                         */
/* ------------------------------------------------------------------ */

/** A board mid-game, for the menu's backdrop. */
function showcaseState() {
  const s = createGame({
    players: [
      { name: "A", color: "red", kind: "human" },
      { name: "B", color: "green", kind: "human" },
      { name: "C", color: "yellow", kind: "human" },
      { name: "D", color: "blue", kind: "human" },
    ],
    rules: { startingPiecesOut: 0 },
  });
  const steps = { "0-0": 14, "0-1": 31, "0-2": HOME_STEP, "1-0": 6, "1-1": 22, "2-0": 40, "2-1": 9, "2-2": HOME_STEP, "3-0": 17, "3-1": 3 };
  return { ...s, pieces: s.pieces.map((p) => (steps[p.id] != null ? { ...p, step: steps[p.id] } : p)) };
}

const HERO_MASK = "radial-gradient(ellipse at 48% 50%, #000 32%, rgba(0,0,0,.55) 55%, transparent 76%)";

function HeroBoard({ size, uid, className, style }) {
  const state = useMemo(showcaseState, []);
  const cell = size / (N + 2 * PAD);
  return (
    <div aria-hidden className={cn("pointer-events-none absolute", className)} style={{ width: size, height: size, ...style }}>
      <div className="ludo-drift relative size-full">
        <BoardArt
          seatColors={["red", "green", "yellow", "blue"]}
          className="absolute inset-0 block size-full"
          uid={uid}
          style={{ filter: "drop-shadow(0 40px 60px rgba(0,0,0,.75))" }}
        />
        <div className="absolute" style={{ left: PAD * cell, top: PAD * cell, width: N * cell, height: N * cell }}>
          <PieceLayer state={state} cell={cell} moves={[]} highlight={false} onSelect={() => {}} register={() => {}} gameId={0} animating={false} />
        </div>
      </div>
    </div>
  );
}

function Shells({ faces, size = 30 }) {
  return (
    <span className="flex items-center gap-1">
      {faces.map((open, i) => (
        <ShellFace key={i} open={open} style={{ width: size, height: size * 0.68 }} />
      ))}
    </span>
  );
}

function Cell({ safe = false, color, lane = false, children, size = 34, label }) {
  const col = color ? colorOf(color) : null;
  const fill = col ? (lane ? col.tint : col.hex) : "#f7ecd5";
  return (
    <span className="flex flex-col items-center gap-1">
      <span
        className="relative flex shrink-0 items-center justify-center rounded-[4px]"
        style={{ width: size, height: size, background: fill, boxShadow: "inset 0 0 0 1.5px rgba(71,48,28,.6)" }}
      >
        {safe && (
          <svg viewBox="0 0 10 10" className="absolute inset-0 size-full" aria-hidden>
            <path d="M2.4 2.4l5.2 5.2M7.6 2.4L2.4 7.6" stroke={col && !lane ? "#f7ecd5" : "#47301c"} strokeWidth="0.8" strokeLinecap="round" opacity="0.8" />
          </svg>
        )}
        {children}
      </span>
      {label && <span className={cn(bodyClass, "text-[11px] leading-none text-[#b99f72]")}>{label}</span>}
    </span>
  );
}

const Arrow = ({ children = "→" }) => <span className={cn(bodyClass, "px-0.5 text-[15px] text-[#b99f72]")}>{children}</span>;

/** A name box that commits on blur or Enter, so typing doesn't spam a room. */
function NameField({ value, onCommit, className }) {
  const [draft, setDraft] = useState(value);
  useEffect(() => setDraft(value), [value]);
  const commit = () => {
    const clean = draft.trim();
    if (clean && clean !== value) onCommit(clean);
    else setDraft(value);
  };
  return (
    <input
      value={draft}
      maxLength={12}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === "Enter") e.target.blur();
      }}
      className={cn(fieldClass, className)}
      style={fieldStyle}
      aria-label="Your name"
    />
  );
}

/* ------------------------------------------------------------------ */
/* Main menu                                                           */
/* ------------------------------------------------------------------ */

const MENU = [
  { key: "quick", label: "Quick game", blurb: "You against Ba, the house computer. The fastest way in." },
  { key: "local", label: "Local multiplayer", blurb: "Two to four of you on one screen. Pass it round." },
  { key: "online", label: "Play online", blurb: "Open a table and send friends a code or a link, wherever they are." },
  { key: "battle", label: "AI battle", blurb: "Sit back and watch the computers play each other." },
  { key: "rules", label: "How to play", blurb: "The board, the kodi, safe cells, captures and bonus throws." },
  { key: "settings", label: "Settings", blurb: "Sound, speed, difficulty and the rules of the table." },
];

export function MenuScreen({ record, settings, notice, onSelect, onToggleSound, onToggleMusic }) {
  const [index, setIndex] = useState(0);
  const current = MENU[index];
  return (
    <Fade className="ludo-menu overflow-hidden">
      <HeroBoard
        size={560}
        uid="hero-sm"
        className="lg:hidden"
        style={{ right: "-44%", top: "40%", opacity: 0.42, transform: "perspective(1400px) rotateX(16deg) rotateZ(-8deg)", filter: "brightness(.7)", maskImage: HERO_MASK, WebkitMaskImage: HERO_MASK }}
      />
      <HeroBoard
        size={860}
        uid="hero-lg"
        className="hidden lg:block"
        style={{
          right: "-14%",
          top: "52%",
          opacity: 0.86,
          transform: "translateY(-50%) perspective(1800px) rotateX(20deg) rotateZ(-10deg)",
          filter: "brightness(.72) saturate(.9)",
          maskImage: HERO_MASK,
          WebkitMaskImage: HERO_MASK,
        }}
      />
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "linear-gradient(90deg, rgba(22,13,6,.96) 0%, rgba(22,13,6,.86) 30%, rgba(22,13,6,.45) 58%, rgba(22,13,6,.08) 82%, rgba(22,13,6,0) 100%), linear-gradient(180deg, rgba(22,13,6,.5) 0%, rgba(22,13,6,0) 28%, rgba(22,13,6,0) 66%, rgba(22,13,6,.75) 100%)",
        }}
      />

      <div
        className="relative flex h-full flex-col"
        style={{
          paddingTop: "max(2rem, env(safe-area-inset-top))",
          paddingBottom: "max(1.25rem, env(safe-area-inset-bottom))",
          paddingLeft: "var(--menu-inset)",
          paddingRight: "1.25rem",
        }}
      >
        <Reveal>
          <h1
            className={cn(displayClass, "text-[clamp(42px,12vw,58px)] uppercase leading-[0.95] tracking-[0.04em] text-[#f4e6c8] lg:text-[80px]")}
            style={{ textShadow: "0 3px 0 #2a160a, 0 6px 0 rgba(138,106,36,.5), 0 22px 44px rgba(0,0,0,.75)" }}
          >
            Ludo
          </h1>
        </Reveal>

        <Reveal delay={0.08} className="mt-8 w-full max-w-[460px] lg:mt-12">
          <MenuList items={MENU} index={index} setIndex={setIndex} onSelect={onSelect} inset="var(--menu-inset)" />
          <p className={cn(bodyClass, "mt-4 min-h-[40px] max-w-[340px] pl-[0.9rem] text-[15px] leading-5 text-[#e2c98f]/85")}>{current.blurb}</p>
          {notice && (
            <p
              className={cn(bodyClass, "mt-3 inline-block rounded-md px-3 py-1.5 text-[14px] text-[#f4e6c8]")}
              style={{ background: "rgba(0,0,0,.4)", boxShadow: "inset 0 0 0 1px rgba(201,162,74,.5)" }}
            >
              {notice}
            </p>
          )}
        </Reveal>

        <div className="mt-auto flex items-end justify-between gap-4 pt-8">
          <div className="min-w-0">
            {record.games > 0 && (
              <Hint>
                {record.wins} {record.wins === 1 ? "win" : "wins"} · {record.games} {record.games === 1 ? "game" : "games"} at this table
              </Hint>
            )}
            <Hint className="mt-1 hidden lg:block">↑ ↓ choose · ↵ accept · esc back</Hint>
          </div>
          <div className="flex shrink-0 gap-2">
            <Toggle on={settings.sound} onClick={onToggleSound} label="Sound" />
            <Toggle on={settings.music} onClick={onToggleMusic} label="Music" />
          </div>
        </div>
      </div>
    </Fade>
  );
}

/* ------------------------------------------------------------------ */
/* Setup                                                               */
/* ------------------------------------------------------------------ */

function nextColor(players) {
  const used = new Set(players.map((p) => p.color));
  return COLOR_ORDER.find((c) => !used.has(c)) || COLOR_ORDER[0];
}

function cycleColor(players, index) {
  const used = new Set(players.filter((_, i) => i !== index).map((p) => p.color));
  const start = COLOR_ORDER.indexOf(players[index].color);
  for (let k = 1; k <= COLOR_ORDER.length; k += 1) {
    const c = COLOR_ORDER[(start + k) % COLOR_ORDER.length];
    if (!used.has(c)) return c;
  }
  return players[index].color;
}

function defaultPlayer(players, mode, index, humanNames) {
  const aiCount = players.filter((p) => p.kind === "ai").length;
  const kind = mode === "battle" ? "ai" : "human";
  const name = kind === "ai" ? AI_NAMES[aiCount % AI_NAMES.length] : humanNames[index] || `Player ${index + 1}`;
  return { name, color: nextColor(players), kind };
}

export function SetupScreen({ mode, humanNames, aiLevel, onStart, onBack }) {
  const [players, setPlayers] = useState(() => {
    const list = [];
    for (let i = 0; i < 2; i += 1) list.push(defaultPlayer(list, mode, i, humanNames));
    return list;
  });
  const setCount = (n) =>
    setPlayers((list) => {
      const next = list.slice(0, n);
      while (next.length < n) next.push(defaultPlayer(next, mode, next.length, humanNames));
      return next;
    });
  const update = (i, patch) => setPlayers((list) => list.map((p, k) => (k === i ? { ...p, ...patch } : p)));
  const humans = players.filter((p) => p.kind === "human").length;
  const start = () => onStart(players.map((p, i) => ({ ...p, name: p.name.trim() || `Player ${i + 1}`, diff: aiLevel })));

  return (
    <Page
      title={mode === "battle" ? "AI battle" : "Who's playing?"}
      sub={mode === "battle" ? "Pick who sits down, then watch." : "Everyone at the table plays on this screen."}
      onBack={onBack}
    >
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_300px] lg:items-start">
        <Panel className="p-4">
          <div className="flex items-center justify-between">
            <Label>Players</Label>
            <Tabs options={[2, 3, 4].map((n) => ({ key: n, label: n }))} value={players.length} onChange={setCount} />
          </div>
          <div className="mt-4 flex flex-col gap-2">
            {players.map((p, i) => (
              <div key={i} className="flex items-center gap-2 rounded-xl p-1.5" style={{ background: "rgba(255,255,255,.04)", boxShadow: "inset 0 0 0 1px rgba(201,162,74,.16)" }}>
                <button
                  type="button"
                  aria-label="Change colour"
                  title={colorOf(p.color).label}
                  onClick={() => update(i, { color: cycleColor(players, i) })}
                  className="size-11 shrink-0 rounded-full transition-transform active:scale-95"
                >
                  <Token color={p.color} className="size-full" />
                </button>
                <input
                  value={p.name}
                  maxLength={12}
                  onChange={(e) => update(i, { name: e.target.value })}
                  onFocus={(e) => e.target.select()}
                  className={cn(fieldClass, "flex-1")}
                  style={fieldStyle}
                  placeholder={`Player ${i + 1}`}
                />
                <Tabs
                  options={[
                    { key: "human", label: "You" },
                    { key: "ai", label: "AI" },
                  ]}
                  value={p.kind}
                  onChange={(kind) => {
                    const taken = new Set(players.filter((q, k) => k !== i).map((q) => q.name));
                    const freeAi = AI_NAMES.find((n) => !taken.has(n)) || AI_NAMES[i % AI_NAMES.length];
                    update(i, {
                      kind,
                      name:
                        kind === "ai" && (!p.name || /^Player \d$/.test(p.name) || p.name === "You")
                          ? freeAi
                          : kind === "human" && AI_NAMES.includes(p.name)
                            ? humanNames[i] || `Player ${i + 1}`
                            : p.name,
                    });
                  }}
                />
              </div>
            ))}
          </div>
          <Hint className="mt-3">Tap a token to change its colour. Computer players play at {AI_LEVELS[aiLevel]?.label.toLowerCase()} — change that in Settings.</Hint>
        </Panel>
        <div className="flex flex-col gap-2.5">
          <Btn primary full onClick={start}>
            ▶ {humans === 0 ? "Start the battle" : "Start"}
          </Btn>
          <Hint className="hidden lg:block">Seats go clockwise from the bottom left in the order shown. Two players sit opposite each other.</Hint>
        </div>
      </div>
    </Page>
  );
}

/* ------------------------------------------------------------------ */
/* How to play                                                         */
/* ------------------------------------------------------------------ */

const article = (n) => (n === 8 ? "an 8" : `a ${n}`);
const listOr = (values) => {
  const words = values.map(article);
  if (words.length <= 1) return words[0] || "";
  return `${words.slice(0, -1).join(", ")} or ${words[words.length - 1]}`;
};
const ordinal = (n) => (n === 1 ? "first" : n === 2 ? "second" : n === 3 ? "third" : `${n}th`);

/** The rulebook, written from the table's actual rules. */
function buildTopics(rules) {
  const entry = rules.entryThrows.length > 4 ? "any throw" : listOr(rules.entryThrows);
  const specials = listOr(rules.specialThrows);
  const bonuses = [];
  if (rules.bonusOnSpecial) bonuses.push(`throwing ${specials}`);
  if (rules.bonusOnCapture) bonuses.push("capturing a rival");
  if (rules.bonusOnFinish) bonuses.push("bringing a piece home");

  return [
    {
      key: "board",
      title: "The board",
      art: (
        <>
          <Cell label="track" />
          <Cell safe label="safe" />
          <Cell color="red" safe label="start" />
          <Cell color="red" lane label="lane" />
          <Cell label="base">
            <span className="size-4 rounded-full" style={{ boxShadow: "inset 0 0 0 1.5px #7e2116", background: "#e8b9ae" }} />
          </Cell>
        </>
      ),
      body: [
        "The board is a cross. The outer cells of its four arms make the track that every piece walks round. The middle cells of your own arm are your home lane, painted in your colour, and it ends in the centre square.",
        "The big corner squares are the bases, where your four pieces wait before they come out. Your start cell is the safe cell at the foot of your arm, just outside your base.",
        "Cells marked with a cross are safe: the four start cells and the four castle cells, eight in all. Everything else on the track is open ground.",
      ],
    },
    {
      key: "kodi",
      title: "The kodi",
      art: (
        <span className="flex flex-col gap-1.5">
          {[
            [[true, false, false, false], 1],
            [[true, true, false, false], 2],
            [[true, true, true, false], 3],
            [[true, true, true, true], 4],
            [[false, false, false, false], 8],
          ].map(([faces, n]) => (
            <span key={n} className="flex items-center gap-3">
              <Shells faces={faces} size={26} />
              <span className={cn(displayClass, "w-6 text-[15px] text-[#f4e6c8]")}>{n}</span>
              {(n === 4 || n === 8) && <span className={cn(bodyClass, "text-[12px] font-bold uppercase tracking-[0.1em] text-[#c9a24a]")}>special</span>}
            </span>
          ))}
        </span>
      ),
      body: [
        "Four cowrie shells are the dice. Throw them and count the shells lying mouth-up: one up is 1, two is 2, three is 3, all four up is 4.",
        `None up — all four on their backs — is the big throw, ${rules.zeroOpenValue}. There is no 5, 6 or 7.`,
        `${rules.specialThrows.map(article).join(" and ").replace(/^a /, "A ").replace(/^an /, "An ")} are special: they bring a piece out of the base and earn you another throw. Each shell lands either way about half the time, so 2 is the common throw and an 8 turns up about once in sixteen.`,
      ],
    },
    {
      key: "turn",
      title: "Taking a turn",
      art: (
        <>
          <Token color="red" style={{ width: 30, height: 30 }} />
          <Arrow />
          <Cell label="2 ahead">
            <span className="size-5 rounded-full" style={{ boxShadow: "0 0 0 2px #d9614f, 0 0 10px rgba(217,97,79,.7)" }} />
          </Cell>
          <Arrow>·</Arrow>
          <Cell safe label="or here">
            <span className="size-5 rounded-full" style={{ boxShadow: "0 0 0 2px #d9614f, 0 0 10px rgba(217,97,79,.7)" }} />
          </Cell>
        </>
      ),
      body: [
        "Play goes clockwise round the table. On your turn, press THROW KODI. Every piece that can legally move by that number lights up, with a ring on the cell it would land on. Tap the piece you want.",
        "You move one piece the full count. A throw can't be split between pieces or cut short. If only one piece can move, the game moves it for you — turn that off in Settings if you'd rather tap.",
        "If nothing can move, the turn passes after a moment. That mostly happens early, while pieces are still waiting in the base.",
      ],
    },
    {
      key: "base",
      title: "Leaving the base",
      art: (
        <>
          <Token color="red" style={{ width: 30, height: 30 }} />
          <Arrow>{`${rules.entryThrows.length > 4 ? "any" : rules.entryThrows.join(" / ")} →`}</Arrow>
          <Cell color="red" safe label="start">
            <Token color="red" style={{ width: 26, height: 26 }} />
          </Cell>
        </>
      ),
      body: [
        `A piece leaves the base only when you throw ${entry}. It steps onto your start cell, which is safe, and that throw is used up. ${rules.bonusOnSpecial ? "Because a 4 or an 8 also earns another throw, you'll usually move straight after." : ""}`,
        "With several pieces waiting, pick whichever you like — they're all the same until they're on the board.",
        rules.startingPiecesOut > 0
          ? `At this table ${rules.startingPiecesOut === 1 ? "your first piece starts on the board already" : `${rules.startingPiecesOut} pieces start on the board already`}, so the opening throw always moves something. Turn Fast start off in Settings for the traditional all-in-base opening.`
          : "Every piece starts in the base at this table, the traditional way — the first few throws can be a wait for a 4 or an 8.",
      ].filter(Boolean),
    },
    {
      key: "move",
      title: "Moving round",
      art: (
        <>
          <Cell>
            <Token color="red" style={{ width: 26, height: 26 }} />
          </Cell>
          <Cell>
            <Token color="blue" style={{ width: 26, height: 26 }} />
          </Cell>
          <Cell />
          <Cell label="3: jumps over" />
        </>
      ),
      body: [
        "Pieces walk clockwise round the outer track: up the near column of your arm, over the top, down the far column, and on round the next arm. Only the cell you land on matters — pieces jump over anything in their way.",
        "Landing on your own piece stacks them; stacked pieces still move one at a time and can be captured together on open ground.",
        "After a full circuit a piece turns into your home lane instead of passing its start cell again. It never laps the board twice.",
      ],
    },
    {
      key: "safe",
      title: "Safe cells",
      art: (
        <>
          <Cell safe label="shared, safe">
            <span className="flex -space-x-1.5">
              <Token color="red" style={{ width: 22, height: 22 }} />
              <Token color="blue" style={{ width: 22, height: 22 }} />
            </span>
          </Cell>
          <Cell color="green" safe label="a start" />
          <Cell color="red" lane label="your lane" />
        </>
      ),
      body: [
        "A piece on a cell with a cross can't be captured. Rival pieces may share a safe cell and nothing happens to either.",
        "Your home lane and the centre are private — no other player ever passes through them — so a piece is untouchable from the moment it turns for home.",
        "Every other cell on the track is open ground. Count the throws a rival behind you could make: 1, 2, 3, 4 or 8 cells back is within reach.",
      ],
    },
    {
      key: "capture",
      title: "Capturing",
      art: (
        <>
          <Cell label="open ground">
            <Token color="blue" style={{ width: 26, height: 26 }} />
          </Cell>
          <Arrow>←</Arrow>
          <Token color="red" style={{ width: 30, height: 30 }} />
          <Arrow>=</Arrow>
          <Cell label="sent home">
            <span className="size-4 rounded-full" style={{ boxShadow: "inset 0 0 0 1.5px #1d3d5e", background: "#b7cadf" }} />
          </Cell>
        </>
      ),
      body: [
        `Land exactly on a rival piece on open ground and you capture it: it goes straight back to its base and has to come out again on ${entry}.`,
        rules.blocks
          ? "Two or more rival pieces standing together make a block. You can't land there at all — the move simply isn't offered."
          : "If rivals are stacked on open ground, one landing captures the whole stack.",
        rules.bonusOnCapture ? "A capture earns you another throw straight away." : "At this table a capture doesn't earn an extra throw.",
        "You can't be captured on a safe cell, in your lane, or at home — and a piece in the base is out of reach.",
      ],
    },
    {
      key: "home",
      title: "Coming home",
      art: (
        <>
          <Cell color="red" lane />
          <Cell color="red" lane />
          <Cell color="red" lane label="lane" />
          <Arrow />
          <Cell label="home">
            <Token color="red" finished style={{ width: 26, height: 26 }} />
          </Cell>
        </>
      ),
      body: [
        "Once a piece has gone all the way round, it turns up your coloured lane towards the centre.",
        rules.exactFinish
          ? "The last step must land exactly. With two cells to go you need a 2 — a 3 or an 8 won't do, and that piece sits tight until the right number comes."
          : "Any throw big enough to reach the centre finishes the piece; you don't need the exact count at this table.",
        `A piece that reaches the centre is finished and never moves again${rules.bonusOnFinish ? ", and bringing one home earns another throw" : ""}. The first player with all four pieces home wins the baji.`,
      ],
    },
    {
      key: "bonus",
      title: "Bonus throws",
      art: (
        <span className="flex flex-col gap-1.5">
          <span className="flex items-center gap-3">
            <Shells faces={[true, true, true, true]} size={26} />
            <span className={cn(bodyClass, "text-[13px] text-[#e2c98f]")}>4 · throw again</span>
          </span>
          <span className="flex items-center gap-3">
            <Shells faces={[false, false, false, false]} size={26} />
            <span className={cn(bodyClass, "text-[13px] text-[#e2c98f]")}>8 · throw again</span>
          </span>
        </span>
      ),
      body: [
        bonuses.length ? `You throw again after ${bonuses.length === 1 ? bonuses[0] : `${bonuses.slice(0, -1).join(", ")} or ${bonuses[bonuses.length - 1]}`}. Bonus throws chain: a capture with a 4 is two extra throws.` : "There are no bonus throws at this table.",
        rules.bonusOnSpecial ? `Throw ${specials} and find no piece can move? You still throw again.` : "",
        rules.maxConsecutiveSpecial > 0
          ? `Greed has a limit: the ${ordinal(rules.maxConsecutiveSpecial)} special throw in one turn forfeits the turn — no move, and the kodi passes on.`
          : "There's no limit on special throws in a row at this table.",
      ].filter(Boolean),
    },
    {
      key: "win",
      title: "Winning",
      art: (
        <span className="flex gap-1">
          {[0, 1, 2, 3].map((i) => (
            <Token key={i} color="yellow" finished style={{ width: 28, height: 28 }} />
          ))}
        </span>
      ),
      body: [
        `First to bring all ${rules.piecesPerPlayer} pieces home wins the baji, and the game ends there. The result screen shows everyone's captures, throws and eights.`,
        "Games with two players run about eight to ten minutes at normal speed; a full table of four takes around twenty.",
      ],
    },
    {
      key: "tips",
      title: "Playing well",
      body: [
        "Count backwards from your piece: a rival exactly 1, 2, 3, 4 or 8 cells behind can reach you. Eight back is the one people forget.",
        "Rest on crosses. A piece parked on a safe cell can wait for a big throw without fear.",
        "Spread your pieces. One runner far ahead is easy to lose to a single unlucky landing; three pieces mid-track give you choices every throw.",
        "A capture is worth more than it looks: a bonus throw for you, and a rival sent all the way back to wait for a 4 or an 8.",
        "Near home, small throws become precious. Keep a second piece moving so a 1 or a 2 is never wasted.",
      ],
      bullets: true,
    },
    {
      key: "clock",
      title: "The clock",
      body: [
        `Every turn has a clock${rules.turnSeconds > 0 ? ` — ${rules.turnSeconds} seconds` : ", when it's on"} to throw and to move. Let it run out and the turn is skipped; a standing throw is wasted.`,
        rules.maxStrikes > 0
          ? `Let it happen ${rules.maxStrikes} times and you're out of the game: your pieces come off the board and the others play on. The last player left wins.`
          : "Skipped turns never put anyone out at this table.",
        "Pausing stops the clock at a local table. Online, the host's clock is the one that counts, so it keeps running while you're in a menu.",
        "A reload never loses a game: local games are saved after every move, and an online seat is held for you.",
      ],
    },
    {
      key: "online",
      title: "Playing online",
      body: [
        "Choose Play online, enter a name and create a table. You get a six-letter code and a link — share either. Friends type the code or just open the link.",
        "The host's browser runs the table; everyone else connects to it directly, browser to browser. All of you see the same shells fall and the same pieces move.",
        "Lost your connection, or reloaded the page? Open the same link again and you get your seat back with the game exactly where it was — the table holds it for you. The host can hand an empty seat to the computer, or remove it.",
        "The table's clock and skipped-turn rules (see Table rules) apply online too, and the host's settings are the table's. If the host drops out, the others hold the table for a short while; if the host doesn't come back, one of them takes over as host and the game carries on.",
      ],
    },
    {
      key: "controls",
      title: "Controls",
      body: [
        "Phone: tap THROW KODI, tap a glowing piece. The ≡ button pauses; the sound and music buttons sit beside it. Play upright — turn the phone back if it asks.",
        "Desktop: click, or use the keys — Enter or Space throws, ↑ ↓ and Enter work the menus, Esc pauses a game or goes back a screen.",
        "Settings has three animation speeds. Fast is a good choice once you know the board.",
      ],
    },
    {
      key: "rules",
      title: "Table rules",
      body: RULE_OPTIONS.map((opt) => {
        const choice = opt.choices.find((c) => JSON.stringify(c.value) === JSON.stringify(rules[opt.key]));
        return `${opt.label}: ${choice ? choice.label : String(rules[opt.key])}. ${opt.blurb}`;
      }).concat(["Change any of these in Settings. They apply from the next game, and online the host's rules are the table's rules."]),
      bullets: true,
    },
  ];
}

function TopicBody({ topic, large = false }) {
  return (
    <div className="min-w-0">
      <h3 className={cn(displayClass, "uppercase tracking-[0.05em] text-[#f4e6c8]", large ? "text-[24px]" : "text-[17px]")}>{topic.title}</h3>
      {topic.art && <div className="mt-3 flex flex-wrap items-start gap-2.5">{topic.art}</div>}
      {topic.bullets ? (
        <ul className={cn(bodyClass, "mt-3 flex list-disc flex-col gap-1.5 pl-5 text-[#e2c98f]", large ? "text-[15px] leading-6" : "text-[14px] leading-5")}>
          {topic.body.map((line, i) => (
            <li key={i}>{line}</li>
          ))}
        </ul>
      ) : (
        <div className={cn(bodyClass, "mt-3 flex flex-col gap-2.5 text-[#e2c98f]", large ? "text-[15px] leading-6" : "text-[14px] leading-5")}>
          {topic.body.map((line, i) => (
            <p key={i}>{line}</p>
          ))}
        </div>
      )}
    </div>
  );
}

export function RulesScreen({ onBack, rules = DEFAULT_RULES }) {
  const topics = useMemo(() => buildTopics(rules), [rules]);
  const [index, setIndex] = useState(0);
  const topic = topics[Math.min(index, topics.length - 1)];
  return (
    <Page title="How to play" sub="Everything the table expects of you, one topic at a time." onBack={onBack}>
      {/* Desktop: topics on the left, the open one on the right. */}
      <div className="hidden min-h-0 flex-1 lg:grid lg:grid-cols-[280px_minmax(0,1fr)] lg:gap-10">
        <div className="min-h-0 overflow-y-auto pr-2">
          <MenuList
            items={topics.map((t) => ({ key: t.key, label: t.title }))}
            index={index}
            setIndex={setIndex}
            onSelect={(key) => setIndex(topics.findIndex((t) => t.key === key))}
            inset="5vw"
            size="sm"
          />
        </div>
        <Panel key={topic.key} className="min-h-0 overflow-y-auto p-7">
          <TopicBody topic={topic} large />
        </Panel>
      </div>
      {/* Phone: the whole book, in order. */}
      <div className="flex flex-col gap-3 lg:hidden">
        {topics.map((t, i) => (
          <Panel key={t.key} className="flex items-start gap-3 p-4">
            <span
              className={cn(displayClass, "flex size-7 shrink-0 items-center justify-center rounded-full text-[13px] text-[#2a1708]")}
              style={{ background: "linear-gradient(180deg,#ecd383,#c9a24a)" }}
            >
              {i + 1}
            </span>
            <TopicBody topic={t} />
          </Panel>
        ))}
      </div>
    </Page>
  );
}

/* ------------------------------------------------------------------ */
/* Settings                                                            */
/* ------------------------------------------------------------------ */

function Row({ label, blurb, children }) {
  return (
    <div className="flex flex-col gap-2 border-t border-[#c9a24a]/15 py-3 first:border-t-0 first:pt-0 last:pb-0 lg:flex-row lg:items-center lg:justify-between lg:gap-4 lg:py-2">
      <div className="min-w-0">
        <span className={cn(bodyClass, "block text-[15px] font-bold leading-5 text-[#f4e6c8]")}>{label}</span>
        {blurb && <span className={cn(bodyClass, "block text-[13px] leading-4 text-[#b99f72]")}>{blurb}</span>}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

export function SettingsScreen({ settings, onChange, onBack, inGame = false }) {
  const rules = { ...DEFAULT_RULES, ...settings.rules };
  const setRule = (key, value) => onChange({ rules: { ...settings.rules, [key]: value } });
  return (
    <Page title="Settings" sub={inGame ? "Table rules apply from the next game." : "Set the table the way your family plays."} onBack={onBack}>
      <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.45fr)] lg:items-start lg:gap-4">
        <div className="flex flex-col gap-3">
          <Panel className="p-4">
            <Label>Sound</Label>
            <div className="mt-3 flex gap-2">
              <Toggle on={settings.sound} onClick={() => onChange({ sound: !settings.sound })} label="Effects" />
              <Toggle on={settings.music} onClick={() => onChange({ music: !settings.music })} label="Music" />
            </div>
            <div className="mt-4">
              <Label>Animation speed</Label>
              <Tabs className="mt-2" options={SPEED_ORDER.map((k) => ({ key: k, label: SPEEDS[k].label }))} value={settings.speed} onChange={(speed) => onChange({ speed })} />
            </div>
            <div className="mt-4">
              <Row label="Move for me when there's one choice" blurb="Skips the tap when only one piece can move.">
                <Tabs
                  options={[
                    { key: true, label: "On" },
                    { key: false, label: "Off" },
                  ]}
                  value={settings.autoMoveSingle}
                  onChange={(autoMoveSingle) => onChange({ autoMoveSingle })}
                />
              </Row>
            </div>
          </Panel>
          <Panel className="p-4">
            <Label>Computer players</Label>
            <Tabs className="mt-2" options={AI_LEVEL_ORDER.map((k) => ({ key: k, label: AI_LEVELS[k].label }))} value={settings.aiLevel} onChange={(aiLevel) => onChange({ aiLevel })} />
            <Hint className="mt-2">{AI_LEVELS[settings.aiLevel]?.blurb}</Hint>
            <div className="mt-4">
              <Label>Thinking time</Label>
              <Tabs className="mt-2" options={AI_PACE_ORDER.map((k) => ({ key: k, label: AI_PACE[k].label }))} value={settings.aiPace} onChange={(aiPace) => onChange({ aiPace })} />
            </div>
          </Panel>
        </div>
        <Panel className="p-4">
          <Label>Table rules</Label>
          <div className="mt-3 flex flex-col">
            {RULE_OPTIONS.map((opt) => (
              <Row key={opt.key} label={opt.label} blurb={opt.blurb}>
                <Tabs
                  options={opt.choices.map((c) => ({ key: JSON.stringify(c.value), label: c.label }))}
                  value={JSON.stringify(rules[opt.key])}
                  onChange={(key) => setRule(opt.key, opt.choices.find((c) => JSON.stringify(c.value) === key).value)}
                />
              </Row>
            ))}
          </div>
          <button
            type="button"
            onClick={() => onChange({ rules: {} })}
            className={cn(bodyClass, "mt-4 text-[13px] font-bold uppercase tracking-[0.12em] text-[#c9a24a] transition-colors hover:text-[#ead088]")}
          >
            Reset table rules
          </button>
        </Panel>
      </div>
    </Page>
  );
}

/* ------------------------------------------------------------------ */
/* Pause                                                               */
/* ------------------------------------------------------------------ */

export function PauseScreen({ settings, online = false, isHost = false, onResume, onRules, onSettings, onRestart, onMenu, onToggleSound, onToggleMusic }) {
  const [index, setIndex] = useState(0);
  const items = [
    { key: "resume", label: "Resume" },
    { key: "rules", label: "How to play" },
    { key: "settings", label: "Settings" },
    ...(online ? [] : [{ key: "restart", label: "Restart game" }]),
    { key: "menu", label: online ? "Leave the table" : "Main menu" },
  ];
  const pick = (key) => {
    if (key === "resume") onResume();
    else if (key === "rules") onRules();
    else if (key === "settings") onSettings();
    else if (key === "restart") onRestart();
    else onMenu();
  };
  return (
    <Page title="Paused" sub={online ? "The table carries on while you're here." : "The board waits."} className="ludo-menu">
      <div className="mt-2 max-w-[440px] lg:mt-6">
        <MenuList items={items} index={index} setIndex={setIndex} onSelect={pick} inset="5vw" />
      </div>
      <div className="mt-8 flex gap-2">
        <Toggle on={settings.sound} onClick={onToggleSound} label="Sound" />
        <Toggle on={settings.music} onClick={onToggleMusic} label="Music" />
      </div>
      <Hint className="mt-4 hidden lg:block">esc resumes</Hint>
    </Page>
  );
}

/* ------------------------------------------------------------------ */
/* Victory                                                             */
/* ------------------------------------------------------------------ */

function Confetti({ color }) {
  const bits = useMemo(() => {
    const col = colorOf(color);
    const palette = [col.light, col.hex, "#ead088", "#f4e6c8", "#c9a24a"];
    return Array.from({ length: 42 }, (_, i) => ({
      left: (i * 37 + 11) % 100,
      delay: ((i * 53) % 100) / 100,
      dur: 2.6 + ((i * 29) % 100) / 60,
      size: 6 + ((i * 17) % 5),
      color: palette[i % palette.length],
      round: i % 3 === 0,
      drift: ((i * 23) % 40) - 20,
    }));
  }, [color]);
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {bits.map((b, i) => (
        <span
          key={i}
          className="ludo-confetti absolute"
          style={{
            left: `${b.left}%`,
            top: -12,
            width: b.size,
            height: b.round ? b.size : b.size * 1.6,
            borderRadius: b.round ? 999 : 2,
            background: b.color,
            animationDelay: `${b.delay}s`,
            animationDuration: `${b.dur}s`,
            "--drift": `${b.drift}px`,
          }}
        />
      ))}
    </div>
  );
}

export function VictoryScreen({ state, elapsed, online = false, isHost = false, onAgain, onMenu }) {
  const winner = state.players[state.winner];
  const col = colorOf(winner.color);
  const forfeit = state.winBy === "forfeit";
  const prog = progressOf(state, winner.id);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setReady(true), 350);
    return () => clearTimeout(t);
  }, []);
  const mins = Math.max(1, Math.round(elapsed / 60000));
  const th = cn(bodyClass, "px-3 pb-1 pt-3 text-[11px] font-bold uppercase tracking-[0.12em] text-[#c9a24a]");
  const td = cn(bodyClass, "px-3 py-2 text-[14px] text-[#f4e6c8]");
  return (
    <div
      className="ludo-fade-in pointer-events-auto absolute inset-0 z-40 touch-pan-y overflow-y-auto"
      style={{ background: "rgba(16,9,4,.78)", backdropFilter: "blur(4px)", animationDelay: "0.5s" }}
    >
      <Confetti color={winner.color} />
      <div
        className="mx-auto flex min-h-full w-full max-w-[520px] flex-col items-center px-5"
        style={{ paddingTop: "max(2rem, env(safe-area-inset-top))", paddingBottom: "max(1.5rem, env(safe-area-inset-bottom))" }}
      >
        <div className="h-[4vh] shrink-0" />
        <motion.div
          initial={{ scale: 0.6, opacity: 0, rotate: -8 }}
          animate={{ scale: 1, opacity: 1, rotate: 0 }}
          transition={{ type: "spring", stiffness: 260, damping: 18, delay: 0.7 }}
          className="text-[64px] leading-none"
          style={{ filter: "drop-shadow(0 8px 16px rgba(0,0,0,.6))" }}
        >
          🏆
        </motion.div>
        <Reveal delay={0.85} className="mt-3 flex flex-col items-center">
          <h2
            className={cn(displayClass, "text-center text-[clamp(30px,8vw,44px)] uppercase leading-none tracking-[0.05em]")}
            style={{ color: col.light, textShadow: "0 2px 0 #2a160a, 0 8px 22px rgba(0,0,0,.7)" }}
          >
            {winner.name} wins!
          </h2>
          <p className={cn(displayClass, "mt-2 text-[16px] uppercase tracking-[0.08em] text-[#f4e6c8]")}>
            {forfeit ? "Everyone else is out of the game" : `${prog.home} / ${prog.total} pieces home`}
          </p>
          <div className="mt-3 flex gap-1.5">
            {Array.from({ length: prog.total }, (_, i) => (
              <motion.span key={i} initial={{ y: 12, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 1 + i * 0.1, type: "spring", stiffness: 300, damping: 16 }}>
                <Token color={winner.color} finished={i < prog.home || !forfeit} style={{ width: 36, height: 36 }} />
              </motion.span>
            ))}
          </div>
        </Reveal>

        {ready && (
          <Reveal delay={0.9} className="mt-6 w-full">
            <Panel className="overflow-hidden">
              <table className="w-full">
                <thead>
                  <tr>
                    <th className={cn(th, "text-left")}>Player</th>
                    <th className={cn(th, "text-right")}>Home</th>
                    <th className={cn(th, "text-right")}>Caught</th>
                    <th className={cn(th, "text-right")}>Throws</th>
                    <th className={cn(th, "text-right")}>8s</th>
                  </tr>
                </thead>
                <tbody>
                  {state.players.map((p) => {
                    const s = state.stats[p.id];
                    const isWinner = p.id === state.winner;
                    return (
                      <tr key={p.id} className={cn("border-t border-[#c9a24a]/15", isWinner && "font-bold")} style={isWinner ? { background: "rgba(201,162,74,.16)" } : undefined}>
                        <td className={td}>
                          <span className="flex items-center gap-2">
                            <Token color={p.color} style={{ width: 22, height: 22 }} />
                            <span className="truncate">{p.name}</span>
                            {p.out && <span className={cn(bodyClass, "text-[10px] font-bold uppercase tracking-[0.1em] text-[#b99f72]")}>out</span>}
                          </span>
                        </td>
                        <td className={cn(td, "text-right")}>{s.finished}</td>
                        <td className={cn(td, "text-right")}>{s.captures}</td>
                        <td className={cn(td, "text-right")}>{s.throws}</td>
                        <td className={cn(td, "text-right")}>{s.eights}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <Hint className="border-t border-[#c9a24a]/15 px-3 py-2">
                {state.turn} turns · about {mins} {mins === 1 ? "minute" : "minutes"}
              </Hint>
            </Panel>
          </Reveal>
        )}

        <div className="min-h-4 flex-1" />

        <Reveal delay={1.1} className="mt-5 w-full">
          <div className="flex w-full flex-col items-stretch gap-2.5">
            {(!online || isHost) && (
              <Btn primary full onClick={onAgain}>
                ▶ Play again{online ? " together" : ""}
              </Btn>
            )}
            {online && !isHost && <Hint className="text-center">Waiting for the host to play again…</Hint>}
            <Btn full onClick={onMenu}>
              {online ? "Leave the table" : "Main menu"}
            </Btn>
          </div>
        </Reveal>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Online                                                              */
/* ------------------------------------------------------------------ */

export function OnlineScreen({ name, onName, code, onCode, status, error, onHost, onJoin, onBack }) {
  const busy = status === "connecting";
  const ready = name.trim().length > 0;
  const codeOk = code.replace(/[^a-z0-9]/gi, "").length >= 6;
  return (
    <Page title="Play online" sub="Friends anywhere. Share a code or a link." onBack={onBack} backLabel={busy ? "Cancel" : "Back"} escHint={!busy}>
      <div className="flex flex-col gap-4">
        {/* The name comes first: it's the same name whether you open a table or join one. */}
        <Panel className="p-4">
          <Label>Your name</Label>
          <input
            value={name}
            maxLength={12}
            onChange={(e) => onName(e.target.value)}
            placeholder="Your name"
            className={cn(fieldClass, "mt-2 lg:max-w-[380px]")}
            style={fieldStyle}
            disabled={busy}
            autoFocus={!ready}
          />
          <Hint className="mt-2">{ready ? "This is the name the others see at the table." : "Add your name first — the others see it at the table."}</Hint>
        </Panel>
        <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
          <Panel className="p-4">
            <Label>New table</Label>
            <Hint className="mt-2">You'll get a six-letter code and a link to share. Two to four can sit down, and you can add computer players.</Hint>
            <div className="mt-3">
              <Btn primary full disabled={busy || !ready} onClick={onHost}>
                {busy && !code ? "Opening a table…" : "Create a table"}
              </Btn>
            </div>
          </Panel>
          <Panel className="p-4">
            <Label>Join a table</Label>
            <div className="mt-2 flex gap-2">
              <input
                value={code}
                maxLength={8}
                onChange={(e) => onCode(e.target.value.toUpperCase())}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && ready && codeOk && !busy) onJoin();
                }}
                placeholder="ABC123"
                autoCapitalize="characters"
                autoCorrect="off"
                spellCheck={false}
                aria-label="Room code"
                className={cn(fieldClass, "text-center uppercase tracking-[0.3em] placeholder:tracking-[0.3em]")}
                style={fieldStyle}
                disabled={busy}
              />
              <Btn disabled={busy || !ready || !codeOk} onClick={onJoin}>
                {busy && code ? "Joining…" : "Join"}
              </Btn>
            </div>
            {!ready && !busy && codeOk && <Hint className="mt-2 text-[#e2c98f]">Add your name above, then join.</Hint>}
            {busy && <Hint className="mt-3 text-[#e2c98f]">Connecting… this can take a few seconds.</Hint>}
            {error && !busy && <p className={cn(bodyClass, "mt-3 text-[14px] font-semibold text-[#ff8f7a]")}>{error}</p>}
            <Hint className="mt-3">Tables are peer-to-peer, straight between your browsers. A reload brings you back to your seat, and if the host drops out another player takes over.</Hint>
          </Panel>
        </div>
      </div>
    </Page>
  );
}

export function LobbyScreen({ net, isHost, link, aiLevel, onStart, onLeave, onAddComputer, onRemove, onCycleColor, onName }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {}
  };
  const share = async () => {
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({ title: "Ludo", text: `Come play Ludo — table code ${net.code}`, url: link });
        return;
      } catch {}
    }
    copy();
  };
  const seated = net.players.filter((p) => !p.left);
  const canStart = isHost && seated.length >= 2;
  const hostName = net.players.find((p) => p.clientId === net.hostId)?.name || net.players.find((p) => p.host)?.name || "the host";
  return (
    <Page
      title="Your table"
      sub={
        isHost
          ? "Share the code. Start when everyone's sat down."
          : net.hostDown
            ? `${hostName} lost connection — holding the table while they come back…`
            : `Waiting for ${hostName} to start.`
      }
      onBack={onLeave}
      backLabel={isHost ? "Close the table" : "Leave"}
      escHint={false}
    >
      <div className="grid gap-4 lg:grid-cols-[360px_minmax(0,1fr)] lg:items-start">
        <div className="flex flex-col gap-3">
          <Panel className="p-4 text-center">
            <Label>Room code</Label>
            <p className={cn(displayClass, "mt-1 select-text text-[42px] leading-none tracking-[0.35em] text-[#f4e6c8]")} style={{ ...fieldStyle, background: "none", boxShadow: "none", paddingLeft: "0.35em" }}>
              {net.code}
            </p>
            <div className="mt-3 flex justify-center gap-2">
              <Btn small onClick={copy}>
                {copied ? "Link copied" : "Copy link"}
              </Btn>
              <Btn small onClick={share}>
                Share
              </Btn>
            </div>
          </Panel>
          {isHost ? (
            <Btn primary full disabled={!canStart} onClick={onStart}>
              {canStart ? "▶ Start" : "Waiting for players…"}
            </Btn>
          ) : (
            <Hint>The host starts the game. Tap your token to change colour, or your name to change it.</Hint>
          )}
        </div>
        <Panel className="p-4">
          <div className="flex items-center justify-between">
            <Label>Players</Label>
            <Hint>{seated.length} of 4</Hint>
          </div>
          <div className="mt-3 flex flex-col gap-2">
            {seated.map((p) => {
              const me = p.clientId === net.myId;
              return (
                <div
                  key={p.clientId}
                  className="flex items-center gap-2 rounded-xl p-1.5"
                  style={{ background: me ? "rgba(201,162,74,.14)" : "rgba(255,255,255,.04)", boxShadow: "inset 0 0 0 1px rgba(201,162,74,.16)" }}
                >
                  <button
                    type="button"
                    disabled={!me}
                    onClick={onCycleColor}
                    aria-label={me ? "Change colour" : undefined}
                    className="size-10 shrink-0 rounded-full transition-transform active:scale-95 disabled:cursor-default"
                  >
                    <Token color={p.color} className="size-full" />
                  </button>
                  {me ? <NameField value={p.name} onCommit={onName} className="flex-1" /> : <span className={cn(bodyClass, "min-w-0 flex-1 truncate px-1 text-[16px] font-semibold text-[#f4e6c8]")}>{p.name}</span>}
                  <span className={cn(bodyClass, "shrink-0 text-[11px] font-bold uppercase tracking-[0.1em] text-[#c9a24a]")}>
                    {p.host ? "Host" : p.kind === "ai" ? "Computer" : me ? "You" : p.connected === false ? "Away" : ""}
                  </span>
                  {isHost && p.kind === "ai" && (
                    <button type="button" onClick={() => onRemove(p.clientId)} aria-label="Remove computer player" className="px-2 text-[18px] leading-none text-[#b99f72] hover:text-[#ff8f7a]">
                      ×
                    </button>
                  )}
                </div>
              );
            })}
          </div>
          {isHost && seated.length < 4 && (
            <button type="button" onClick={onAddComputer} className={cn(bodyClass, "mt-3 text-[13px] font-bold uppercase tracking-[0.12em] text-[#c9a24a] transition-colors hover:text-[#ead088]")}>
              + Add a computer player ({AI_LEVELS[aiLevel]?.label.toLowerCase()})
            </button>
          )}
          <Hint className="mt-3">Tap your token to change colour. {isHost ? "Two to four can play; seats go clockwise in this order." : ""}</Hint>
        </Panel>
      </div>
    </Page>
  );
}

/**
 * Someone's connection dropped mid-game. A note, not a wall: the table
 * plays on and the clock skips their turns; the host can hand the seat
 * to the computer or put it out of the game now.
 */
export function AwayToast({ players, isHost, onReplace, onRemove }) {
  const gone = players.filter((p) => p.kind === "human" && p.connected === false && !p.left);
  if (gone.length === 0) return null;
  return (
    <div className="ludo-away pointer-events-none absolute inset-x-0 z-30 flex justify-center px-3 lg:inset-x-auto lg:bottom-8 lg:left-8 lg:top-auto lg:justify-start">
      <Panel className="pointer-events-auto flex w-full max-w-[400px] flex-col gap-2 px-4 py-3">
        <span className={cn(bodyClass, "text-[14px] font-bold leading-5 text-[#f4e6c8]")}>{gone.map((p) => p.name).join(" and ")} lost connection</span>
        <span className={cn(bodyClass, "text-[13px] leading-4 text-[#e2c98f]/85")}>
          The same link brings them back to their seat. Until then the clock skips their turns{isHost ? " — or:" : "."}
        </span>
        {isHost &&
          gone.map((p) => (
            <div key={p.clientId} className="flex flex-wrap gap-2">
              <Btn small onClick={() => onReplace(p.clientId)}>
                Computer plays for {p.name}
              </Btn>
              <Btn small onClick={() => onRemove(p.clientId)}>
                Remove {p.name}
              </Btn>
            </div>
          ))}
      </Panel>
    </div>
  );
}

/**
 * The host's connection is gone. The table is on hold while they come
 * back — and if they don't, the players left pick a new host among
 * themselves and carry on.
 */
export function HostDownOverlay({ net, graceMs, onLeave }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(id);
  }, []);
  const name = net.players.find((p) => p.clientId === net.hostId)?.name || "The host";
  const left = net.hostDown === "left";
  const finding = net.hostDown === "finding";
  const remaining = Math.max(0, Math.ceil((net.hostDownSince + graceMs - now) / 1000));
  const title = finding ? "Reconnecting…" : left ? `${name} left the table` : `${name} lost connection`;
  const body = finding
    ? "Finding the table again. This can take a few seconds."
    : left || remaining === 0
      ? "Choosing a new host…"
      : `Holding the table for ${remaining}s. If they don't come back, one of you takes over as host and the game carries on.`;
  return (
    <div className="pointer-events-auto absolute inset-0 z-40 flex items-end justify-center p-4 lg:items-center" style={{ background: "rgba(16,9,4,.6)" }}>
      <Panel className="w-full max-w-[420px] p-5 text-center">
        <span className={cn(displayClass, "block text-[19px] uppercase tracking-[0.05em] text-[#f4e6c8]")}>{title}</span>
        <p className={cn(bodyClass, "mt-1.5 text-[14px] leading-5 text-[#e2c98f]")}>{body}</p>
        {net.rejoining && <Hint className="mt-2">Looking for the others…</Hint>}
        <Btn small full onClick={onLeave} className="mt-4">
          Leave the table
        </Btn>
      </Panel>
    </div>
  );
}

/** You're out of this game. The table plays on; watch it out, or go. */
export function OutToast({ reason, onLeave }) {
  const why =
    reason === "strikes" ? "Three turns went by on the clock." : reason === "removed" ? "The host took your seat out of the game." : "You left the game.";
  return (
    <div
      className="pointer-events-none absolute inset-x-0 bottom-0 z-30 flex justify-center px-3 lg:bottom-6"
      style={{ paddingBottom: "max(0.5rem, env(safe-area-inset-bottom))" }}
    >
      <Panel className="pointer-events-auto flex w-full max-w-[400px] items-center gap-3 px-4 py-3">
        <span className="min-w-0 flex-1">
          <span className={cn(bodyClass, "block text-[14px] font-bold leading-5 text-[#f4e6c8]")}>You're out of this game</span>
          <span className={cn(bodyClass, "block text-[13px] leading-4 text-[#e2c98f]/85")}>{why} You can watch the rest, and you're in for the next one.</span>
        </span>
        <Btn small onClick={onLeave}>
          Leave
        </Btn>
      </Panel>
    </div>
  );
}
