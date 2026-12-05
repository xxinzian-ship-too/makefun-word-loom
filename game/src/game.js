// Word Loom — the game itself: screens, the clock, scoring a traced word,
// hints, shuffles, passes and level-ups. Rendering lives in render.js,
// input in input.js; this file is the rules and the state between them.
import {
  HINT_COOLDOWN_MS,
  HINT_COST,
  LEVEL_TARGETS,
  LEVEL_TIME_BONUS,
  LETTER_VALUES,
  ROUND_SECONDS,
} from './config.js';
import { advanceChain, chainStartCells, freshChain, judgeTrace, scoreWord } from './chain.js';
import { collapseGrid, countWordsOnBoard, createGrid, ensureWordStart, findWord } from './grid.js';
import { makeRng } from './rng.js';
import { isMuted, setMuted, sfx } from './audio.js';
import { isPrefix } from './words.js';

const BEST_KEY = 'word-loom-best';

export class Game {
  constructor() {
    this.rng = makeRng((Math.random() * 2 ** 31) | 0);
    this.screen = 'start'; // 'start' | 'playing' | 'over'
    this.grid = createGrid(this.rng);
    this.path = [];
    this.chain = freshChain();
    this.score = 0;
    this.level = 1;
    this.target = LEVEL_TARGETS[0];
    this.timeLeft = ROUND_SECONDS;
    this.found = [];
    this.popups = [];
    this.message = '';
    this.messageKind = '';
    this.messageUntil = 0;
    this.shakeUntil = 0;
    this.hintPath = [];
    this.hintUntil = 0;
    this.hintReadyAt = 0;
    this.levelFlashUntil = 0;
    this.levelBonus = 0;
    this.cleared = false;
    this.best = Number(localStorage.getItem(BEST_KEY) || 0);
    this.lastTick = performance.now();
    this.onChange = null; // () => void — the renderer calls this after a change
  }

  // The state the renderer draws, with the small functions it calls back.
  viewState() {
    return {
      screen: this.screen,
      grid: this.grid,
      path: this.path,
      chain: this.chain,
      score: this.score,
      target: this.target,
      level: this.level,
      timeLeft: this.timeLeft,
      found: this.found,
      popups: this.popups,
      message: this.message,
      messageKind: this.messageKind,
      messageUntil: this.messageUntil,
      shakeUntil: this.shakeUntil,
      hintPath: this.hintPath,
      hintUntil: this.hintUntil,
      hintReady: performance.now() >= this.hintReadyAt,
      hintCost: HINT_COST,
      levelFlashUntil: this.levelFlashUntil,
      levelBonus: this.levelBonus,
      cleared: this.cleared,
      best: this.best,
      muted: isMuted(),
      letterValue: (ch) => LETTER_VALUES[ch] ?? 1,
      previewWord: () => this.previewWord(),
      onStart: () => this.startRound(),
      onHint: () => this.hint(),
      onShuffle: () => this.shuffle(),
      onPass: () => this.pass(),
      onMute: () => this.toggleMute(),
    };
  }

  emit() {
    this.onChange?.();
  }

  // A fresh round: a new board, a new chain, a full clock.
  startRound() {
    this.rng = makeRng((Math.random() * 2 ** 31) | 0);
    this.grid = createGrid(this.rng);
    this.path = [];
    this.chain = freshChain();
    this.score = 0;
    this.level = 1;
    this.target = LEVEL_TARGETS[0];
    this.timeLeft = ROUND_SECONDS;
    this.found = [];
    this.popups = [];
    this.cleared = false;
    this.hintPath = [];
    this.hintUntil = 0;
    this.hintReadyAt = 0;
    this.screen = 'playing';
    this.say('Trace a word — any word, anywhere, to start the thread.', 'good');
    this.emit();
  }

  // May a trace start on this cell? During play, only the chain-start cells
  // once a chain exists (the dotted tiles); before that, anywhere.
  allowedCell([r, c]) {
    if (this.screen !== 'playing') return false;
    if (!this.chain.lastEnd) return true;
    return chainStartCells(this.grid, this.chain).some(([sr, sc]) => sr === r && sc === c);
  }

  // The live preview of the word being traced: valid, its points, or why not.
  // A prefix of a real word is "partial": still tracing, not an error.
  previewWord() {
    if (this.path.length === 0) return { ok: false, reason: '' };
    const judged = judgeTrace(this.grid, this.path, this.chain);
    if (!judged.ok) {
      const word = this.path.map(([r, c]) => this.grid[r][c].letter).join('');
      if (judged.reason.includes('not in the word list') && isPrefix(word)) {
        return { ok: false, partial: true, reason: '' };
      }
      return { ok: false, reason: judged.reason };
    }
    return { ok: true, points: scoreWord(judged.word, this.chain.length), word: judged.word };
  }

  trace(path) {
    this.path = path;
    if (path.length > 0) sfx.trace(path.length);
    this.emit();
  }

