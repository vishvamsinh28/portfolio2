"use client";

import { motion } from "framer-motion";
import { useEffect, useState } from "react";

/**
 * The Windows lock screen: the wallpaper, a large clock and the date.
 * Any click or key slides it away — there is nobody to sign in as.
 */
export function LockScreen({ onUnlock }) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 10_000);
    // Skip the click/keypress that locked the screen in the first place.
    const arm = setTimeout(() => window.addEventListener("keydown", onUnlock), 300);
    return () => {
      clearInterval(id);
      clearTimeout(arm);
      window.removeEventListener("keydown", onUnlock);
    };
  }, [onUnlock]);

  return (
    <motion.button
      type="button"
      aria-label="Unlock"
      onClick={onUnlock}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ y: "-100%", transition: { duration: 0.35, ease: [0.3, 0, 0.8, 0.15] } }}
      transition={{ duration: 0.25 }}
      className="desktop-bg fixed inset-0 z-[300] hidden cursor-default flex-col items-center text-white lg:flex"
    >
      <span aria-hidden className="absolute inset-0 bg-black/25 backdrop-blur-sm" />
      <span className="relative mt-[14vh] text-[112px] font-semibold leading-none tabular-nums [text-shadow:0_2px_24px_rgba(0,0,0,.35)]">
        {now.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }).replace(/\s?[AP]M$/, "")}
      </span>
      <span className="relative mt-4 text-[24px] font-semibold [text-shadow:0_1px_12px_rgba(0,0,0,.35)]">
        {now.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}
      </span>
      <span className="relative mt-auto pb-10 text-[13px] text-white/75">Click or press any key to unlock</span>
    </motion.button>
  );
}
