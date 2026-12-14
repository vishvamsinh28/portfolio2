"use client";

import { memo } from "react";

import { ARM, BASES, BASE_RECT, CELLS, LANES, N, RING } from "./board";
import { PALETTE, colorOf } from "./theme";

/**
 * The board itself, as one SVG: a teak frame, a cream painted face,
 * the cross of cells drawn in ink with a brass thread, the four base
 * panels in their seat colours with bandhani dots around them, and the
 * centre square with its lotus. Seats without a player paint neutral,
 * so a two-player game reads as a two-player board. Static and
 * memoised — pieces live on a layer above it.
 */

export const PAD = 0.9; // frame width, in cells

const P = PALETTE;

/** Rotate a continuous board point a quarter turn clockwise, `k` times. */
const rot = (x, y, k) => {
  let p = [x, y];
  for (let i = 0; i < k; i += 1) p = [N - p[1], p[0]];
  return p;
};

const CROSS_PATH = (() => {
  const L = ARM;
  const pts = [
    [L, 0], [L + 3, 0], [L + 3, L], [N, L], [N, L + 3], [L + 3, L + 3],
    [L + 3, N], [L, N], [L, L + 3], [0, L + 3], [0, L], [L, L],
  ];
  return `M${pts.map(([x, y]) => `${x} ${y}`).join("L")}Z`;
})();

function Rosette({ cx, cy, r, fill, opacity }) {
  const petals = [];
  for (let i = 0; i < 12; i += 1) {
    petals.push(
      <ellipse
        key={i}
        cx={cx}
        cy={cy - r * 0.55}
        rx={r * 0.2}
        ry={r * 0.45}
        transform={`rotate(${i * 30} ${cx} ${cy})`}
      />,
    );
  }
  return (
    <g fill={fill} opacity={opacity}>
      {petals}
      <circle cx={cx} cy={cy} r={r * 0.22} />
    </g>
  );
}

function Cross({ cx, cy, stroke, opacity = 0.8 }) {
  const d = 0.24;
  return (
    <g stroke={stroke} strokeWidth="0.07" strokeLinecap="round" fill="none" opacity={opacity}>
      <path d={`M${cx - d} ${cy - d}L${cx + d} ${cy + d}M${cx + d} ${cy - d}L${cx - d} ${cy + d}`} />
      <circle cx={cx} cy={cy} r="0.1" fill={stroke} stroke="none" />
    </g>
  );
}

