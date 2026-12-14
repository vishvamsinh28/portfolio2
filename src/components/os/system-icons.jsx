"use client";

import { M_PATHS } from "@/components/os/m-icons";
import { useId } from "react";

/**
 * Every icon the shell draws, original artwork in two dialects:
 *
 *  - <FluentIcon>   full-colour, softly shaded glyphs that sit straight on
 *                   the Windows 11 taskbar and Start menu (no tile).
 *  - <ThemedIcon>   Pixel "themed icons": a tonal circle with a single-
 *                   colour glyph tinted from the Material You palette.
 *
 * Apps are addressed by key: files, projects, arcade, blogs, experience,
 * mail, github, linkedin, x, instagram.
 */

/* ---------------------------------------------------------------- */
/* Monochrome glyphs (24×24) — the themed icons and small UI         */
/* ---------------------------------------------------------------- */

const STROKE = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.9,
  strokeLinecap: "round",
  strokeLinejoin: "round",
};

const GLYPHS = {
  files: (
    <path
      {...STROKE}
      d="M3.5 7.2c0-1 .8-1.7 1.7-1.7h4l2 2.2h7.6c1 0 1.7.8 1.7 1.7v8.4c0 1-.8 1.7-1.7 1.7H5.2c-1 0-1.7-.8-1.7-1.7z"
    />
  ),
  projects: <path fill="currentColor" d={M_PATHS.play} />,
  arcade: <path fill="currentColor" d={M_PATHS.games} />,
  blogs: <path fill="currentColor" d={M_PATHS.bulb} />,
  experience: <path fill="currentColor" d={M_PATHS.event} />,
  mail: <path fill="currentColor" d={M_PATHS.mail} />,
  github: (
    <path
      fill="currentColor"
      transform="translate(2 2) scale(1.25)"
      d="M8 0a8 8 0 0 0-2.5 15.6c.4 0 .5-.2.5-.4v-1.4c-2.2.5-2.7-1-2.7-1-.4-.9-.9-1.2-.9-1.2-.7-.5.1-.5.1-.5.8.1 1.2.9 1.2.9.7 1.2 1.9.9 2.4.7 0-.5.3-.9.5-1.1-1.8-.2-3.6-.9-3.6-4a3 3 0 0 1 .8-2.1c0-.2-.3-1 .1-2.1 0 0 .7-.2 2.2.8a7.5 7.5 0 0 1 4 0c1.5-1 2.2-.8 2.2-.8.4 1.1.1 1.9.1 2.1a3 3 0 0 1 .8 2.1c0 3.1-1.9 3.8-3.7 4 .3.3.6.8.6 1.5v2.2c0 .2.1.5.5.4A8 8 0 0 0 8 0z"
    />
  ),
  linkedin: (
    <path
      fill="currentColor"
      d="M20.4 20.5h-3.6v-5.6c0-1.3 0-3-1.9-3s-2.1 1.4-2.1 2.9v5.7H9.3V9h3.4v1.6c.5-.9 1.6-1.9 3.4-1.9 3.6 0 4.3 2.4 4.3 5.5zM5.3 7.4a2.1 2.1 0 1 1 0-4.1 2.1 2.1 0 0 1 0 4.1zM7.1 20.5H3.5V9h3.6z"
    />
  ),
  x: (
    <path
      fill="currentColor"
      transform="translate(3 3) scale(.75)"
      d="M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z"
    />
  ),
  instagram: (
    <g {...STROKE}>
      <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.2" cy="6.8" r=".6" fill="currentColor" stroke="none" />
    </g>
  ),
};

/** A bare single-colour glyph, sized by className. */
export function Glyph({ name, className }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={className}>
      {GLYPHS[name]}
    </svg>
  );
}

/** Pixel themed icon: tonal circle, glyph tinted from the palette. */
export function ThemedIcon({ name }) {
  return (
    <span
      aria-hidden
      className="flex size-full items-center justify-center rounded-full bg-[#2b3445] text-[#c5dafc] shadow-[0_2px_6px_rgba(0,0,0,.35)]"
    >
      <Glyph name={name} className="size-[46%]" />
    </span>
  );
}

