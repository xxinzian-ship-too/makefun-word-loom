// Word Loom — pointer and keyboard input. The player traces a word by
// pressing on a tile and dragging (or clicking tile by tile) across adjacent
// tiles; the keyboard does the same with arrows + Enter, and offers the
// buttons as keys. This module only reports gestures; game.js decides what
// they mean.
import { neighbours } from './grid.js';

// Which board cell, if any, sits under a pointer position (canvas pixels).
// `layout` is the board geometry render.js computes: { x, y, cell }.
export function cellAt(layout, px, py) {
  const c = Math.floor((px - layout.x) / layout.cell);
  const r = Math.floor((py - layout.y) / layout.cell);
  if (r < 0 || r >= layout.rows || c < 0 || c >= layout.cols) return null;
  return [r, c];
}

const sameCell = (a, b) => a && b && a[0] === b[0] && a[1] === b[1];
const keyOf = ([r, c]) => `${r},${c}`;

// Trace state: the ordered cells of the word being drawn right now.
export class Tracer {
  constructor() {
    this.path = [];
    this.active = false;
    this.onTrace = null; // (path) => void, called on every change
    this.onSubmit = null; // (path) => void, called on pointer up / Enter
    this.onCancel = null; // () => void, called on Escape
  }

  get word() {
    return null; // game.js reads the letters; the tracer only holds cells
  }

  // A press starts a trace on a cell the game allows (game.js passes
  // `allowed`, a function saying whether a cell may start a word).
  begin(cell, allowed) {
    if (!cell || (allowed && !allowed(cell))) return false;
    this.path = [cell];
    this.active = true;
    this.onTrace?.(this.path.slice());
    return true;
  }

  // A drag or a click extends the trace: the new cell must neighbour the
  // last one and must not already be in the word. Stepping back onto the
  // previous cell unwinds one step (so a slip is easy to undo).
  move(cell) {
    if (!this.active || !cell) return;
    const last = this.path[this.path.length - 1];
    if (sameCell(cell, last)) return;
    const prev = this.path[this.path.length - 2];
    if (prev && sameCell(cell, prev)) {
      this.path.pop();
      this.onTrace?.(this.path.slice());
      return;
    }
    if (this.path.some((p) => sameCell(p, cell))) return;
    const isNear = neighbours(last[0], last[1]).some(([r, c]) => r === cell[0] && c === cell[1]);
    if (!isNear) return;
    this.path.push(cell);
    this.onTrace?.(this.path.slice());
  }

  // Releasing the pointer submits the traced word.
  end() {
    if (!this.active) return;
    this.active = false;
    const path = this.path.slice();
    this.path = [];
    this.onSubmit?.(path);
  }

  cancel() {
    if (!this.active && this.path.length === 0) {
      this.onCancel?.();
      return;
    }
    this.active = false;
    this.path = [];
    this.onTrace?.([]);
    this.onCancel?.();
  }
}

// Wire the canvas and the keyboard to a tracer and a set of button actions.
// `actions` is { submit, clear, hint, shuffle, pass, restart, start,
// toggleMute }; `layoutOf` returns the current board geometry; `allowedCell`
// says whether a cell may start a word. Returns a detach function.
export function wireInput(canvas, tracer, actions, layoutOf, allowedCell) {
  const toLocal = (e) => {
    const rect = canvas.getBoundingClientRect();
    return [e.clientX - rect.left, e.clientY - rect.top];
  };

  const down = (e) => {
    e.preventDefault();
    const [x, y] = toLocal(e);
    const layout = layoutOf();
    if (!layout) return;
    // Buttons live outside the board: let the click fall through to them.
    if (layout.buttons) {
      for (const b of layout.buttons) {
        if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
          b.action();
          return;
        }
      }
    }
    tracer.begin(cellAt(layout, x, y), allowedCell);
  };

  const move = (e) => {
    if (!tracer.active) return;
    e.preventDefault();
    const [x, y] = toLocal(e);
    tracer.move(cellAt(layoutOf(), x, y));
  };

  const up = (e) => {
    e.preventDefault();
    tracer.end();
  };

  const key = (e) => {
    const k = e.key.toLowerCase();
    if (k === 'enter') {
      if (tracer.path.length > 0) {
        const path = tracer.path.slice();
        tracer.path = [];
        tracer.active = false;
        tracer.onTrace?.([]);
        tracer.onSubmit?.(path);
      } else {
        actions.submit?.();
      }
      e.preventDefault();
    } else if (k === 'escape' || k === 'backspace') {
      tracer.cancel();
      e.preventDefault();
    } else if (k === 'h') actions.hint?.();
    else if (k === 's') actions.shuffle?.();
    else if (k === 'p') actions.pass?.();
    else if (k === 'm') actions.toggleMute?.();
    else if (k === ' ' || k === 'r') {
      actions.start?.();
      e.preventDefault();
    }
  };

  canvas.addEventListener('pointerdown', down);
  window.addEventListener('pointermove', move);
  window.addEventListener('pointerup', up);
  window.addEventListener('keydown', key);
  return () => {
    canvas.removeEventListener('pointerdown', down);
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', up);
    window.removeEventListener('keydown', key);
  };
}
