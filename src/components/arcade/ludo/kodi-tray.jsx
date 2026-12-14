"use client";

import { useEffect, useRef } from "react";

import { easeOut } from "./animator";
import { PALETTE } from "./theme";

/**
 * The kodi tray: four cowrie shells in a brass thali. A throw rattles
 * them, tosses them up in a stagger, tumbles each end over end and lands
 * them one at a time, mouth up or mouth down as the engine decided. The
 * shell faces are two-sided cards flipped in 3D; the animator drives
 * every transform directly, and the tray only re-renders the resting
 * faces once the last shell has settled.
 */

const SPECKLES = [
  [12, 9], [30, 8], [24, 21], [15, 19], [33, 17], [20, 6], [27, 14], [9, 15], [36, 12],
];

const teeth = () => {
  const out = [];
  for (let x = 9; x <= 35; x += 2.6) {
    const h = 3.4 * Math.sqrt(Math.max(0, 1 - ((x - 22) / 16.5) ** 2));
    out.push(`M${x.toFixed(1)} ${(15 - h).toFixed(1)}v-1.5`);
    out.push(`M${(x + 1.3).toFixed(1)} ${(15 + h).toFixed(1)}v1.5`);
  }
  return out.join("");
};
const TEETH = teeth();

export function ShellFace({ open, className, style }) {
  return (
    <svg viewBox="0 0 44 30" className={className} style={style} aria-hidden>
      <defs>
        <radialGradient id="ludo-shell-back" cx="0.4" cy="0.32" r="0.75">
          <stop offset="0" stopColor="#fff9ea" />
          <stop offset="0.55" stopColor="#ecdbb6" />
          <stop offset="1" stopColor="#c6a978" />
        </radialGradient>
        <radialGradient id="ludo-shell-front" cx="0.5" cy="0.5" r="0.7">
          <stop offset="0" stopColor="#f6ecd6" />
          <stop offset="1" stopColor="#d9c39a" />
        </radialGradient>
      </defs>
      {open ? (
        <>
          <ellipse cx="22" cy="15" rx="19.5" ry="12.5" fill="url(#ludo-shell-front)" stroke="#a88b5a" strokeWidth="0.8" />
          <path d="M5.5 15C12 10.4 32 10.4 38.5 15C32 19.6 12 19.6 5.5 15Z" fill="#4a2f1c" />
          <path d="M8 15C14 12.6 30 12.6 36 15" fill="none" stroke="#2a170b" strokeWidth="0.9" opacity="0.7" />
          <path d={TEETH} stroke="#8c6b45" strokeWidth="0.75" strokeLinecap="round" />
        </>
      ) : (
        <>
          <ellipse cx="22" cy="15" rx="19.5" ry="12.5" fill="url(#ludo-shell-back)" stroke="#a88b5a" strokeWidth="0.8" />
          <g fill="#b89b6a" opacity="0.55">
            {SPECKLES.map(([x, y], i) => (
              <circle key={i} cx={x} cy={y} r={0.55 + (i % 3) * 0.2} />
            ))}
          </g>
          <ellipse cx="15" cy="9" rx="6" ry="3" fill="#fff" opacity="0.55" transform="rotate(-25 15 9)" />
        </>
      )}
    </svg>
  );
}

const REST = [true, false, true, false];

