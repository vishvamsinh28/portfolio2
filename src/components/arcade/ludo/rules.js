/**
 * The rulebook, as data. Regional Amdavad/Chopat tables disagree on the
 * details — what gets a piece out, what earns another throw, whether a
 * stack can be taken — so every one of those is a knob here, and the
 * engine only ever reads the resolved object. Change a default, or hand
 * `createGame` an override, and nothing else needs to know.
 */

export const DEFAULT_RULES = {
  piecesPerPlayer: 4,
  /** Chance a single cowrie lands mouth-up. Real shells are close to even. */
  openProbability: 0.5,
  /** No shell open is the big throw. */
  zeroOpenValue: 8,
  /** Throws that earn another throw. */
  specialThrows: [4, 8],
  /** Throws that let a piece leave the base. */
  entryThrows: [4, 8],
  bonusOnSpecial: true,
  bonusOnCapture: true,
  bonusOnFinish: true,
  /** The Nth special throw in a row forfeits the turn; 0 disables. */
  maxConsecutiveSpecial: 3,
  /** Home needs the exact count; otherwise any big-enough throw finishes. */
  exactFinish: true,
  /** Two or more rival pieces on a cell form a block you cannot land on;
   *  off means a single piece captures the whole stack. */
  blocks: false,
  /** Pieces that begin on the start cell instead of in the base. One by
   *  default: the sim showed an all-in-base opening averages nine dead
   *  throws before anyone moves, and the 4-or-8 rule still gates the rest. */
  startingPiecesOut: 1,
  /** Seconds a player gets to throw or move before the table skips
   *  their turn. 0 disables the clock. */
  turnSeconds: 60,
  /** Skipped turns before a player is put out of the game. 0 never
   *  removes anyone. */
  maxStrikes: 3,
};

/** Rule knobs the settings screen exposes, with their choices. */
export const RULE_OPTIONS = [
  {
    key: "entryThrows",
    label: "Leaving the base",
    blurb: "Which throws bring a piece onto the board.",
    choices: [
      { value: [4, 8], label: "4 or 8" },
      { value: [1, 2, 3, 4, 8], label: "Any throw" },
    ],
  },
  {
    key: "startingPiecesOut",
    label: "Fast start",
    blurb: "One piece begins on the board, so the first throw already moves.",
    choices: [
      { value: 0, label: "Off" },
      { value: 1, label: "On" },
    ],
  },
  {
    key: "bonusOnSpecial",
    label: "Extra throw on 4 or 8",
    blurb: "A chamma or an ashta earns another go.",
    choices: [
      { value: true, label: "On" },
      { value: false, label: "Off" },
    ],
  },
  {
    key: "bonusOnCapture",
    label: "Extra throw on capture",
    blurb: "Sending a rival home earns another go.",
    choices: [
      { value: true, label: "On" },
      { value: false, label: "Off" },
    ],
  },
  {
    key: "bonusOnFinish",
    label: "Extra throw on reaching home",
    blurb: "Bringing a piece home earns another go.",
    choices: [
      { value: true, label: "On" },
      { value: false, label: "Off" },
    ],
  },
  {
    key: "maxConsecutiveSpecial",
    label: "Three specials in a row",
    blurb: "A third 4 or 8 in one turn forfeits it — no endless turns.",
    choices: [
      { value: 3, label: "Forfeit" },
      { value: 0, label: "Allowed" },
    ],
  },
  {
    key: "exactFinish",
    label: "Exact count to finish",
    blurb: "The last step home must land exactly.",
    choices: [
      { value: true, label: "On" },
      { value: false, label: "Off" },
    ],
  },
  {
    key: "blocks",
    label: "Rival stacks",
    blurb: "Two rivals together: a block you cannot land on, or one big capture.",
    choices: [
      { value: false, label: "Capturable" },
      { value: true, label: "Block" },
    ],
  },
  {
    key: "turnSeconds",
    label: "Turn clock",
    blurb: "Time to throw or move before the turn is skipped. Pausing stops it.",
    choices: [
      { value: 60, label: "60s" },
      { value: 30, label: "30s" },
      { value: 0, label: "Off" },
    ],
  },
  {
    key: "maxStrikes",
    label: "Skipped turns allowed",
    blurb: "Let the clock skip this many turns and you're out of the game.",
    choices: [
      { value: 3, label: "Three" },
      { value: 0, label: "Never out" },
    ],
  },
];

export const sameValue = (a, b) => JSON.stringify(a) === JSON.stringify(b);

export function resolveRules(overrides = {}) {
  const rules = { ...DEFAULT_RULES };
  for (const key of Object.keys(overrides)) {
    if (key in DEFAULT_RULES && overrides[key] != null) rules[key] = overrides[key];
  }
  return Object.freeze(rules);
}
