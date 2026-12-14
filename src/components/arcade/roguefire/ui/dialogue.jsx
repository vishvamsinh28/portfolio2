"use client";

import { cn } from "@/lib/utils";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useMemo, useRef, useState } from "react";
import { CHARACTERS } from "../content/story";
import { portraitCanvas } from "../render/rig";
import { Button, pixel } from "./kit";

/** A character's pixel portrait as an <img>, rendered once per skin. */
export function Portrait({ who, size = 40, className }) {
  const src = useMemo(() => {
    if (typeof document === "undefined") return null;
    try {
      return portraitCanvas(who).toDataURL();
    } catch {
      return null;
    }
  }, [who]);
  if (!src) return <span className={cn("block bg-[#1e222e]", className)} style={{ width: size, height: size }} />;
  return <img src={src} alt="" width={size} height={size} className={cn("shrink-0 border-2 border-[#0d0a14] bg-[#12141c]", className)} style={{ imageRendering: "pixelated", width: size, height: size }} draggable={false} />;
}

/** Typewriter text; calls onDone when fully shown. */
function Typed({ text, speed = 42, onDone }) {
  const [n, setN] = useState(0);
  const doneRef = useRef(false);
  useEffect(() => {
    setN(0);
    doneRef.current = false;
    let raf = 0;
    let start = null;
    const tick = (now) => {
      if (start == null) start = now;
      const k = Math.min(text.length, Math.floor(((now - start) / 1000) * speed));
      setN(k);
      if (k < text.length) raf = requestAnimationFrame(tick);
      else if (!doneRef.current) {
        doneRef.current = true;
        onDone?.();
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text]);
  return (
    <span>
      {text.slice(0, n)}
      {n < text.length && <span className="animate-pulse">▮</span>}
    </span>
  );
}

/**
 * Radio chatter over the action: one line at a time, bottom-centre,
 * auto-advancing. `line` = { who, text, enemy } or null.
 */
export function Radio({ line, onDone, top = false }) {
  const who = line ? CHARACTERS[line.who] : null;
  return (
    <div className={cn("pointer-events-none absolute left-1/2 z-20 w-[min(92vw,460px)] -translate-x-1/2", top ? "top-[70px]" : "bottom-[72px] lg:bottom-6")}>
      <AnimatePresence mode="wait">
        {line && (
          <motion.div key={line.key} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.18 }} className="flex items-start gap-2 border-2 border-[#0d0a14] bg-[#12141c]/90 p-2 pr-3">
            <Portrait who={who?.skin ?? line.who} size={36} className={line.enemy ? "border-[#ff3a5a]" : ""} />
            <div className="min-w-0 flex-1">
              <span className={cn(pixel.className, "block text-[6px] uppercase leading-3")} style={{ color: line.enemy ? "#ff6b6b" : who?.color ?? "#7cf5ff" }}>
                {who?.callsign ?? line.who} {who && who.callsign !== who.name ? <span className="text-white/35">· {who.name}</span> : null}
              </span>
              <span className={cn(pixel.className, "block text-[7px] leading-[13px] text-white")}>
                <Typed text={line.text} onDone={onDone} />
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/**
 * A cutscene: title card, then lines with portraits. Click/Space/Enter
 * advances; a finished line advances itself after a beat. Skip ends it.
 */
export function Cutscene({ scene, onEnd, stop }) {
  const [i, setI] = useState(-1); // -1 = title card
  const [shown, setShown] = useState(false);
  const lines = scene?.lines ?? [];
  const next = () => {
    if (i >= lines.length - 1) onEnd?.();
    else {
      setI(i + 1);
      setShown(false);
    }
  };
  useEffect(() => {
    const t = setTimeout(() => {
      if (i === -1) next();
    }, 1400);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i]);
  useEffect(() => {
    if (!shown || i < 0) return undefined;
    const t = setTimeout(next, 900 + Math.min(2600, lines[i].text.length * 34));
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shown, i]);
  useEffect(() => {
    const onKey = (e) => {
      if (e.code === "Space" || e.code === "Enter" || e.code === "KeyJ" || e.code === "KeyX") {
        e.preventDefault();
        e.stopPropagation();
        if (i < 0) {
          setI(0);
          setShown(false);
        } else if (!shown) setShown(true);
        else next();
      } else if (e.code === "Escape") {
        e.stopPropagation();
        onEnd?.();
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i, shown]);
  if (!scene) return null;
  const line = i >= 0 ? lines[i] : null;
  const who = line ? CHARACTERS[line.who] : null;
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }} className="pointer-events-auto absolute inset-0 z-30 flex flex-col items-center justify-end bg-[#05060a]/85" onPointerDown={stop}>
      <div className="absolute left-0 right-0 top-0 h-10 bg-[#0d0a14]" />
      <div className="absolute bottom-0 left-0 right-0 h-10 bg-[#0d0a14]" />
      <AnimatePresence mode="wait">
        {i === -1 ? (
          <motion.div key="title" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 flex flex-col items-center justify-center gap-3">
            <span className={cn(pixel.className, "text-[7px] uppercase tracking-[0.2em] text-[#ff6b35]")}>RogueFire</span>
            <span className={cn(pixel.className, "px-6 text-center text-[14px] uppercase leading-7 text-white")} style={{ textShadow: "3px 3px 0 #0d0a14" }}>
              {scene.title}
            </span>
          </motion.div>
        ) : (
          <motion.div key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.16 }} className="mb-14 flex w-[min(94vw,560px)] items-start gap-3 border-2 border-[#0d0a14] bg-[#12141c] p-3" onClick={() => (shown ? next() : setShown(true))}>
            <Portrait who={who?.skin ?? line.who} size={56} className={line.enemy ? "border-[#ff3a5a]" : ""} />
            <div className="min-w-0 flex-1">
              <span className={cn(pixel.className, "block text-[7px] uppercase leading-4")} style={{ color: line.enemy ? "#ff6b6b" : who?.color ?? "#7cf5ff" }}>
                {who?.name ?? line.who} {who?.callsign && who.callsign !== who.name ? <span className="text-white/35">"{who.callsign}"</span> : null}
              </span>
              <span className={cn(pixel.className, "block min-h-[40px] text-[8px] leading-[15px] text-white")}>{shown ? line.text : <Typed text={line.text} onDone={() => setShown(true)} />}</span>
              <span className={cn(pixel.className, "mt-1 block text-[6px] text-white/35")}>
                {i + 1} / {lines.length} · SPACE
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <div className="absolute right-3 top-3 flex gap-2">
        <Button small onClick={onEnd}>
          Skip
        </Button>
      </div>
    </motion.div>
  );
}
