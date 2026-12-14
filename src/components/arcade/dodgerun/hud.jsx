"use client";

import { cn } from "@/lib/utils";
import { motion } from "framer-motion";

import { pixel } from "./pixel-ui";

/** The individual in-race HUD pieces; race-hud.jsx assembles them. */

export function ScoreGlow({ score }) {
  const fade =
    "radial-gradient(ellipse 62% 58% at 50% 50%, black 28%, transparent 74%)";
  return (
    <div className="relative flex items-center justify-center px-6 py-2.5">
      <span
        aria-hidden
        className="absolute -inset-2 backdrop-blur-md"
        style={{
          WebkitMaskImage: fade,
          maskImage: fade,
          background:
            "radial-gradient(ellipse 55% 52% at 50% 50%, rgba(5,6,15,.5), transparent 72%)",
        }}
      />
      <motion.span
        key={score}
        initial={{ scale: score > 0 ? 1.14 : 1 }}
        animate={{ scale: 1 }}
        transition={{ type: "spring", stiffness: 500, damping: 24 }}
        className={cn(pixel.className, "relative text-[17px] leading-none text-white")}
        style={{
          textShadow: "2px 2px 0 #10122b, 0 0 18px rgba(255,157,111,.55)",
        }}
      >
        {score.toLocaleString()}
      </motion.span>
    </div>
  );
}

export function ComboFlame({ mult }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      className="mt-1 flex items-center gap-1 pl-5"
    >
      <motion.span
        key={mult}
        initial={{ scale: 1.6 }}
        animate={{ scale: 1 }}
        transition={{ type: "spring", stiffness: 420, damping: 16 }}
        className={cn(pixel.className, "text-[11px] text-[#ff9d3e]")}
        style={{ textShadow: "2px 2px 0 #10122b, 0 0 14px rgba(255,157,62,.7)" }}
      >
        🔥×{mult}
      </motion.span>
    </motion.div>
  );
}

export function TimeReadout({ seconds, danger }) {
  const m = Math.floor(seconds / 60);
  const s = String(seconds % 60).padStart(2, "0");
  return (
    <motion.span
      animate={danger ? { scale: [1, 1.06, 1] } : {}}
      transition={danger ? { repeat: Infinity, duration: 1 } : {}}
      className={cn(
        pixel.className,
        "text-[15px]",
        danger ? "text-[#ff6961]" : "text-white/90",
      )}
      style={{
        textShadow: danger
          ? "2px 2px 0 #10122b, 0 0 18px rgba(255,60,60,.8)"
          : "2px 2px 0 #10122b",
      }}
    >
      {m}:{s}
    </motion.span>
  );
}

export function Hearts({ lives }) {
  return (
    <div className="flex gap-1" aria-label={`${lives} lives`}>
      {[0, 1, 2].map((i) => (
        <motion.svg
          key={i}
          viewBox="0 0 10 9"
          className="size-5"
          animate={{ scale: i < lives ? 1 : 0.82 }}
        >
          {/* Pixel heart, drawn as a rect grid. */}
          {[
            [1, 0, 3, 1], [6, 0, 3, 1],
            [0, 1, 10, 3],
            [1, 4, 8, 1], [2, 5, 6, 1], [3, 6, 4, 1], [4, 7, 2, 1],
          ].map(([x, y, w, h], j) => (
            <rect
              key={j}
              x={x}
              y={y}
              width={w}
              height={h}
              fill={i < lives ? "#ff5d5d" : "rgba(255,255,255,0.16)"}
            />
          ))}
          {i < lives && <rect x="2" y="1.4" width="2" height="1.2" fill="#ffb3ab" />}
        </motion.svg>
      ))}
    </div>
  );
}

export function MiniBoard({ board }) {
  return (
    <div className="flex flex-col gap-1.5 border-2 border-[#10122b] bg-[#141830]/85 p-2 shadow-[0_3px_0_0_#10122b] backdrop-blur-sm">
      {board.map((row) => (
        <div key={row.id} className="flex items-center gap-1.5">
          <span
            className={cn("size-2", !row.alive && "opacity-30")}
            style={{ background: row.color }}
          />
          <span
            className={cn(
              pixel.className,
              "min-w-[44px] text-right text-[8px]",
              row.you ? "text-white" : "text-white/55",
              !row.alive && "line-through opacity-50",
            )}
          >
            {row.score.toLocaleString()}
          </span>
        </div>
      ))}
    </div>
  );
}

const POWER_META = {
  shield: { icon: "🛡️", color: "#4fd7ff" },
  magnet: { icon: "🧲", color: "#ff7a6c" },
  double: { icon: "💰", color: "#ffd23e" },
  ghost: { icon: "👻", color: "#cfd6ff" },
};

export function PowerChip({ kind, frac }) {
  const meta = POWER_META[kind];
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.6, y: 8 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.6 }}
      className="flex flex-col items-center gap-1 border-2 border-[#10122b] bg-[#141830]/85 px-2 py-1.5 shadow-[0_3px_0_0_#10122b]"
    >
      <span className="text-[14px] leading-none">{meta.icon}</span>
      <span className="block h-1 w-7 overflow-hidden bg-white/[0.14]">
        <span
          className="block h-full transition-[width] duration-150"
          style={{ width: `${frac * 100}%`, background: meta.color }}
        />
      </span>
    </motion.div>
  );
}

export function Countdown({ n }) {
  return (
    <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
      <motion.p
        initial={{ scale: 2.1, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.6, opacity: 0 }}
        transition={{ type: "spring", stiffness: 320, damping: 20 }}
        className={cn(
          pixel.className,
          n === 0
            ? "text-[clamp(40px,12vw,64px)] text-[#43dd85]"
            : "text-[clamp(52px,15vw,80px)] text-white",
        )}
        style={{
          textShadow:
            n === 0
              ? "5px 5px 0 #10122b, 0 0 44px rgba(67,221,133,.8)"
              : "5px 5px 0 #10122b, 0 0 34px rgba(255,255,255,.4)",
        }}
      >
        {n === 0 ? "GO!" : n}
      </motion.p>
    </div>
  );
}
