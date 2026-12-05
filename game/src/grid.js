// Word Loom — the letter board: how a fresh grid is built, how used tiles
// fall away and new letters drop in, and how the game finds a word on it
// (for hints and for the deterministic screenshot modes).
import { GRID, PLANTED_WORDS } from './config.js';
import { intBelow, pick, shuffle } from './rng.js';
import { WORDS } from './words.js';

// Letters weighted the way they show up in English, for filler tiles.
const BAG =
  'EEEEEEEEEEEEAAAAAAAAAIIIIIIIIOOOOOOOONNNNNNRRRRRRTTTTTTLLLLSSSSUUUUDDDDGGGBBCCMMPPFFHHVVWWYYKJXQZ';

export function randomLetter(rng) {
  return BAG[intBelow(rng, BAG.length)];
}

// A cell: { letter, id } — the id stays unique so the renderer can animate a
// tile even after the letters above it have fallen.
let nextId = 1;
export function makeCell(letter) {
  return { letter, id: nextId++ };
}

// Eight neighbours (including diagonals), inside the board.
export function neighbours(r, c) {
  const out = [];
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const nr = r + dr;
      const nc = c + dc;
      if (nr >= 0 && nr < GRID && nc >= 0 && nc < GRID) out.push([nr, nc]);
    }
  }
  return out;
}

// Lay a word onto the grid along a random walk: step to a neighbouring empty
// cell for each next letter. Returns the path, or null when no walk fits.
function plantWord(grid, word, rng) {
  for (let attempt = 0; attempt < 60; attempt++) {
    const startR = intBelow(rng, GRID);
    const startC = intBelow(rng, GRID);
    const path = [[startR, startC]];
    const used = new Set([`${startR},${startC}`]);
    let ok = true;
    for (let i = 1; i < word.length; i++) {
      const [r, c] = path[path.length - 1];
      const free = neighbours(r, c).filter(
        ([nr, nc]) => !used.has(`${nr},${nc}`) && grid[nr][nc] === null,
      );
      if (free.length === 0) {
        ok = false;
        break;
      }
      const [nr, nc] = pick(rng, free);
      used.add(`${nr},${nc}`);
      path.push([nr, nc]);
    }
    if (!ok) continue;
    path.forEach(([r, c], i) => {
      grid[r][c] = word[i].toUpperCase();
    });
    return path;
  }
  return null;
}

// Build a fresh grid: plant a few real words so the board always holds
// playable words, then fill the rest with weighted random letters.
export function createGrid(rng) {
  const grid = Array.from({ length: GRID }, () => Array(GRID).fill(null));
  const plantable = shuffle(rng, WORDS.filter((w) => w.length >= 4 && w.length <= 6));
  let planted = 0;
  for (const word of plantable) {
    if (planted >= PLANTED_WORDS) break;
    if (plantWord(grid, word, rng)) planted++;
  }
  for (let r = 0; r < GRID; r++) {
    for (let c = 0; c < GRID; c++) {
      if (grid[r][c] === null) grid[r][c] = randomLetter(rng);
    }
  }
  return grid.map((row) => row.map((letter) => makeCell(letter)));
}

// Remove the traced cells and let the letters above fall down, with fresh
// random letters dropping in at the top. Returns the new grid.
export function collapseGrid(grid, path, rng) {
  const gone = new Set(path.map(([r, c]) => `${r},${c}`));
  const next = grid.map((row) => row.slice());
  for (let c = 0; c < GRID; c++) {
    const kept = [];
    for (let r = GRID - 1; r >= 0; r--) {
      if (!gone.has(`${r},${c}`)) kept.push(next[r][c]);
    }
    let r = GRID - 1;
    for (const cell of kept) next[r--][c] = cell;
    while (r >= 0) next[r--][c] = makeCell(randomLetter(rng));
  }
  return next;
}

