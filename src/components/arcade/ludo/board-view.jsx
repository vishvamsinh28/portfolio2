"use client";

import { cn } from "@/lib/utils";
import { useEffect, useMemo, useRef, useState } from "react";

import { N } from "./board";
import { BoardArt, PAD } from "./board-art";
import { PieceLayer } from "./pieces";

/**
 * The board on the table: the art, sized to whatever square fits the
 * space it's given, with the piece layer pinned over its face. Reports
 * the cell size to the runtime so animations land where React will
 * later draw the pieces.
 */
const BOARD_SHADOW = { filter: "drop-shadow(0 22px 28px rgba(0,0,0,.6))" };

export function BoardView({ game, className }) {
  const wrapRef = useRef(null);
  const [size, setSize] = useState(0);
  const { state, ui } = game.view;

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return undefined;
    // Client sizes, not a bounding rect: the table scales in while this
    // first measures, and a transformed rect would size the board small.
    const measure = () => {
      const s = Math.floor(Math.min(el.clientWidth, el.clientHeight));
      if (s > 40) {
        setSize(s);
        game.layoutRef.current = { size: s, cell: s / (N + 2 * PAD) };
      }
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const seatKey = state.players.map((p) => `${p.seat}:${p.color}`).join("|");
  const seatColors = useMemo(() => {
    const out = [null, null, null, null];
    for (const p of state.players) out[p.seat] = p.color;
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seatKey]);

  const cell = size / (N + 2 * PAD);
  const me = state.players[state.current];
  const highlight = ui.phase === "select" && me.kind === "human" && !ui.paused && !ui.frozen && game.isLocal(state.current);

  return (
    <div ref={wrapRef} className={cn("relative flex items-center justify-center", className)}>
      {size > 0 && (
        <div className="ludo-tilt relative" style={{ width: size, height: size }}>
          <BoardArt seatColors={seatColors} className="absolute inset-0 block size-full" style={BOARD_SHADOW} />
          <div className="absolute" style={{ left: PAD * cell, top: PAD * cell, width: N * cell, height: N * cell }}>
            <PieceLayer
              state={state}
              cell={cell}
              moves={state.moves}
              highlight={highlight}
              onSelect={game.actions.selectPiece}
              register={game.registerPiece}
              gameId={ui.gameId}
              animating={ui.phase === "moving"}
            />
          </div>
        </div>
      )}
    </div>
  );
}