export function KodiTray({ shells, throwId, result, animator, speed = 1, onLand, onSettled, className, shellWidth = 34 }) {
  const shellRefs = useRef([]);
  const bodyRefs = useRef([]);
  const shadowRefs = useRef([]);
  const facesRef = useRef(shells || REST);
  const cbRef = useRef({ onLand, onSettled });
  cbRef.current = { onLand, onSettled };
  const faces = shells || REST;
  const w = shellWidth;
  const h = Math.round(w * 0.68);

  useEffect(() => {
    if (!throwId || !result || !animator) return undefined;
    const from = facesRef.current;
    facesRef.current = result.shells;
    const bodies = bodyRefs.current;
    const wraps = shellRefs.current;
    const shadows = shadowRefs.current;
    const cancels = [];
    const k = speed; // 1 = normal; smaller is quicker

    // Rattle in the palm.
    cancels.push(
      animator.run({
        duration: 230 * k,
        update: (e, raw) => {
          wraps.forEach((el, i) => {
            if (!el) return;
            const j = Math.sin(raw * 42 + i * 1.7) * 3;
            el.style.transform = `translate(${j.toFixed(1)}px, ${(Math.cos(raw * 37 + i) * 2).toFixed(1)}px) rotate(${(j * 4).toFixed(1)}deg)`;
          });
        },
        done: () => {
          let landed = 0;
          result.shells.forEach((open, i) => {
            const el = wraps[i];
            const body = bodies[i];
            const shadow = shadows[i];
            const startAngle = from[i] ? 0 : 180;
            const endAngle = open ? 0 : 180;
            const spins = 2 + (i % 2);
            const total = spins * 360 + ((endAngle - startAngle + 360) % 360);
            const height = (w * 3.2 + i * w * 0.4);
            const drift = (i - 1.5) * w * 0.28;
            const zSpin = (i % 2 ? 1 : -1) * (30 + i * 18);
            cancels.push(
              animator.run({
                duration: (660 + i * 90) * k,
                delay: i * 55 * k,
                update: (e, raw) => {
                  const arc = 4 * raw * (1 - raw);
                  if (el) el.style.transform = `translate(${(drift * raw).toFixed(1)}px, ${(-height * arc).toFixed(1)}px) rotate(${(zSpin * raw).toFixed(1)}deg) scale(${(1 + 0.32 * arc).toFixed(3)})`;
                  if (body) body.style.transform = `rotateX(${(startAngle + total * easeOut(raw)).toFixed(1)}deg) rotateY(${(16 * Math.sin(raw * Math.PI * 2)).toFixed(1)}deg)`;
                  if (shadow) {
                    shadow.style.opacity = (0.45 - 0.38 * arc).toFixed(2);
                    shadow.style.transform = `scale(${(1 - 0.45 * arc).toFixed(2)})`;
                  }
                },
                done: () => {
                  if (body) body.style.transform = `rotateX(${endAngle}deg)`;
                  if (shadow) {
                    shadow.style.opacity = "0.45";
                    shadow.style.transform = "";
                  }
                  cbRef.current.onLand?.(i);
                  cancels.push(
                    animator.run({
                      duration: 140 * k,
                      ease: easeOut,
                      update: (e) => {
                        if (el) el.style.transform = `scale(${(1 + 0.18 * (1 - e)).toFixed(3)}, ${(1 - 0.16 * (1 - e)).toFixed(3)})`;
                      },
                      done: () => {
                        if (el) el.style.transform = "";
                        landed += 1;
                        if (landed === result.shells.length) cbRef.current.onSettled?.();
                      },
                    }),
                  );
                },
              }),
            );
          });
        },
      }),
    );
    return () => {
      for (const cancel of cancels) cancel();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [throwId]);

  return (
    <div
      className={className}
      style={{
        perspective: `${w * 14}px`,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: Math.round(w * 0.32),
        padding: `${Math.round(h * 0.45)}px ${Math.round(w * 0.45)}px`,
        borderRadius: 999,
        background: `radial-gradient(ellipse at 50% 30%, #4a2a17 0%, #2d1a0e 70%, #1e1108 100%)`,
        boxShadow: `inset 0 3px 8px rgba(0,0,0,.65), inset 0 -1px 0 rgba(255,255,255,.06), 0 0 0 2px ${PALETTE.brassDark}, 0 0 0 4px ${PALETTE.brass}, 0 8px 18px -8px rgba(0,0,0,.8)`,
      }}
    >
      {faces.map((open, i) => (
        <div
          key={i}
          ref={(el) => {
            shellRefs.current[i] = el;
          }}
          className="relative"
          style={{ width: w, height: h, transformOrigin: "50% 60%" }}
        >
          <span
            ref={(el) => {
              shadowRefs.current[i] = el;
            }}
            className="absolute rounded-full bg-black"
            style={{ left: w * 0.08, right: w * 0.08, top: h * 0.62, height: h * 0.42, opacity: 0.45, filter: "blur(2px)" }}
          />
          <div
            ref={(el) => {
              bodyRefs.current[i] = el;
            }}
            className="absolute inset-0"
            style={{ transformStyle: "preserve-3d", transform: `rotateX(${open ? 0 : 180}deg)` }}
          >
            <ShellFace open className="ludo-face size-full" />
            <ShellFace open={false} className="ludo-face size-full" style={{ transform: "rotateX(180deg)" }} />
          </div>
        </div>
      ))}
    </div>
  );
}