// Depth-first search for any dictionary word on the board (length 3..6),
// honouring the chain rule when a start letter and a start cell are given:
// the word must begin with `mustStart` and its first cell must neighbour
// `mustNear` ([r, c]). Returns { word, path } or null.
export function findWord(grid, rng, mustStart = null, mustNear = null) {
  const letters = grid.map((row) => row.map((cell) => cell.letter));
  const byLength = {};
  for (const w of WORDS) {
    if (w.length < 3 || w.length > 6) continue;
    (byLength[w.length] = byLength[w.length] || new Set()).add(w.toUpperCase());
  }
  const starts = [];
  for (let r = 0; r < GRID; r++) {
    for (let c = 0; c < GRID; c++) {
      if (mustStart && letters[r][c] !== mustStart) continue;
      if (mustNear) {
        const near = neighbours(mustNear[0], mustNear[1]).some(([nr, nc]) => nr === r && nc === c);
        if (!near) continue;
      }
      starts.push([r, c]);
    }
  }
  shuffle(rng, starts);
  // Search longest first: a long hint is worth more than a short one.
  for (let len = 6; len >= 3; len--) {
    const dict = byLength[len];
    for (const [sr, sc] of starts) {
      const found = searchFrom(letters, sr, sc, dict, len, rng);
      if (found) return found;
    }
  }
  return null;
}

function searchFrom(letters, sr, sc, dict, len, rng) {
  const path = [[sr, sc]];
  const used = new Set([`${sr},${sc}`]);
  const word = [letters[sr][sc]];
  const step = () => {
    if (word.length === len) {
      const text = word.join('');
      return dict.has(text) ? { word: text, path: path.slice() } : null;
    }
    // Prune: some dictionary word must still be reachable with this prefix.
    const prefix = word.join('');
    let possible = false;
    for (const w of dict) {
      if (w.startsWith(prefix)) {
        possible = true;
        break;
      }
    }
    if (!possible) return null;
    const [r, c] = path[path.length - 1];
    const nexts = shuffle(rng, neighbours(r, c).filter(([nr, nc]) => !used.has(`${nr},${nc}`)));
    for (const [nr, nc] of nexts) {
      word.push(letters[nr][nc]);
      used.add(`${nr},${nc}`);
      path.push([nr, nc]);
      const hit = step();
      if (hit) return hit;
      path.pop();
      used.delete(`${nr},${nc}`);
      word.pop();
    }
    return null;
  };
  return step();
}

// Guarantee the chain can continue: if no word starting with `letter` is
// on the board, plant one there (overwriting a few cells along a random
// walk), so a chain never dead-ends by bad luck. Returns the grid.
export function ensureWordStart(grid, rng, letter) {
  if (!letter) return grid;
  if (findWord(grid, rng, letter)) return grid;
  const candidates = shuffle(
    rng,
    WORDS.filter((w) => w.length >= 3 && w.length <= 5 && w[0].toUpperCase() === letter),
  );
  for (const word of candidates) {
    for (let attempt = 0; attempt < 40; attempt++) {
      const path = [[intBelow(rng, GRID), intBelow(rng, GRID)]];
      const used = new Set([`${path[0][0]},${path[0][1]}`]);
      let ok = true;
      for (let i = 1; i < word.length; i++) {
        const [r, c] = path[path.length - 1];
        const free = neighbours(r, c).filter(([nr, nc]) => !used.has(`${nr},${nc}`));
        if (free.length === 0) {
          ok = false;
          break;
        }
        const [nr, nc] = pick(rng, free);
        used.add(`${nr},${nc}`);
        path.push([nr, nc]);
      }
      if (!ok) continue;
      path.forEach(([r, c], i) => {
        grid[r][c] = makeCell(word[i].toUpperCase());
      });
      return grid;
    }
  }
  return grid;
}

// All dictionary words a board holds, for the "words left" count. Cheap
// enough at 6x6: reuse the same search, collecting matches instead of one.
export function countWordsOnBoard(grid) {
  const letters = grid.map((row) => row.map((cell) => cell.letter));
  const found = new Set();
  const dict = new Set(WORDS.filter((w) => w.length >= 3 && w.length <= 6).map((w) => w.toUpperCase()));
  const prefixes = new Set();
  for (const w of dict) {
    for (let i = 1; i < w.length; i++) prefixes.add(w.slice(0, i));
  }
  const walk = (r, c, used, word) => {
    word += letters[r][c];
    if (word.length >= 3 && dict.has(word)) found.add(word);
    if (word.length === 6 || !prefixes.has(word)) return;
    used.add(`${r},${c}`);
    for (const [nr, nc] of neighbours(r, c)) {
      if (!used.has(`${nr},${nc}`)) walk(nr, nc, used, word);
    }
    used.delete(`${r},${c}`);
  };
  for (let r = 0; r < GRID; r++) {
    for (let c = 0; c < GRID; c++) walk(r, c, new Set(), '');
  }
  return found.size;
}