export const BoardArt = memo(function BoardArt({ seatColors = [], className, style, uid = "am" }) {
  const size = N + 2 * PAD;
  const colorFor = (seat) => (seatColors[seat] ? colorOf(seatColors[seat]) : null);

  const cells = [];
  const marks = [];
  for (const id of RING) {
    const c = CELLS[id];
    const col = c.seat != null ? colorFor(c.seat) : null;
    let fill = P.creamLight;
    if (c.start) fill = col ? col.hex : P.creamDark;
    cells.push(<rect key={id} x={c.x + 0.05} y={c.y + 0.05} width="0.9" height="0.9" rx="0.07" fill={fill} />);
    if (c.safe) {
      marks.push(<Cross key={`m${id}`} cx={c.x + 0.5} cy={c.y + 0.5} stroke={c.start ? P.creamLight : P.ink} opacity={c.start ? 0.9 : 0.7} />);
    }
  }
  LANES.forEach((lane, seat) => {
    const col = colorFor(seat);
    lane.forEach((id, j) => {
      const c = CELLS[id];
      cells.push(
        <rect key={id} x={c.x + 0.05} y={c.y + 0.05} width="0.9" height="0.9" rx="0.07" fill={col ? col.tint : "#e4d3ae"} />,
      );
      if (j === 0) {
        marks.push(
          <path
            key={`a${id}`}
            d="M-0.2 0.13L0 -0.11L0.2 0.13"
            fill="none"
            stroke={col ? col.dark : P.ink}
            strokeWidth="0.07"
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity="0.7"
            transform={`translate(${c.x + 0.5} ${c.y + 0.5}) rotate(${seat * 90})`}
          />,
        );
      }
    });
  });

  const bases = BASE_RECT.map((r, seat) => {
    const col = colorFor(seat);
    const band = col ? col.hex : "#d5bf96";
    const inner = { x: r.x + 0.46, y: r.y + 0.46, w: r.w - 0.92, h: r.h - 0.92 };
    const dots = [];
    const mid = 0.23;
    for (let i = 0; i < 9; i += 1) {
      const t = r.x + 0.5 + (i * (r.w - 1)) / 8;
      dots.push(<circle key={`t${i}`} cx={t} cy={r.y + mid} r="0.05" />);
      dots.push(<circle key={`b${i}`} cx={t} cy={r.y + r.h - mid} r="0.05" />);
      const u = r.y + 0.5 + (i * (r.h - 1)) / 8;
      dots.push(<circle key={`l${i}`} cx={r.x + mid} cy={u} r="0.05" />);
      dots.push(<circle key={`r${i}`} cx={r.x + r.w - mid} cy={u} r="0.05" />);
    }
    const centre = BASES[seat].centre;
    return (
      <g key={`base${seat}`}>
        <rect x={r.x} y={r.y} width={r.w} height={r.h} fill={band} />
        <g fill={P.creamLight} opacity={col ? 0.55 : 0.35}>{dots}</g>
        <rect x={inner.x} y={inner.y} width={inner.w} height={inner.h} rx="0.14" fill={P.creamLight} />
        <rect x={inner.x} y={inner.y} width={inner.w} height={inner.h} rx="0.14" fill="none" stroke={P.ink} strokeWidth="0.04" opacity="0.5" />
        <Rosette cx={centre.x} cy={centre.y} r={1.7} fill={col ? col.hex : P.ink} opacity={col ? 0.13 : 0.06} />
        {col &&
          BASES[seat].slots.map((s, i) => (
            <g key={i}>
              <circle cx={s.x} cy={s.y} r="0.38" fill={col.tint} opacity="0.7" />
              <circle cx={s.x} cy={s.y} r="0.38" fill="none" stroke={col.dark} strokeWidth="0.045" strokeDasharray="0.13 0.09" opacity="0.7" />
            </g>
          ))}
      </g>
    );
  });

  const wedges = [0, 1, 2, 3].map((seat) => {
    const col = colorFor(seat);
    const L = ARM;
    const pts = [
      rot(L, L + 3, seat),
      rot(L + 3, L + 3, seat),
      rot(L + 1.5, L + 1.5, seat),
    ];
    return (
      <polygon
        key={`w${seat}`}
        points={pts.map(([x, y]) => `${x},${y}`).join(" ")}
        fill={col ? col.hex : P.creamDark}
        opacity={col ? 0.92 : 0.8}
      />
    );
  });

  const c = N / 2;
  const lotus = [];
  for (let i = 0; i < 8; i += 1) {
    lotus.push(
      <ellipse
        key={i}
        cx={c}
        cy={c - 0.42}
        rx="0.16"
        ry="0.34"
        fill={P.creamLight}
        stroke={P.brassDark}
        strokeWidth="0.03"
        transform={`rotate(${i * 45} ${c} ${c})`}
      />,
    );
  }

  return (
    <svg
      viewBox={`${-PAD} ${-PAD} ${size} ${size}`}
      className={className}
      style={style}
      aria-hidden
    >
      <defs>
        <linearGradient id={`${uid}-wood`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={P.woodLight} />
          <stop offset="0.5" stopColor={P.wood} />
          <stop offset="1" stopColor={P.woodDark} />
        </linearGradient>
        <linearGradient id={`${uid}-brass`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={P.brassLight} />
          <stop offset="0.5" stopColor={P.brass} />
          <stop offset="1" stopColor={P.brassDark} />
        </linearGradient>
        <radialGradient id={`${uid}-vignette`} cx="0.5" cy="0.5" r="0.72">
          <stop offset="0.6" stopColor="#5a3418" stopOpacity="0" />
          <stop offset="1" stopColor="#5a3418" stopOpacity="0.22" />
        </radialGradient>
        <filter id={`${uid}-grain`} x="0" y="0" width="1" height="1">
          <feTurbulence type="fractalNoise" baseFrequency="0.012 0.32" numOctaves="3" seed="4" />
          <feColorMatrix values="0 0 0 0 0.12  0 0 0 0 0.06  0 0 0 0 0.02  0 0 0 0.55 0" />
        </filter>
        <filter id={`${uid}-paper`} x="0" y="0" width="1" height="1">
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="2" />
          <feColorMatrix values="0 0 0 0 0.45  0 0 0 0 0.3  0 0 0 0 0.12  0 0 0 0.16 0" />
        </filter>
        <filter id={`${uid}-rough`} x="-0.02" y="-0.02" width="1.04" height="1.04">
          <feTurbulence type="fractalNoise" baseFrequency="0.6" numOctaves="1" seed="9" result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="0.05" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </defs>

      {/* Frame */}
      <rect x={-PAD} y={-PAD} width={size} height={size} rx="0.5" fill={`url(#${uid}-wood)`} />
      <rect x={-PAD} y={-PAD} width={size} height={size} rx="0.5" filter={`url(#${uid}-grain)`} />
      <rect x={-PAD + 0.08} y={-PAD + 0.08} width={size - 0.16} height={size - 0.16} rx="0.44" fill="none" stroke="#fff" strokeOpacity="0.09" strokeWidth="0.06" />
      <rect x={-PAD / 2} y={-PAD / 2} width={N + PAD} height={N + PAD} rx="0.12" fill="none" stroke={P.brass} strokeOpacity="0.55" strokeWidth="0.035" />
      {[[-PAD / 2, -PAD / 2], [N + PAD / 2, -PAD / 2], [-PAD / 2, N + PAD / 2], [N + PAD / 2, N + PAD / 2]].map(([x, y], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r="0.24" fill={`url(#${uid}-brass)`} stroke={P.brassDark} strokeWidth="0.03" />
          <circle cx={x} cy={y} r="0.09" fill={P.woodDark} opacity="0.6" />
        </g>
      ))}

      {/* Face */}
      <rect x="0" y="0" width={N} height={N} fill={P.cream} />
      <rect x="0" y="0" width={N} height={N} filter={`url(#${uid}-paper)`} />
      <rect x="-0.12" y="-0.12" width={N + 0.24} height={N + 0.24} fill="none" stroke="#000" strokeOpacity="0.32" strokeWidth="0.24" />

      {bases}

      {/* The cross */}
      <path d={CROSS_PATH} fill={P.creamLight} />
      <g filter={`url(#${uid}-rough)`}>
        {cells}
        <g fill="none" stroke={P.ink} strokeWidth="0.04" opacity="0.55">
          {[...RING, ...LANES.flat()].map((id) => {
            const cc = CELLS[id];
            return <rect key={`s${id}`} x={cc.x + 0.05} y={cc.y + 0.05} width="0.9" height="0.9" rx="0.07" />;
          })}
        </g>
        {marks}
      </g>
      <path d={CROSS_PATH} fill="none" stroke={P.ink} strokeWidth="0.12" strokeLinejoin="round" />
      <path d={CROSS_PATH} fill="none" stroke={P.brass} strokeWidth="0.035" strokeLinejoin="round" opacity="0.9" />

      {/* Centre */}
      <rect x={ARM} y={ARM} width="3" height="3" fill={P.creamLight} />
      {wedges}
      <rect x={ARM} y={ARM} width="3" height="3" fill="none" stroke={P.ink} strokeWidth="0.1" />
      <circle cx={c} cy={c} r="0.78" fill={`url(#${uid}-brass)`} stroke={P.brassDark} strokeWidth="0.04" />
      {lotus}
      <circle cx={c} cy={c} r="0.2" fill={P.woodDark} />
      <circle cx={c} cy={c} r="0.09" fill={P.brassLight} />

      <rect x="0" y="0" width={N} height={N} fill={`url(#${uid}-vignette)`} pointerEvents="none" />
    </svg>
  );
});
