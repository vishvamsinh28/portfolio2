/**
 * The board's geometry, generated once and frozen. Everything the rules
 * and the renderer know about "where" comes from here: a grid of N×N
 * cells, the clockwise outer ring, one route per seat, the finishing
 * lanes, the safe cells and the base slots. Cell ids are stable strings
 * (`r12`, `l0-3`, `h2`), so the engine reasons about ids and only the
 * renderer converts them to coordinates.
 *
 * The cross is a classic Chopat/Pachisi race: four arms three cells
 * wide around a centre square, a corner base per seat. ARM sets the arm
 * length — 5 keeps the board readable on a phone and the race brisk;
 * the classic Ludo cloth is 6, a Chopat cloth 8. Every other constant
 * derives from it, so changing ARM re-lays the whole board.
 *
 * Pure module: the headless sim and the AI import this exact file.
 */

export const ARM = 5;
export const N = ARM * 2 + 3; // grid size
export const RING_LEN = 8 * ARM + 4; // cells on the outer ring
export const SEG = 2 * ARM + 1; // ring cells between consecutive starts
export const ROUTE_RING = RING_LEN - 1; // ring cells a piece walks (skips the one before its start)
export const LANE_LEN = ARM - 1; // finishing-lane cells
export const ROUTE_LEN = ROUTE_RING + LANE_LEN + 1; // + the home cell
export const HOME_STEP = ROUTE_LEN - 1;
export const SEAT_COUNT = 4;

/** Rotate a grid coordinate a quarter turn clockwise about the centre. */
const rotate = ([x, y], times) => {
  let p = [x, y];
  for (let i = 0; i < times; i += 1) p = [N - 1 - p[1], p[0]];
  return p;
};

/** The outer ring, clockwise, starting on the left arm's top row. */
function buildRing() {
  const L = ARM;
  const last = N - 1;
  const cells = [];
  for (let x = 0; x < L; x += 1) cells.push([x, L]); // left arm, top row → east
  for (let y = L - 1; y >= 0; y -= 1) cells.push([L, y]); // top arm, west column → north
  cells.push([L + 1, 0]); // top connector
  for (let y = 0; y < L; y += 1) cells.push([L + 2, y]); // top arm, east column → south
  for (let x = L + 3; x <= last; x += 1) cells.push([x, L]); // right arm, north row → east
  cells.push([last, L + 1]); // right connector
  for (let x = last; x >= L + 3; x -= 1) cells.push([x, L + 2]); // right arm, south row → west
  for (let y = L + 3; y <= last; y += 1) cells.push([L + 2, y]); // bottom arm, east column → south
  cells.push([L + 1, last]); // bottom connector
  for (let y = last; y >= L + 3; y -= 1) cells.push([L, y]); // bottom arm, west column → north
  for (let x = L - 1; x >= 0; x -= 1) cells.push([x, L + 2]); // left arm, south row → west
  cells.push([0, L + 1]); // left connector
  return cells;
}

const RING_XY = buildRing();

/** Seat 0 (bottom-left base) enters on the bottom arm's west column,
 *  one cell up from the edge; the other seats are quarter turns of it. */
const START_INDEX = [0, 1, 2, 3].map((seat) => (6 * ARM + 4 + seat * SEG) % RING_LEN);

/** Offsets along the ring (from each start) that are safe: the start
 *  cell itself and the "castle" partway round, mirrored per seat. */
export const SAFE_OFFSETS = [0, ARM + 2];

const CELLS = {};
const RING = RING_XY.map(([x, y], i) => {
  const id = `r${i}`;
  CELLS[id] = { id, x, y, kind: "ring", ring: i, safe: false, seat: null, start: false, castle: false, turn: false };
  return id;
});

const LANES = [];
const HOMES = [];
const BASES = [];
const BASE_RECT = [];
for (let seat = 0; seat < SEAT_COUNT; seat += 1) {
  const s = START_INDEX[seat];
  const startCell = CELLS[RING[s]];
  startCell.safe = true;
  startCell.start = true;
  startCell.seat = seat;
  const castle = CELLS[RING[(s + SAFE_OFFSETS[1]) % RING_LEN]];
  castle.safe = true;
  castle.castle = true;
  castle.seat = seat;
  // The last ring cell before the lane — where the route turns inward.
  CELLS[RING[(s + ROUTE_RING - 1) % RING_LEN]].turn = true;

  // Lane: seat 0 climbs the bottom arm's middle column toward the centre.
  const lane = [];
  for (let j = 0; j < LANE_LEN; j += 1) {
    const [x, y] = rotate([ARM + 1, N - 2 - j], seat);
    const id = `l${seat}-${j}`;
    CELLS[id] = { id, x, y, kind: "lane", lane: j, safe: true, seat, start: false, castle: false, turn: false };
    lane.push(id);
  }
  LANES.push(lane);
  // Home: the seat's wedge of the centre square, one cell in from its lane.
  const hid = `h${seat}`;
  const [hx, hy] = rotate([ARM + 1, ARM + 2], seat);
  CELLS[hid] = { id: hid, x: hx, y: hy, kind: "home", safe: true, seat, start: false, castle: false, turn: false };
  HOMES.push(hid);

  // Base: the ARM×ARM corner panel, four token slots inside it.
  const c = (ARM - 1) / 2;
  const centre = rotate([c, ARM + 3 + c], seat);
  const off = 0.85;
  const slots = [
    [-off, -off],
    [off, -off],
    [-off, off],
    [off, off],
  ].map(([dx, dy]) => ({ x: centre[0] + dx, y: centre[1] + dy }));
  BASES.push({ centre: { x: centre[0], y: centre[1] }, slots });
  const [bx, by] = rotate([0, ARM + 3], seat);
  const [bx2, by2] = rotate([ARM - 1, N - 1], seat);
  BASE_RECT.push({
    x: Math.min(bx, bx2),
    y: Math.min(by, by2),
    w: ARM,
    h: ARM,
  });
}

/** Every seat's route: start → round the ring → up the lane → home. */
const ROUTES = [0, 1, 2, 3].map((seat) => {
  const route = [];
  for (let i = 0; i < ROUTE_RING; i += 1) route.push(RING[(START_INDEX[seat] + i) % RING_LEN]);
  return [...route, ...LANES[seat], HOMES[seat]];
});

Object.freeze(CELLS);

export { CELLS, RING, ROUTES, LANES, HOMES, BASES, BASE_RECT, START_INDEX };

export const cell = (id) => CELLS[id];

/** The cell id a seat's piece stands on at `step` (−1 = in the base). */
export const cellAt = (seat, step) => (step < 0 ? null : ROUTES[seat][step]);

/** Which route step of `seat` a ring cell is, or −1 if not on its walk. */
export function routeStepOf(seat, cellId) {
  const c = CELLS[cellId];
  if (!c || c.kind !== "ring") return -1;
  const t = (c.ring - START_INDEX[seat] + RING_LEN) % RING_LEN;
  return t < ROUTE_RING ? t : -1;
}

/** Board coordinates (grid units, centre of the cell) for a cell id. */
export const cellCentre = (id) => {
  const c = CELLS[id];
  return { x: c.x + 0.5, y: c.y + 0.5 };
};

/** Seats used for a game of `count` players: rivals sit opposite in a
 *  two-player game rather than side by side. */
export const seatsFor = (count) => (count === 2 ? [0, 2] : [0, 1, 2, 3].slice(0, count));
