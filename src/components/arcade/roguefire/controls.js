/**
 * Input: keyboard, gamepad and the touch pad merged into one input
 * frame per tick. Keyboard is a set of held codes; gamepads are polled;
 * touch writes into a shared object from the React thumb controls.
 */

import { makeInput } from "./engine/input.js";

export const KEYMAP = {
  left: ["ArrowLeft", "KeyA"],
  right: ["ArrowRight", "KeyD"],
  up: ["ArrowUp", "KeyW"],
  down: ["ArrowDown", "KeyS"],
  jump: ["Space", "KeyK", "KeyZ"],
  fire: ["KeyJ", "KeyX"],
  dash: ["ShiftLeft", "KeyL", "KeyC"],
  gren: ["KeyG", "KeyV"],
  melee: ["KeyF", "KeyH"],
  reload: ["KeyR"],
  swap: ["KeyQ", "Tab"],
  act: ["KeyE"],
  lock: ["KeyU", "ShiftRight"],
};

/**
 * Only the core set is taught — everything else is automatic: melee
 * comes out on point-blank fire, empty mags reload, a dry gun swaps
 * itself, revives and switches work by standing close, elevators go
 * when stood on. The old keys (F, R, E, U…) stay bound for those who
 * know them.
 */
export const KEY_LABELS = {
  move: "Arrows / WASD", aim: "Hold Up / Down", jump: "Space / K", fire: "J / X", dash: "Shift / L", grenade: "G / V", swap: "Q / Tab", pause: "Esc / P",
};

export const PAD_LABELS = {
  move: "Left stick / D-pad", jump: "A", fire: "X / RT", dash: "B", grenade: "RB", swap: "Y", pause: "Start",
};

export const AUTO_HELP = "Everything else is automatic — knife up close, reloads, dry-gun swaps, revives, switches and elevators.";

export function createControls({ isActive, onAnyPress }) {
  const held = new Set();
  const touch = { mx: 0, my: 0, jump: false, fire: false, dash: false, gren: false, melee: false, reload: false, swap: false, act: false, lock: false, active: false };
  let padPausePrev = false;
  let padPause = false;
  let lastPadT = 0;
  let padUsed = false;

  const any = (codes) => {
    for (const c of codes) if (held.has(c)) return true;
    return false;
  };
  const onKeyDown = (event) => {
    onAnyPress?.();
    if (event.repeat) return;
    held.add(event.code);
    if (!isActive()) return;
    if (event.code === "Tab" || event.code === "Space" || event.code.startsWith("Arrow")) event.preventDefault();
  };
  const onKeyUp = (event) => {
    held.delete(event.code);
  };
  const onBlur = () => held.clear();

  const readPad = (inp) => {
    const pads = typeof navigator !== "undefined" && navigator.getGamepads ? navigator.getGamepads() : [];
    for (const gp of pads) {
      if (!gp || !gp.connected) continue;
      const ax = gp.axes[0] ?? 0;
      const ay = gp.axes[1] ?? 0;
      const b = (i) => !!gp.buttons[i]?.pressed;
      let used = false;
      if (Math.abs(ax) > 0.4) {
        inp.mx = ax < 0 ? -1 : 1;
        used = true;
      }
      if (Math.abs(ay) > 0.5) {
        inp.my = ay < 0 ? -1 : 1;
        used = true;
      }
      if (b(14)) inp.mx = -1;
      if (b(15)) inp.mx = 1;
      if (b(12)) inp.my = -1;
      if (b(13)) inp.my = 1;
      if (b(0)) inp.jump = true;
      if (b(2) || b(7)) inp.fire = true;
      if (b(1)) inp.dash = true;
      if (b(3)) inp.swap = true;
      if (b(4)) inp.melee = true;
      if (b(5)) inp.gren = true;
      if (b(6)) inp.lock = true;
      if (b(8)) inp.reload = true;
      if (b(10) || b(11)) inp.act = true;
      const pause = b(9);
      if (pause && !padPausePrev) padPause = true;
      padPausePrev = pause;
      for (let i = 0; i < 16; i += 1) if (b(i)) used = true;
      if (used) {
        padUsed = true;
        lastPadT = performance.now();
      }
      break;
    }
  };

  return {
    touch,
    read() {
      const inp = makeInput();
      if (any(KEYMAP.left)) inp.mx -= 1;
      if (any(KEYMAP.right)) inp.mx += 1;
      if (any(KEYMAP.up)) inp.my -= 1;
      if (any(KEYMAP.down)) inp.my += 1;
      inp.jump = any(KEYMAP.jump);
      inp.fire = any(KEYMAP.fire);
      inp.dash = any(KEYMAP.dash);
      inp.gren = any(KEYMAP.gren);
      inp.melee = any(KEYMAP.melee);
      inp.reload = any(KEYMAP.reload);
      inp.swap = any(KEYMAP.swap);
      inp.act = any(KEYMAP.act);
      inp.lock = any(KEYMAP.lock);
      readPad(inp);
      if (touch.active) {
        if (touch.mx) inp.mx = touch.mx;
        if (touch.my) inp.my = touch.my;
        inp.jump = inp.jump || touch.jump;
        inp.fire = inp.fire || touch.fire;
        inp.dash = inp.dash || touch.dash;
        inp.gren = inp.gren || touch.gren;
        inp.melee = inp.melee || touch.melee;
        inp.reload = inp.reload || touch.reload;
        inp.swap = inp.swap || touch.swap;
        inp.act = inp.act || touch.act;
        inp.lock = inp.lock || touch.lock;
      }
      inp.mx = Math.max(-1, Math.min(1, inp.mx));
      inp.my = Math.max(-1, Math.min(1, inp.my));
      return inp;
    },
    /** Edge of the gamepad's start button since the last call. */
    pausePressed() {
      const v = padPause;
      padPause = false;
      return v;
    },
    padActive: () => padUsed && performance.now() - lastPadT < 4000,
    attach() {
      window.addEventListener("keydown", onKeyDown, true);
      window.addEventListener("keyup", onKeyUp, true);
      window.addEventListener("blur", onBlur);
    },
    detach() {
      window.removeEventListener("keydown", onKeyDown, true);
      window.removeEventListener("keyup", onKeyUp, true);
      window.removeEventListener("blur", onBlur);
    },
  };
}
