"use client";

import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import { Press_Start_2P } from "next/font/google";

/**
 * RogueFire's pixel UI kit: the arcade face (self-hosted at build),
 * steel panels with ember accents, chunky buttons with press-down
 * shadows, tabs, toggles, bars and the shared Screen shell.
 */

export const pixel = Press_Start_2P({
  weight: "400",
  subsets: ["latin"],
  display: "swap",
});

export const C = {
  ink: "#0d0a14",
  panel: "#12141c",
  steel: "#1e222e",
  ember: "#ff6b35",
  gold: "#ffd23e",
  cyan: "#7cf5ff",
  green: "#43dd85",
  red: "#ff3a5a",
  text: "#f4f4ff",
};

export function Screen({ children, wide = false, className }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18 }}
      className="pointer-events-auto absolute inset-0 overflow-y-auto"
      style={{ touchAction: "pan-x pan-y" }}
    >
      <div
        className={cn(
          "mx-auto flex min-h-full w-full flex-col items-center px-5",
          wide ? "max-w-[760px] lg:max-w-[920px]" : "max-w-[400px]",
          className,
        )}
        style={{
          paddingTop: "max(1.25rem, env(safe-area-inset-top))",
          paddingBottom: "max(1.25rem, env(safe-area-inset-bottom))",
        }}
      >
        {children}
      </div>
    </motion.div>
  );
}

