// Word Loom — the chain rule and the scoring. The twist of this game: words
// are woven into one thread. After the first word, every next word must
// start with the last letter of the word before it. The chain multiplier
// grows with every word woven in a row; passing (or the round ending)
// breaks it.
import { CHAIN_STEP, LENGTH_BONUS, LETTER_VALUES, MIN_WORD } from './config.js';
import { isWord } from './words.js';

// The chain as the game carries it: null before the first word.
export function freshChain() {
  return { length: 0, lastLetter: null, lastEnd: null, best: 0 };
}

// Where a new word may start: anywhere for the first word, else any tile
// holding the chain's letter (the dotted tiles on the board).
export function chainStartCells(grid, chain) {
  const cells = [];
  for (let r = 0; r < grid.length; r++) {
    for (let c = 0; c < grid.length; c++) {
      if (!chain.lastEnd || grid[r][c].letter === chain.lastLetter) cells.push([r, c]);
    }
  }
  return cells;
}

// Is this traced path a legal next word? Returns { ok, reason } — reason is
// the message the player sees when it is not.
export function judgeTrace(grid, path, chain) {
  if (path.length < MIN_WORD) return { ok: false, reason: `too short — ${MIN_WORD} letters at least` };
  const word = path.map(([r, c]) => grid[r][c].letter).join('');
  if (!isWord(word)) return { ok: false, reason: `"${word.toLowerCase()}" is not in the word list` };
  if (chain.lastEnd) {
    const [sr, sc] = path[0];
    if (grid[sr][sc].letter !== chain.lastLetter) {
      return { ok: false, reason: `the thread needs a word starting with ${chain.lastLetter}` };
    }
  }
  return { ok: true, word };
}

// Points for a word at the current chain length: letter values plus a length
// bonus, times the chain multiplier (1 + 0.25 per word already in the chain).
export function scoreWord(word, chainLength) {
  const letters = word.split('').reduce((sum, ch) => sum + (LETTER_VALUES[ch] ?? 1), 0);
  const base = letters + (LENGTH_BONUS[word.length] ?? 0);
  const multiplier = 1 + CHAIN_STEP * chainLength;
  return Math.round(base * multiplier);
}

export function chainMultiplier(chainLength) {
  return 1 + CHAIN_STEP * chainLength;
}

// Fold a scored word into the chain: the thread now ends on its last letter
// and its last cell.
export function advanceChain(chain, word, path) {
  const next = {
    length: chain.length + 1,
    lastLetter: word[word.length - 1],
    lastEnd: path[path.length - 1],
    best: Math.max(chain.best, chain.length + 1),
  };
  return next;
}
