/**
 * A small tween runner on requestAnimationFrame, and the moves built on
 * it: a piece hopping cell to cell, a captured piece flying home, the
 * settle and the celebration. Everything writes transforms straight to
 * the element — React owns resting positions, this owns the journey —
 * so a move never waits on a render, and a menu re-render mid-hop
 * can't yank a piece back.
 */

export const easeOut = (t) => 1 - (1 - t) ** 3;
export const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

export function createAnimator() {
  const tweens = new Set();
  let raf = 0;

  const tick = (now) => {
    raf = 0;
    for (const tw of tweens) {
      const t = (now - tw.start) / tw.duration;
      if (t < 0) continue;
      const k = Math.min(t, 1);
      tw.update(tw.ease(k), k);
      if (k >= 1) {
        tweens.delete(tw);
        tw.done?.();
      }
    }
    if (tweens.size > 0) raf = requestAnimationFrame(tick);
  };

  /** Run a tween; returns a cancel function. */
  const run = ({ duration, update, done, delay = 0, ease = (t) => t }) => {
    const tw = { start: performance.now() + delay, duration: Math.max(duration, 1), update, done, ease };
    tweens.add(tw);
    if (!raf) raf = requestAnimationFrame(tick);
    return () => tweens.delete(tw);
  };

  return {
    run,
    active: () => tweens.size,
    dispose: () => {
      tweens.clear();
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    },
  };
}

const px = (n) => `${n.toFixed(2)}px`;

/** Compose a piece transform: centred at (x, y) px inside a `size` box. */
export function pieceTransform(x, y, scale, size, lift = 0, extra = "") {
  return `translate(${px(x - size / 2)}, ${px(y - size / 2 - lift)}) scale(${scale.toFixed(3)}) ${extra}`.trim();
}

/**
 * Hop a piece through `points` ([{x, y, scale}] in px, the first being
 * where it stands now). One tween per cell so every landing can click.
 */
export function hopAlong(anim, el, points, { size, stepMs, hop, onStep, onDone }) {
  if (!el || points.length < 2) {
    onDone?.();
    return;
  }
  el.style.transition = "none";
  el.style.zIndex = "60";
  let i = 0;
  const step = () => {
    const a = points[i];
    const b = points[i + 1];
    i += 1;
    const last = i === points.length - 1;
    anim.run({
      duration: stepMs,
      ease: easeInOut,
      update: (e, raw) => {
        const x = a.x + (b.x - a.x) * e;
        const y = a.y + (b.y - a.y) * e;
        const s = a.scale + (b.scale - a.scale) * e;
        const arc = Math.sin(Math.PI * raw);
        el.style.transform = pieceTransform(x, y, s * (1 + 0.14 * arc), size, hop * arc);
      },
      done: () => {
        onStep?.(i, last);
        if (last) {
          settle(anim, el, b, size, () => {
            el.style.transition = "";
            el.style.zIndex = "";
            onDone?.();
          });
        } else {
          step();
        }
      },
    });
  };
  step();
}

/** A landing squash: wide, then back to true. */
export function settle(anim, el, p, size, onDone) {
  anim.run({
    duration: 150,
    ease: easeOut,
    update: (e) => {
      const sx = 1 + 0.16 * (1 - e);
      const sy = 1 - 0.14 * (1 - e);
      el.style.transform = `${pieceTransform(p.x, p.y, p.scale, size)} scale(${sx.toFixed(3)}, ${sy.toFixed(3)})`;
    },
    done: () => {
      el.style.transform = pieceTransform(p.x, p.y, p.scale, size);
      onDone?.();
    },
  });
}

/** A captured piece: a startled hop, then an arc home with a spin. */
export function flyHome(anim, el, from, to, { size, ms, delay = 0, onDone }) {
  if (!el) {
    onDone?.();
    return;
  }
  el.style.transition = "none";
  el.style.zIndex = "70";
  anim.run({
    duration: ms,
    delay,
    ease: easeInOut,
    update: (e, raw) => {
      const x = from.x + (to.x - from.x) * e;
      const y = from.y + (to.y - from.y) * e;
      const s = from.scale + (to.scale - from.scale) * e;
      const arc = Math.sin(Math.PI * raw);
      el.style.transform = pieceTransform(
        x,
        y,
        s * (1 + 0.25 * arc),
        size,
        size * 1.6 * arc,
        `rotate(${(raw * 540).toFixed(1)}deg)`,
      );
    },
    done: () => {
      el.style.transform = pieceTransform(to.x, to.y, to.scale, size);
      el.style.transition = "";
      el.style.zIndex = "";
      onDone?.();
    },
  });
}

/** A finished piece: two proud bounces in place. */
export function celebrate(anim, el, p, size, onDone) {
  if (!el) {
    onDone?.();
    return;
  }
  el.style.transition = "none";
  el.style.zIndex = "60";
  anim.run({
    duration: 620,
    update: (e) => {
      const bounce = Math.abs(Math.sin(e * Math.PI * 2)) * (1 - e * 0.5);
      el.style.transform = pieceTransform(p.x, p.y, p.scale * (1 + 0.3 * bounce), size, size * 0.5 * bounce);
    },
    done: () => {
      el.style.transform = pieceTransform(p.x, p.y, p.scale, size);
      el.style.transition = "";
      el.style.zIndex = "";
      onDone?.();
    },
  });
}