export function Reveal({ children, delay = 0, className }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={{ duration: 0.3, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function Button({
  primary = false,
  danger = false,
  small = false,
  full = false,
  disabled = false,
  onClick,
  children,
  className,
  title,
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={title}
      className={cn(
        pixel.className,
        "uppercase transition-[filter] duration-100 border-2 border-[#0d0a14]",
        small ? "px-3 py-2 text-[8px]" : "px-5 py-3 text-[10px]",
        full && "w-full text-center",
        disabled ? "cursor-not-allowed opacity-40" : "active:translate-y-[3px]",
        primary
          ? "bg-[#ff6b35] text-[#1a0a04] shadow-[0_4px_0_0_#8a2e1c,inset_0_2px_0_rgba(255,255,255,.35)] hover:brightness-110 active:shadow-[0_1px_0_0_#8a2e1c]"
          : danger
            ? "bg-[#3a1a22] text-[#ff8a9a] shadow-[0_4px_0_0_#0d0a14,inset_0_2px_0_rgba(255,255,255,.08)] hover:brightness-125 active:shadow-[0_1px_0_0_#0d0a14]"
            : "bg-[#1e222e] text-[#e8ecff] shadow-[0_4px_0_0_#0d0a14,inset_0_2px_0_rgba(255,255,255,.12)] hover:brightness-125 active:shadow-[0_1px_0_0_#0d0a14]",
        className,
      )}
    >
      {children}
    </button>
  );
}

export function Panel({ children, className, ...rest }) {
  return (
    <div
      className={cn(
        "border-2 border-[#0d0a14] bg-[#12141c]/95 shadow-[0_5px_0_0_#0d0a14,inset_0_2px_0_rgba(255,255,255,.06)]",
        className,
      )}
      {...rest}
    >
      {children}
    </div>
  );
}

export function Tabs({ options, value, onChange, small = false }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map((opt) => (
        <button
          key={opt.key}
          type="button"
          onClick={() => onChange(opt.key)}
          disabled={opt.disabled}
          className={cn(
            pixel.className,
            "border-2 border-[#0d0a14] uppercase transition-[filter]",
            small
              ? "px-2 py-1.5 text-[7px]"
              : "min-w-[38px] px-2.5 py-2 text-[9px]",
            opt.disabled && "opacity-40",
            opt.key === value
              ? "bg-[#ff6b35] text-[#1a0a04] shadow-[0_3px_0_0_#8a2e1c]"
              : "bg-[#1e222e] text-white/65 shadow-[0_3px_0_0_#0d0a14] hover:brightness-125",
          )}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}

export function Toggle({ on, onClick, label, small = false }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        pixel.className,
        "flex items-center gap-2 border-2 border-[#0d0a14] bg-[#1e222e] uppercase shadow-[0_3px_0_0_#0d0a14] transition-[filter] hover:brightness-125 active:translate-y-[2px] active:shadow-[0_1px_0_0_#0d0a14]",
        small ? "px-2.5 py-2 text-[7px]" : "px-3.5 py-2.5 text-[8px]",
        on ? "text-white" : "text-white/45",
      )}
    >
      <span
        className={cn("block size-2", on ? "bg-[#43dd85]" : "bg-white/20")}
        style={on ? { boxShadow: "0 0 6px rgba(67,221,133,.8)" } : undefined}
      />
      {label}
    </button>
  );
}

export function Heading({ children, className, size = "md" }) {
  return (
    <h2
      className={cn(
        pixel.className,
        "uppercase text-white",
        size === "lg"
          ? "text-[20px] leading-7"
          : size === "sm"
            ? "text-[10px]"
            : "text-[14px] leading-6",
        className,
      )}
      style={{ textShadow: "3px 3px 0 #0d0a14" }}
    >
      {children}
    </h2>
  );
}

export function Label({ children, className }) {
  return (
    <span
      className={cn(
        pixel.className,
        "text-[7px] uppercase leading-4 text-white/45",
        className,
      )}
    >
      {children}
    </span>
  );
}

export function Bar({
  value,
  max,
  color = "#43dd85",
  className,
  segments = 0,
  h = 10,
}) {
  const frac = max > 0 ? Math.max(0, Math.min(1, value / max)) : 0;
  return (
    <div
      className={cn(
        "relative border-2 border-[#0d0a14] bg-[#2a1a1e]",
        className,
      )}
      style={{ height: h }}
    >
      <div
        className="absolute inset-y-0 left-0 transition-[width] duration-150"
        style={{ width: `${frac * 100}%`, background: color }}
      />
      {segments > 0 && (
        <div className="absolute inset-0 flex">
          {Array.from({ length: segments }).map((_, i) => (
            <span
              key={i}
              className="flex-1 border-r border-[#0d0a14]/70 last:border-r-0"
            />
          ))}
        </div>
      )}
    </div>
  );
}

export function HudButton({ label, onClick, children, className }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className={cn(
        "flex size-10 items-center justify-center border-2 border-[#0d0a14] bg-[#12141c]/80 text-white/85 shadow-[0_3px_0_0_#0d0a14] backdrop-blur-sm transition-[filter] hover:brightness-125 active:translate-y-[2px] active:shadow-[0_1px_0_0_#0d0a14]",
        className,
      )}
    >
      {children}
    </button>
  );
}

export function SoundGlyph({ muted }) {
  return muted ? (
    <svg
      viewBox="0 0 16 16"
      className="size-4 fill-none stroke-current"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M2.5 6.2h2.6L9 3v10L5.1 9.8H2.5zM11.5 6l3.5 4M15 6l-3.5 4" />
    </svg>
  ) : (
    <svg
      viewBox="0 0 16 16"
      className="size-4 fill-none stroke-current"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M2.5 6.2h2.6L9 3v10L5.1 9.8H2.5z" />
      <path d="M11.4 5.6a3.4 3.4 0 0 1 0 4.8M13.3 3.9a6 6 0 0 1 0 8.2" />
    </svg>
  );
}

export function Stat({ label, value, color = "#ffffff", className }) {
  return (
    <div className={cn("flex items-baseline justify-between gap-3", className)}>
      <Label>{label}</Label>
      <span className={cn(pixel.className, "text-[9px]")} style={{ color }}>
        {value}
      </span>
    </div>
  );
}

export function Divider({ className }) {
  return <div className={cn("my-3 h-[2px] w-full bg-[#0d0a14]", className)} />;
}

export function Row({ children, className }) {
  return (
    <div className={cn("flex w-full flex-wrap items-center gap-2", className)}>
      {children}
    </div>
  );
}

export function Chip({ children, color = "#7cf5ff", className }) {
  return (
    <span
      className={cn(
        pixel.className,
        "border border-[#0d0a14] px-1.5 py-1 text-[6px] uppercase",
        className,
      )}
      style={{ color, background: "rgba(13,10,20,0.6)" }}
    >
      {children}
    </span>
  );
}

export function TextField({
  value,
  onChange,
  placeholder,
  maxLength = 12,
  className,
  mono = true,
}) {
  return (
    <input
      data-selectable
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      maxLength={maxLength}
      spellCheck={false}
      autoComplete="off"
      className={cn(
        mono && pixel.className,
        "w-full border-2 border-[#0d0a14] bg-[#0d0a14]/70 px-3 py-2.5 text-[10px] uppercase text-white outline-none placeholder:text-white/30 focus:border-[#ff6b35]",
        className,
      )}
    />
  );
}
