"use client";

import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import { useEffect, useState } from "react";

import { PixelButton, PixelHeading, PixelPanel, Reveal, pixel, pixelLabel } from "./pixel-ui";

const SOLO_RANKS = [
  { min: 3000, color: "#ffd60a", text: "3000+?! The road files a restraining order." },
  { min: 2000, color: "#b78cff", text: "2000+. Lasers now ask YOU for timing." },
  { min: 1200, color: "#4fe3c1", text: "1200+! Certified traffic hazard." },
  { min: 600, color: "#9cd2ff", text: "600+. The crates are getting nervous." },
  { min: 200, color: "rgba(255,255,255,0.72)", text: "Respectable. The spikes barely noticed." },
  { min: 0, color: "rgba(255,255,255,0.55)", text: "The first crate says hi. Again." },
];

const TIPS = [
  "Hold, don't tap — you steer like a hovercraft.",
  "The shiny route is usually the spiky route. Usually worth it.",
  "Lasers blink before they bite. Cross on the dark beat.",
  "A shield in the pocket makes diamonds cheap.",
  "Shoulder-check bots into spikes. It's legal. It's encouraged.",
  "Your combo is worth more than any single coin. Protect it.",
];

export function ResultsScreen({ results, best, onAgain, onSetup, onMenu, stop }) {
  const isRace = results.mode === "bots";
  const shown = useCountUp(results.score, 0.7, 0.25);
  const settled = shown === results.score;
  const rank = SOLO_RANKS.find((tier) => results.score >= tier.min);
  const [tip] = useState(() => Math.floor(Math.random() * TIPS.length));

  return (
    <>
      <div className="h-[7vh] shrink-0" />
      {isRace ? (
        <>
          <Reveal>
            <PixelHeading
              className={cn("text-[clamp(16px,4.6vw,22px)]", results.won && "text-[#ffd23e]")}
            >
              {results.won ? "You win!" : `${ordinal(results.rank)} place`}
            </PixelHeading>
          </Reveal>

          <Reveal delay={0.08} className="w-full">
            <div className="mt-6 w-full space-y-1.5">
              {results.board.map((row, i) => (
                <motion.div
                  key={row.id}
                  initial={{ opacity: 0, x: -14 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.14 + i * 0.07 }}
                  className={cn(
                    "flex items-center gap-3 border-2 px-3.5 py-2.5",
                    row.you
                      ? "border-[#ffd23e]/70 bg-[#2a2410]/90 shadow-[0_3px_0_0_#10122b]"
                      : "border-[#10122b] bg-[#141830]/90 shadow-[0_3px_0_0_#10122b]",
                  )}
                >
                  <span className={cn(pixel.className, "w-5 text-[9px] text-white/50")}>
                    {i + 1}
                  </span>
                  <span className="size-3" style={{ background: row.color }} />
                  <span
                    className={cn(
                      pixel.className,
                      "min-w-0 flex-1 truncate text-[9px] uppercase text-white",
                    )}
                  >
                    {row.you ? "You" : row.name}
                  </span>
                  {!row.alive && <span className="text-foot opacity-60">💀</span>}
                  <span className={cn(pixel.className, "text-[10px] text-white")}>
                    {row.score.toLocaleString()}
                  </span>
                </motion.div>
              ))}
            </div>
          </Reveal>
        </>
      ) : (
        <>
          <Reveal>
            <p className={cn(pixel.className, pixelLabel)}>Score</p>
          </Reveal>
          <Reveal delay={0.04}>
            <p
              className={cn(
                pixel.className,
                "mt-4 text-[clamp(34px,10vw,46px)] leading-none text-white",
              )}
              style={{ textShadow: "4px 4px 0 #10122b, 0 0 34px rgba(255,157,111,.35)" }}
            >
              {shown.toLocaleString()}
            </p>
          </Reveal>
          <div className="mt-5 h-9">
            {settled &&
              (results.newBest ? (
                <motion.p
                  initial={{ scale: 1.5, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ type: "spring", stiffness: 380, damping: 18 }}
                  className={cn(
                    pixel.className,
                    "border-2 border-[#10122b] bg-[#2a2410] px-4 py-2 text-[9px] uppercase text-[#ffd23e] shadow-[0_3px_0_0_#10122b]",
                  )}
                  style={{ textShadow: "0 0 14px rgba(255,214,10,.5)" }}
                >
                  ★ New best
                </motion.p>
              ) : (
                best > 0 && (
                  <motion.p
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className={cn(pixel.className, "text-[9px] uppercase text-white/50")}
                  >
                    Best · {best.toLocaleString()}
                  </motion.p>
                )
              ))}
          </div>
          <div className="h-6">
            {settled && (
              <motion.p
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: 0.1 }}
                className="px-4 text-center text-subhead font-medium"
                style={{ color: rank.color }}
              >
                {rank.text}
              </motion.p>
            )}
          </div>
        </>
      )}

      <Reveal delay={isRace ? 0.3 : 0.2} className="w-full">
        <div className="mt-6 grid w-full grid-cols-3 gap-2">
          <Stat label="Coins" value={results.coins} />
          <Stat label="Combo" value={`x${results.combo}`} />
          <Stat label="Distance" value={fmtDist(results.dist)} />
        </div>
      </Reveal>

      <div className="min-h-5 flex-1" />

      <Reveal delay={isRace ? 0.38 : 0.3} className="w-full">
        <div
          className="pointer-events-auto flex w-full flex-col items-stretch gap-3"
          onPointerDown={stop}
        >
          <PixelButton primary full onClick={onAgain}>
            ▶ {isRace ? "Rematch" : "Play again"}
          </PixelButton>
          <div className="flex justify-center gap-2.5">
            {isRace && (
              <PixelButton small onClick={onSetup}>
                Race setup
              </PixelButton>
            )}
            <PixelButton small onClick={onMenu}>
              Menu
            </PixelButton>
          </div>
        </div>
      </Reveal>

      <Reveal delay={0.5}>
        <p className="mt-6 max-w-[290px] text-center text-foot leading-5 text-white/40">
          {TIPS[tip]}
        </p>
      </Reveal>
    </>
  );
}

function Stat({ label, value }) {
  return (
    <PixelPanel className="px-2 py-3 text-center">
      <p className={cn(pixel.className, "text-[11px] text-white")}>{value}</p>
      <p className={cn(pixel.className, "mt-2 text-[7px] uppercase text-white/45")}>
        {label}
      </p>
    </PixelPanel>
  );
}

const ordinal = (n) =>
  `${n}${["th", "st", "nd", "rd"][((n % 100) - 20) % 10] || ["th", "st", "nd", "rd"][n % 100] || "th"}`;

const fmtDist = (u) => {
  const m = u / 10;
  return m >= 1000 ? `${(m / 1000).toFixed(2)}km` : `${Math.round(m)}m`;
};

/** Count from 0 to target with an ease-out, for the score reveal. */
function useCountUp(target, duration = 0.7, delay = 0.2) {
  const [value, setValue] = useState(target === 0 ? 0 : -1);
  useEffect(() => {
    if (target === 0) {
      setValue(0);
      return undefined;
    }
    let raf;
    const start = performance.now() + delay * 1000;
    const tick = (now) => {
      if (now < start) {
        setValue(0);
        raf = requestAnimationFrame(tick);
        return;
      }
      const p = Math.min((now - start) / (duration * 1000), 1);
      setValue(Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration, delay]);
  return value === -1 ? 0 : value;
}
