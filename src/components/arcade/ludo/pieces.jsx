"use client";

import { useMemo } from "react";

import { pieceTransform } from "./animator";
import { CELLS, cellAt } from "./board";
import { layoutPieces } from "./layout";
import { PALETTE, colorOf } from "./theme";

/**
 * The tokens. A piece is a small lacquered wooden goti: a dark turned
 * base, a coloured dome with a brass ring and knob. Each one is a DOM
 * element the animator can drive directly; React only ever places them
 * at their resting spots (computed by layout.js), and a CSS transition
 * eases the small shuffles when a stack gains or loses a member.
 */

export function TokenDefs() {
  return (
    <svg width="0" height="0" className="absolute" aria-hidden>
      <defs>
        <linearGradient id="ludo-tok-base" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7a4a28" />
          <stop offset="1" stopColor="#2c170b" />
        </linearGradient>
        <linearGradient id="ludo-tok-brass" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={PALETTE.brassLight} />
          <stop offset="1" stopColor={PALETTE.brassDark} />
        </linearGradient>
        {["red", "green", "yellow", "blue"].map((key) => {
          const c = colorOf(key);
          return (
            <radialGradient key={key} id={`ludo-tok-${key}`} cx="0.36" cy="0.3" r="0.75">
              <stop offset="0" stopColor={c.light} />
              <stop offset="0.55" stopColor={c.hex} />
              <stop offset="1" stopColor={c.dark} />
            </radialGradient>
          );
        })}
      </defs>
    </svg>
  );
}

export function Token({ color, className, style, finished = false }) {
  return (
    <svg viewBox="0 0 48 48" className={className} style={style} aria-hidden>
      <ellipse cx="24" cy="40.5" rx="13.5" ry="4.5" fill="#000" opacity="0.32" />
      <circle cx="24" cy="26.5" r="16.5" fill="#2a160a" />
      <circle cx="24" cy="24.5" r="16.5" fill="url(#ludo-tok-base)" />
      <circle cx="24" cy="23.5" r="13.6" fill={`url(#ludo-tok-${color})`} />
      <path
        d="M13.5 19.5a12 12 0 0 1 9-8.4"
        fill="none"
        stroke="#fff"
        strokeOpacity="0.42"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <circle cx="24" cy="23.5" r="6.6" fill="none" stroke="url(#ludo-tok-brass)" strokeWidth="1.4" opacity="0.9" />
      <circle cx="24" cy="23.5" r="2.7" fill={PALETTE.brassLight} stroke={PALETTE.brassDark} strokeWidth="0.7" />
      {finished && (
        <path
          d="M24 9.5l1.6 3.3 3.6.5-2.6 2.5.6 3.6L24 17.7l-3.2 1.7.6-3.6-2.6-2.5 3.6-.5z"
          fill={PALETTE.brassLight}
          stroke={PALETTE.brassDark}
          strokeWidth="0.6"
        />
      )}
    </svg>
  );
}

/**
 * All the pieces on the board plus the target markers for the legal
 * moves. `cell` is the cell size in px; the layer's origin is the board
 * face's top-left corner.
 */
export function PieceLayer({ state, cell, moves, highlight, onSelect, register, gameId, animating }) {
  const spots = useMemo(() => layoutPieces(state), [state]);
  const movable = useMemo(() => {
    const m = new Map();
    if (highlight) for (const mv of moves) m.set(mv.piece, mv);
    return m;
  }, [moves, highlight]);

  const tokenSize = cell * 0.86;
  const ring = Math.max(2, cell * 0.08);

  return (
    <div className="absolute inset-0" style={{ pointerEvents: "none" }}>
      {highlight &&
        moves.map((mv) => {
          const c = CELLS[mv.cell];
          const col = colorOf(state.players[mv.player].color);
          const capture = mv.captures.length > 0;
          return (
            <div
              key={`mk-${mv.piece}`}
              className="ludo-marker absolute rounded-full"
              style={{
                width: cell * 0.8,
                height: cell * 0.8,
                left: (c.x + 0.5) * cell - cell * 0.4,
                top: (c.y + 0.5) * cell - cell * 0.4,
                border: `${Math.max(2, cell * 0.09)}px ${capture ? "dashed" : "solid"} ${capture ? "#c8321f" : col.light}`,
                boxShadow: `0 0 ${cell * 0.35}px ${capture ? "rgba(200,50,31,.6)" : col.glow}`,
              }}
            />
          );
        })}
      {state.pieces.map((piece) => {
        const p = spots.get(piece.id);
        const player = state.players[piece.player];
        if (player.out) return null;
        const col = colorOf(player.color);
        const selectable = movable.has(piece.id) && !animating;
        const onCell = piece.step >= 0 ? CELLS[cellAt(player.seat, piece.step)] : null;
        const safeRing = !!onCell && onCell.kind === "ring" && onCell.safe;
        const isHome = !!onCell && onCell.kind === "home";
        return (
          <div
            key={piece.id}
            ref={(el) => register(piece.id, el)}
            data-piece={piece.id}
            role={selectable ? "button" : undefined}
            aria-label={selectable ? `Move ${player.name}'s piece` : undefined}
            className="ludo-piece"
            style={{
              width: cell,
              height: cell,
              transform: pieceTransform(p.x * cell, p.y * cell, p.scale, cell),
              zIndex: selectable ? 40 : p.z,
              pointerEvents: selectable ? "auto" : "none",
              cursor: selectable ? "pointer" : "default",
            }}
            onPointerDown={(event) => {
              if (!selectable) return;
              event.stopPropagation();
              event.preventDefault();
              onSelect(piece.id);
            }}
          >
            <div
              key={gameId}
              className="ludo-pop relative flex size-full items-center justify-center"
              style={{ animationDelay: `${(piece.player * 4 + piece.index) * 45}ms` }}
            >
              {selectable && (
                <span
                  className="ludo-glow absolute rounded-full"
                  style={{
                    width: tokenSize * 0.98,
                    height: tokenSize * 0.98,
                    boxShadow: `0 0 0 ${ring}px ${col.light}, 0 0 ${cell * 0.5}px ${cell * 0.14}px ${col.glow}`,
                  }}
                />
              )}
              {safeRing && !selectable && (
                <span
                  className="absolute rounded-full"
                  style={{
                    width: tokenSize * 0.96,
                    height: tokenSize * 0.96,
                    boxShadow: `0 0 0 ${Math.max(1.5, cell * 0.06)}px ${PALETTE.brass}`,
                    opacity: 0.85,
                  }}
                />
              )}
              <Token color={player.color} finished={isHome} className="relative" style={{ width: tokenSize, height: tokenSize }} />
              {selectable && <span className="absolute -inset-2" />}
            </div>
          </div>
        );
      })}
    </div>
  );
}