  // A traced word is submitted (pointer up, or Enter).
  submit(path) {
    if (this.screen !== 'playing') return;
    this.path = [];
    if (path.length === 0) return;
    const judged = judgeTrace(this.grid, path, this.chain);
    if (!judged.ok) {
      sfx.reject();
      this.shakeUntil = performance.now() + 350;
      this.say(judged.reason, 'bad');
      this.emit();
      return;
    }
    const word = judged.word;
    const points = scoreWord(word, this.chain.length);
    this.score += points;
    this.found.push({ word, points });
    const [er, ec] = path[path.length - 1];
    this.popups.push({
      text: `+${points} ${word.toLowerCase()}`,
      cell: [er, ec], // the renderer places it over this tile
      born: performance.now(),
      good: true,
    });
    this.chain = advanceChain(this.chain, word, path);
    this.grid = collapseGrid(this.grid, path, this.rng);
    // Never let the thread dead-end by luck: make sure a word starting
    // with the new last letter is on the board.
    this.grid = ensureWordStart(this.grid, this.rng, this.chain.lastLetter);
    sfx.score();
    if (this.score >= this.target) {
      this.levelUp();
    } else {
      this.say(
        `"${word.toLowerCase()}" woven for ${points} pts — next word starts with ${word[word.length - 1]}.`,
        'good',
      );
    }
    this.emit();
  }

  levelUp() {
    this.level += 1;
    this.levelBonus = LEVEL_TIME_BONUS;
    this.timeLeft += LEVEL_TIME_BONUS;
    this.target = LEVEL_TARGETS[Math.min(this.level - 1, LEVEL_TARGETS.length - 1)];
    this.levelFlashUntil = performance.now() + 1800;
    this.cleared = true;
    sfx.level();
    this.say(`Level ${this.level - 1} cleared! +${LEVEL_TIME_BONUS}s on the clock.`, 'good');
  }

  // A hint lights up one playable word that honours the chain. It costs
  // points and needs a short cooldown, so it cannot be spammed.
  hint() {
    if (this.screen !== 'playing') return;
    if (performance.now() < this.hintReadyAt) return;
    if (this.score < HINT_COST) {
      this.say(`A hint costs ${HINT_COST} pts — weave a word first.`, 'bad');
      this.emit();
      return;
    }
    const found = findWord(this.grid, this.rng, this.chain.lastLetter);
    if (!found) {
      this.say('No word to hint at right now — shuffle the board.', 'bad');
      this.emit();
      return;
    }
    this.score -= HINT_COST;
    this.hintPath = found.path;
    this.hintUntil = performance.now() + 4000;
    this.hintReadyAt = performance.now() + HINT_COOLDOWN_MS;
    this.say(`Hint: ${found.word.toLowerCase()} is woven in purple — ${HINT_COST} pts.`, 'good');
    this.emit();
  }

  // Re-roll the letters that are not part of the chain's end tile, keeping
  // the thread's anchor where it is. A fresh board still plants real words.
  shuffle() {
    if (this.screen !== 'playing') return;
    this.grid = createGrid(this.rng);
    // Keep the chain honest: a shuffle breaks the thread, since its anchor
    // tile is gone. Say so plainly.
    if (this.chain.length > 0) {
      this.chain = freshChain();
      this.say('Board shuffled — the thread is cut, start a fresh chain.', 'good');
    } else {
      this.say('Board shuffled — fresh letters, same rules.', 'good');
    }
    this.path = [];
    this.hintPath = [];
    this.emit();
  }

  // Pass on purpose: break the chain and start over from any tile.
  pass() {
    if (this.screen !== 'playing' || this.chain.length === 0) return;
    this.chain = freshChain();
    this.path = [];
    this.say('Thread cut — the next word can start anywhere.', 'good');
    this.emit();
  }

  toggleMute() {
    setMuted(!isMuted());
    this.emit();
  }

  say(text, kind) {
    this.message = text;
    this.messageKind = kind;
    this.messageUntil = performance.now() + 4000;
  }

  // The clock: called every animation frame by main.js.
  tick(now) {
    const dt = (now - this.lastTick) / 1000;
    this.lastTick = now;
    if (this.screen !== 'playing') return;
    this.timeLeft -= dt;
    if (this.timeLeft <= 10.5 && this.timeLeft > 0 && Math.ceil(this.timeLeft) !== Math.ceil(this.timeLeft + dt)) {
      sfx.tick();
    }
    if (this.timeLeft <= 0) {
      this.timeLeft = 0;
      this.endRound();
    }
    this.popups = this.popups.filter((p) => now - p.born < 900);
  }

  endRound() {
    this.screen = 'over';
    if (this.score > this.best) {
      this.best = this.score;
      localStorage.setItem(BEST_KEY, String(this.best));
    }
    sfx.over();
    this.emit();
  }

  // How many playable words this board holds, for the curious (used by the
  // screenshot modes, not shown in play).
  wordsOnBoard() {
    return countWordsOnBoard(this.grid);
  }
}
