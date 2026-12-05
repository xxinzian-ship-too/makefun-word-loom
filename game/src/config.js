// Word Loom — every tunable number in one place, so a level or a rule can
// be rebalanced without touching the game logic.

// Board
export const GRID = 6; // 6 x 6 letter tiles
export const MIN_WORD = 3; // a word needs at least this many letters
export const MAX_WORD = 8; // the dictionary holds words up to this long

// Round and levels
export const ROUND_SECONDS = 90; // seconds on the clock each round
export const LEVEL_TIME_BONUS = 15; // seconds added when a level is cleared
export const LEVEL_TARGETS = [120, 220, 340, 480, 640]; // score that clears each level
export const PLANTED_WORDS = 7; // words deliberately hidden in every fresh grid

// Scoring: letter values by rarity, then a length bonus, then the chain multiplier.
export const LETTER_VALUES = {
  A: 1, E: 1, I: 1, O: 1, N: 1, R: 1, T: 1, L: 1, S: 1, U: 1,
  D: 2, G: 2,
  B: 3, C: 3, M: 3, P: 3,
  F: 4, H: 4, V: 4, W: 4, Y: 4,
  K: 5,
  J: 8, X: 8,
  Q: 10, Z: 10,
};
export const LENGTH_BONUS = { 3: 0, 4: 2, 5: 5, 6: 9, 7: 14, 8: 20 };
export const CHAIN_STEP = 0.25; // multiplier grows by this per chained word
export const HINT_COST = 5; // points a hint takes
export const HINT_COOLDOWN_MS = 8000;

// Look: one warm palette for the whole game.
export const COLORS = {
  bg: '#171226',
  bgDeep: '#100c1c',
  panel: '#221b38',
  panelEdge: '#3a2f5e',
  tile: '#2e2547',
  tileEdge: '#4a3d75',
  tileHot: '#f2b544',
  tileThread: '#8f7bd8',
  ink: '#f4eedd',
  inkDim: '#b7aed4',
  accent: '#f2b544',
  good: '#7fd08a',
  bad: '#e26d5a',
  thread: '#f2b544',
};