/* ---------------------------------------------------------------- */
/* Fluent-style colour icons (48×48) — the Windows desktop           */
/* ---------------------------------------------------------------- */

function useIds(...names) {
  const base = useId().replace(/:/g, "");
  return Object.fromEntries(names.map((n) => [n, `${base}-${n}`]));
}

const FLUENT = {
  files: function Files() {
    const id = useIds("back", "front");
    return (
      <>
        <defs>
          <linearGradient id={id.back} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#f0b429" />
            <stop offset="1" stopColor="#d48806" />
          </linearGradient>
          <linearGradient id={id.front} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ffe28a" />
            <stop offset="1" stopColor="#ffc53d" />
          </linearGradient>
        </defs>
        <path
          d="M5 11c0-1.7 1.3-3 3-3h10l4 4h18c1.7 0 3 1.3 3 3v21c0 1.7-1.3 3-3 3H8c-1.7 0-3-1.3-3-3z"
          fill={`url(#${id.back})`}
        />
        <path
          d="M5 18c0-1.7 1.3-3 3-3h32c1.7 0 3 1.3 3 3v19c0 1.7-1.3 3-3 3H8c-1.7 0-3-1.3-3-3z"
          fill={`url(#${id.front})`}
        />
      </>
    );
  },
  projects: function Projects() {
    const id = useIds("bag");
    return (
      <>
        <defs>
          <linearGradient id={id.bag} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#35b6ff" />
            <stop offset="1" stopColor="#0a5fd6" />
          </linearGradient>
        </defs>
        <path d="M17 15v-3a7 7 0 0 1 14 0v3" fill="none" stroke="#9adcff" strokeWidth="3" strokeLinecap="round" />
        <path d="M6 16a3 3 0 0 1 3-3h30a3 3 0 0 1 3 3v22a5 5 0 0 1-5 5H11a5 5 0 0 1-5-5z" fill={`url(#${id.bag})`} />
        <rect x="16.500" y="20.500" width="6.500" height="6.500" rx="1" fill="#fff" />
        <rect x="25" y="20.500" width="6.500" height="6.500" rx="1" fill="#fff" fillOpacity=".85" />
        <rect x="16.500" y="29" width="6.500" height="6.500" rx="1" fill="#fff" fillOpacity=".85" />
        <rect x="25" y="29" width="6.500" height="6.500" rx="1" fill="#fff" fillOpacity=".7" />
      </>
    );
  },
  arcade: function Arcade() {
    const id = useIds("pad");
    return (
      <>
        <defs>
          <linearGradient id={id.pad} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#b18cff" />
            <stop offset="1" stopColor="#6c3ce0" />
          </linearGradient>
        </defs>
        <path
          d="M14 13h20a8 8 0 0 1 7.7 5.9l2.2 8.2a5.4 5.4 0 0 1-9.3 4.8L31 28H17l-3.6 3.9a5.4 5.4 0 0 1-9.3-4.8l2.2-8.2A8 8 0 0 1 14 13z"
          fill={`url(#${id.pad})`}
        />
        <path d="M15 18.5v6M12 21.5h6" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" />
        <circle cx="32" cy="19.5" r="2" fill="#ffd166" />
        <circle cx="35.5" cy="23.5" r="2" fill="#7ce0a6" />
      </>
    );
  },
  blogs: function Blogs() {
    const id = useIds("pad");
    return (
      <>
        <defs>
          <linearGradient id={id.pad} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#8fdcff" />
            <stop offset="1" stopColor="#3aa0f0" />
          </linearGradient>
        </defs>
        <rect x="8" y="7" width="32" height="37" rx="4" fill={`url(#${id.pad})`} />
        <rect x="12" y="13" width="24" height="27" rx="2" fill="#f7fbff" />
        <path d="M16 20h16M16 26h16M16 32h10" stroke="#5b8fc4" strokeWidth="2" strokeLinecap="round" />
        {[15, 21, 27, 33].map((x) => (
          <rect key={x} x={x - 1.5} y="3" width="3" height="8" rx="1.500" fill="#4a5568" />
        ))}
      </>
    );
  },
  experience: function Experience() {
    return (
      <>
        <rect x="5" y="8" width="38" height="34" rx="4" fill="#f4f7fb" />
        <path d="M5 12a4 4 0 0 1 4-4h30a4 4 0 0 1 4 4v5H5z" fill="#1f7ae0" />
        <path d="M15 5v7M33 5v7" stroke="#0f4fa0" strokeWidth="3" strokeLinecap="round" />
        {[0, 1, 2].map((row) =>
          [0, 1, 2, 3].map((col) => (
            <rect
              key={`${row}${col}`}
              x={11 + col * 7.4}
              y={22 + row * 6.4}
              width="4.4"
              height="3.6"
              rx="1"
              fill={row === 1 && col === 2 ? "#1f7ae0" : "#c4d3e6"}
            />
          )),
        )}
      </>
    );
  },
  mail: function Mail() {
    const id = useIds("env");
    return (
      <>
        <defs>
          <linearGradient id={id.env} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#4fb3ff" />
            <stop offset="1" stopColor="#0a6bd6" />
          </linearGradient>
        </defs>
        <rect x="4" y="10" width="40" height="29" rx="4" fill={`url(#${id.env})`} />
        <path d="m5.5 12.5 18.5 14 18.5-14" fill="none" stroke="#dff1ff" strokeWidth="2.6" strokeLinejoin="round" />
      </>
    );
  },
  github: function GitHub() {
    return (
      <>
        <circle cx="24" cy="24" r="19" fill="#f0f3f6" />
        <g transform="translate(9 9) scale(1.25)" style={{ color: "#171a1f" }}>
          {GLYPHS.github}
        </g>
      </>
    );
  },
  linkedin: function LinkedIn() {
    return (
      <>
        <rect x="5" y="5" width="38" height="38" rx="7" fill="#0a66c2" />
        <g transform="translate(9 9) scale(1.25)" style={{ color: "#fff" }}>
          {GLYPHS.linkedin}
        </g>
      </>
    );
  },
  x: function X() {
    return (
      <>
        <rect x="5" y="5" width="38" height="38" rx="9" fill="#0b0b0c" stroke="#ffffff" strokeOpacity=".16" />
        <g transform="translate(12 12)" style={{ color: "#fff" }}>
          {GLYPHS.x}
        </g>
      </>
    );
  },
  instagram: function Instagram() {
    const id = useIds("ig");
    return (
      <>
        <defs>
          <linearGradient id={id.ig} x1="0" y1="1" x2="1" y2="0">
            <stop offset="0" stopColor="#feda75" />
            <stop offset=".45" stopColor="#e1306c" />
            <stop offset="1" stopColor="#833ab4" />
          </linearGradient>
        </defs>
        <rect x="5" y="5" width="38" height="38" rx="11" fill={`url(#${id.ig})`} />
        <rect x="13" y="13" width="22" height="22" rx="7" fill="none" stroke="#fff" strokeWidth="2.8" />
        <circle cx="24" cy="24" r="5.2" fill="none" stroke="#fff" strokeWidth="2.8" />
        <circle cx="30.6" cy="17.4" r="1.6" fill="#fff" />
      </>
    );
  },
};

export function FluentIcon({ name, className }) {
  const Art = FLUENT[name];
  return (
    <svg viewBox="0 0 48 48" aria-hidden className={className}>
      <Art />
    </svg>
  );
}

/* The Start button: four soft tiles in the accent blue. */
export function StartGlyph({ className }) {
  const id = useIds("tile");
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={className}>
      <defs>
        <linearGradient id={id.tile} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#8fdcff" />
          <stop offset="1" stopColor="#1a8cff" />
        </linearGradient>
      </defs>
      <rect x="2.5" y="2.5" width="8.6" height="8.6" rx="1.2" fill={`url(#${id.tile})`} />
      <rect x="12.9" y="2.5" width="8.6" height="8.6" rx="1.2" fill={`url(#${id.tile})`} />
      <rect x="2.5" y="12.9" width="8.6" height="8.6" rx="1.2" fill={`url(#${id.tile})`} />
      <rect x="12.9" y="12.9" width="8.6" height="8.6" rx="1.2" fill={`url(#${id.tile})`} />
    </svg>
  );
}
