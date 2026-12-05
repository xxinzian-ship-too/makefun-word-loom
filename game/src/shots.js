// Word Loom — deterministic screenshot modes, so the entry's screenshots
// are real renders of the game: ?shot=start, ?shot=play or ?shot=end, with
// an optional &seed= number. Each mode drives the real game into the state
// a player would see, then leaves it there for the screenshot.
import { createGrid, findWord } from './grid.js';
import { makeRng } from './rng.js';

// Play one real word on the board (the solver finds it, the game scores
// it), then start tracing a second word and leave the trace half-drawn.
function scriptedPlay(game, seed) {
  const rng = makeRng(seed);
  game.rng = rng;
  game.grid = createGrid(rng);
  game.screen = 'playing';
  // First word: anywhere, the solver's longest.
  const first = findWord(game.grid, rng);
  if (first) {
    game.submit(first.path);
    // Second word: must honour the chain — find one from the new board.
    const second = findWord(game.grid, rng, game.chain.lastLetter);
    if (second) {
      // Trace all but the last letter, so the shot shows a word in progress.
      game.trace(second.path.slice(0, Math.max(2, second.path.length - 1)));
      game.say(
        `"${second.word.toLowerCase()}" is taking shape — one more letter weaves it.`,
        'good',
      );
      return;
    }
  }
  game.say('Trace a word to start the thread.', 'good');
}

// A finished round, as if the player just played it: a few woven words, a
// real score, the clock at zero.
function scriptedEnd(game, seed) {
  const rng = makeRng(seed);
  game.rng = rng;
  game.grid = createGrid(rng);
  game.screen = 'playing';
  let woven = 0;
  for (let i = 0; i < 4; i++) {
    const found = findWord(game.grid, rng, game.chain.lastLetter);
    if (!found) break;
    game.submit(found.path);
    woven++;
  }
  // Leave one word traced but unscored, as if the clock ran out mid-trace.
  const last = findWord(game.grid, rng, game.chain.lastLetter);
  if (last) game.trace(last.path.slice(0, Math.max(2, last.path.length - 1)));
  game.timeLeft = 0;
  game.cleared = game.score >= game.target;
  game.screen = 'over';
  if (game.score > game.best) game.best = game.score;
  return woven;
}

// Apply ?shot=... from the page URL. Returns true when a shot mode ran.
export function applyShot(game) {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (!shot) return false;
  const seed = Number(params.get('seed') || 7);
  if (shot === 'start') {
    game.screen = 'start';
    game.grid = createGrid(makeRng(seed));
    return true;
  }
  if (shot === 'play') {
    scriptedPlay(game, seed);
    game.timeLeft = 64; // mid-round, so the clock reads like a game in progress
    return true;
  }
  if (shot === 'end') {
    scriptedEnd(game, seed);
    return true;
  }
  return false;
}
