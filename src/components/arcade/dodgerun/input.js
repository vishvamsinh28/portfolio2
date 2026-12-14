/**
 * Steering input: the whole screen is the controller. Hold either half
 * to steer that way; arrows or A/D on desktop. Later presses win, so
 * left→right flicks are instant on both input kinds. Pause/Escape keys
 * are the component's business — this module only steers.
 */

export function createSteering({ isActive, onAnyPress }) {
  const held = []; // stack of "L" / "R" — last one wins
  const press = (dir) => {
    const i = held.indexOf(dir);
    if (i >= 0) held.splice(i, 1);
    held.push(dir);
  };
  const release = (dir) => {
    const i = held.indexOf(dir);
    if (i >= 0) held.splice(i, 1);
  };

  const pointers = new Map();
  const onPointerDown = (event) => {
    onAnyPress?.();
    if (!isActive()) return;
    const dir = event.clientX < window.innerWidth / 2 ? "L" : "R";
    pointers.set(event.pointerId, dir);
    press(dir);
  };
  const onPointerEnd = (event) => {
    const dir = pointers.get(event.pointerId);
    if (dir) {
      pointers.delete(event.pointerId);
      release(dir);
    }
  };
  const isLeftKey = (k) => k === "ArrowLeft" || k === "a" || k === "A";
  const isRightKey = (k) => k === "ArrowRight" || k === "d" || k === "D";
  const onKeyDown = (event) => {
    if (event.repeat) return;
    if (isLeftKey(event.key)) {
      event.preventDefault();
      press("L");
    } else if (isRightKey(event.key)) {
      event.preventDefault();
      press("R");
    }
  };
  const onKeyUp = (event) => {
    if (isLeftKey(event.key)) release("L");
    if (isRightKey(event.key)) release("R");
  };

  return {
    axis: () =>
      held.length === 0 ? 0 : held[held.length - 1] === "L" ? -1 : 1,
    attach: (canvas) => {
      canvas.addEventListener("pointerdown", onPointerDown);
      window.addEventListener("pointerup", onPointerEnd);
      window.addEventListener("pointercancel", onPointerEnd);
      window.addEventListener("keydown", onKeyDown, true);
      window.addEventListener("keyup", onKeyUp, true);
    },
    detach: (canvas) => {
      canvas.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointerup", onPointerEnd);
      window.removeEventListener("pointercancel", onPointerEnd);
      window.removeEventListener("keydown", onKeyDown, true);
      window.removeEventListener("keyup", onKeyUp, true);
    },
  };
}
