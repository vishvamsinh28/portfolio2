"use client";

import { cn } from "@/lib/utils";
import { motion } from "framer-motion";

/**
 * Phones play the arcade upright. Rather than letting a landscape
 * layout squash the field, block play behind this prompt — the game
 * pauses itself underneath, so rotating back resumes the run intact.
 * `fontClass` lets each game speak in its own typeface.
 */
export function RotateGate({ fontClass = "", accent = "#ffd23e" }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.15 }}
      // The games treat any pointer on their surface as steering; this
      // screen must not become a hop or a hold.
      onPointerDown={(event) => event.stopPropagation()}
      className="fixed inset-0 z-[130] flex flex-col items-center justify-center gap-6 bg-[#05060f] px-8 text-center"
    >
      <motion.svg
        viewBox="0 0 40 64"
        className="h-20 w-auto"
        animate={{ rotate: [-90, -90, 0, 0] }}
        transition={{
          duration: 2.8,
          times: [0, 0.3, 0.62, 1],
          repeat: Infinity,
          ease: [0.22, 1, 0.36, 1],
        }}
      >
        <rect x="4" y="1" width="32" height="62" rx="5" fill="#10122b" />
        <rect x="7" y="4" width="26" height="56" rx="3" fill={accent} opacity="0.16" />
        <rect x="7" y="4" width="26" height="56" rx="3" fill="none" stroke={accent} strokeWidth="1.5" />
        <rect x="15" y="55" width="10" height="2" rx="1" fill={accent} opacity="0.7" />
        <rect x="16" y="7" width="8" height="2" rx="1" fill={accent} opacity="0.45" />
      </motion.svg>

      <p
        className={cn(fontClass, "text-[11px] uppercase leading-5 text-white")}
        style={{ textShadow: "2px 2px 0 #10122b" }}
      >
        Rotate to portrait
      </p>
      <p className="max-w-[260px] text-foot leading-5 text-white/55">
        This one plays upright. Turn your phone back and the run picks up
        exactly where you left it.
      </p>
    </motion.div>
  );
}
