/**
 * One input frame per player per tick. Controllers (keyboard, touch,
 * gamepad, a bot, a network peer) all produce this shape; the player
 * controller derives edges itself from the previous frame, so a held
 * button behaves identically whoever holds it.
 */

export const EMPTY_INPUT = Object.freeze({
  mx: 0, // -1 | 0 | 1
  my: 0, // -1 up | 0 | 1 down
  jump: false,
  fire: false,
  dash: false,
  gren: false,
  melee: false,
  reload: false,
  swap: false,
  act: false,
  lock: false, // stand still and aim
});

export const FIELDS = Object.keys(EMPTY_INPUT);

export const makeInput = (over = {}) => ({ ...EMPTY_INPUT, ...over });

/** Pack to a compact array for the wire; unpack back. */
export const packInput = (i) => [
  i.mx,
  i.my,
  (i.jump ? 1 : 0) |
    (i.fire ? 2 : 0) |
    (i.dash ? 4 : 0) |
    (i.gren ? 8 : 0) |
    (i.melee ? 16 : 0) |
    (i.reload ? 32 : 0) |
    (i.swap ? 64 : 0) |
    (i.act ? 128 : 0) |
    (i.lock ? 256 : 0),
];

export const unpackInput = (a) => ({
  mx: a[0] | 0,
  my: a[1] | 0,
  jump: !!(a[2] & 1),
  fire: !!(a[2] & 2),
  dash: !!(a[2] & 4),
  gren: !!(a[2] & 8),
  melee: !!(a[2] & 16),
  reload: !!(a[2] & 32),
  swap: !!(a[2] & 64),
  act: !!(a[2] & 128),
  lock: !!(a[2] & 256),
});

export const sameInput = (a, b) => {
  for (const k of FIELDS) if (a[k] !== b[k]) return false;
  return true;
};
