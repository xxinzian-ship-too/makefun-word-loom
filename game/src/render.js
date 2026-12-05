// Word Loom — everything the player sees, drawn on one canvas: the board,
// the thread, the HUD, the buttons and the three screens (start, playing,
// game over). It also reports the board geometry and the buttons back to the
// input module, so clicks land where the drawing says they do.
import { COLORS, GRID } from './config.js';
import { chainMultiplier, chainStartCells } from './chain.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let layout = null; // { x, y, cell, rows, cols, buttons } — read by input.js

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function computeLayout(w, h) {
    const pad = 24;
    const headerH = 66;
    const boardSide = Math.min(h - headerH - 150, w * 0.58, 560);
    const boardX = Math.max(pad, (w * 0.58 - boardSide) / 2 + pad);
    const boardY = headerH + 14;
    const cell = boardSide / GRID;
    const sideX = boardX + boardSide + 28;
    const sideW = Math.min(320, w - sideX - pad);
    return {
      w, h, pad, headerH,
      x: boardX, y: boardY, cell, rows: GRID, cols: GRID,
      sideX, sideW,
      wordBarY: boardY + boardSide + 14,
      buttons: [],
    };
  }

  function cellCenter(l, r, c) {
    return [l.x + c * l.cell + l.cell / 2, l.y + r * l.cell + l.cell / 2];
  }

  function button(l, x, y, w, h, label, sub, enabled, action) {
    const b = { x, y, w, h, label, action };
    l.buttons.push(b);
    ctx.save();
    ctx.globalAlpha = enabled ? 1 : 0.35;
    roundRect(ctx, x, y, w, h, 10);
    ctx.fillStyle = COLORS.panel;
    ctx.fill();
    ctx.strokeStyle = COLORS.panelEdge;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = COLORS.ink;
    ctx.font = '600 16px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x + w / 2, y + h / 2 - (sub ? 8 : 0));
    if (sub) {
      ctx.fillStyle = COLORS.inkDim;
      ctx.font = '12px system-ui, sans-serif';
      ctx.fillText(sub, x + w / 2, y + h / 2 + 12);
    }
    ctx.restore();
    return b;
  }

  function drawHeader(l, state) {
    ctx.fillStyle = COLORS.ink;
    ctx.font = '700 30px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText('🧵 Word Loom', l.pad, 44);
    const titleW = ctx.measureText('🧵 Word Loom').width;
    ctx.fillStyle = COLORS.inkDim;
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillText('weave a chain of words — each word starts with the last letter of the one before it', l.pad + titleW + 18, 43);
    // Level badge, top right.
    ctx.textAlign = 'right';
    ctx.fillStyle = COLORS.accent;
    ctx.font = '700 20px system-ui, sans-serif';
    ctx.fillText(`Level ${state.level}`, l.w - l.pad, 44);
  }

  function drawBoard(l, state) {
    const now = performance.now();
    const shake = state.shakeUntil > now ? Math.sin(now / 28) * 5 : 0;
    ctx.save();
    ctx.translate(shake, 0);
    // Board backing.
    roundRect(ctx, l.x - 8, l.y - 8, l.cell * GRID + 16, l.cell * GRID + 16, 16);
    ctx.fillStyle = COLORS.bgDeep;
    ctx.fill();

    const starts = state.screen === 'playing' ? chainStartCells(state.grid, state.chain) : [];
    const startKeys = new Set(starts.map(([r, c]) => `${r},${c}`));
    const pathKeys = new Set(state.path.map(([r, c]) => `${r},${c}`));
    const hintKeys = new Set((state.hintPath || []).map(([r, c]) => `${r},${c}`));

    for (let r = 0; r < GRID; r++) {
      for (let c = 0; c < GRID; c++) {
        const x = l.x + c * l.cell;
        const y = l.y + r * l.cell;
        const key = `${r},${c}`;
        const inPath = pathKeys.has(key);
        const inHint = hintKeys.has(key) && state.hintUntil > now;
        roundRect(ctx, x + 3, y + 3, l.cell - 6, l.cell - 6, 12);
        ctx.fillStyle = inPath ? COLORS.tileHot : inHint ? COLORS.tileThread : COLORS.tile;
        ctx.fill();
        ctx.strokeStyle = inPath ? COLORS.accent : COLORS.tileEdge;
        ctx.lineWidth = inPath ? 2.5 : 1.5;
        ctx.stroke();
        // Chain-start tiles get a small dot so the player sees where the
        // thread can continue.
        if (startKeys.has(key) && !inPath) {
          ctx.beginPath();
          ctx.arc(x + l.cell / 2, y + l.cell - 14, 4, 0, Math.PI * 2);
          ctx.fillStyle = COLORS.accent;
          ctx.fill();
        }
        ctx.fillStyle = inPath ? '#241a08' : COLORS.ink;
        ctx.font = `700 ${Math.round(l.cell * 0.42)}px system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(state.grid[r][c].letter, x + l.cell / 2, y + l.cell / 2 + 1);
        // Letter value, small, in the corner.
        ctx.fillStyle = inPath ? '#6b5316' : COLORS.inkDim;
        ctx.font = `600 ${Math.round(l.cell * 0.16)}px system-ui, sans-serif`;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'alphabetic';
        ctx.fillText(String(state.letterValue(state.grid[r][c].letter)), x + l.cell - 10, y + l.cell - 9);
      }
    }

    // The thread: a line through the traced cells, and a marker on the cell
    // where the last scored word ended.
    if (state.chain.lastEnd && state.screen === 'playing') {
      const [er, ec] = state.chain.lastEnd;
      const [ex, ey] = cellCenter(l, er, ec);
      ctx.beginPath();
      ctx.arc(ex, ey, l.cell * 0.32, 0, Math.PI * 2);
      ctx.strokeStyle = COLORS.thread;
      ctx.lineWidth = 3;
      ctx.setLineDash([6, 5]);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    if (state.path.length > 1) {
      ctx.beginPath();
      state.path.forEach(([r, c], i) => {
        const [x, y] = cellCenter(l, r, c);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.strokeStyle = COLORS.thread;
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.globalAlpha = 0.9;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // Floating score popups, placed over the tile the word ended on.
    ctx.textAlign = 'center';
    for (const p of state.popups) {
      const age = (now - p.born) / 900;
      if (age >= 1 || !p.cell) continue;
      const [px, py] = cellCenter(l, p.cell[0], p.cell[1]);
      ctx.globalAlpha = 1 - age;
      ctx.fillStyle = p.good ? COLORS.good : COLORS.bad;
      ctx.font = '700 22px system-ui, sans-serif';
      ctx.fillText(p.text, px, py - age * 44);
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  function drawWordBar(l, state) {
    const y = l.wordBarY;
    const word = state.path.map(([r, c]) => state.grid[r][c].letter).join('');
    roundRect(ctx, l.x - 8, y, l.cell * GRID + 16, 54, 12);
    ctx.fillStyle = COLORS.panel;
    ctx.fill();
    ctx.strokeStyle = COLORS.panelEdge;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    if (word) {
      const preview = state.previewWord();
      ctx.fillStyle = preview.ok ? COLORS.good : COLORS.ink;
      ctx.font = '700 26px system-ui, sans-serif';
      ctx.fillText(word.toLowerCase(), l.x + 14, y + 27);
      ctx.font = '15px system-ui, sans-serif';
      ctx.textAlign = 'right';
      if (preview.ok) {
        ctx.fillStyle = COLORS.good;
        ctx.fillText(`+${preview.points} pts — press Enter or lift to weave`, l.x + l.cell * GRID - 14, y + 27);
      } else if (preview.partial) {
        ctx.fillStyle = COLORS.inkDim;
        ctx.fillText('… keep tracing, the word is taking shape', l.x + l.cell * GRID - 14, y + 27);
      } else {
        ctx.fillStyle = COLORS.bad;
        ctx.fillText(preview.reason, l.x + l.cell * GRID - 14, y + 27);
      }
    } else if (state.chain.lastLetter) {
      ctx.fillStyle = COLORS.inkDim;
      ctx.font = '16px system-ui, sans-serif';
      ctx.fillText(`Next word starts with ${state.chain.lastLetter} — trace from a dotted tile`, l.x + 14, y + 27);
    } else {
      ctx.fillStyle = COLORS.inkDim;
      ctx.font = '16px system-ui, sans-serif';
      ctx.fillText('Trace letters to spell a word — drag across neighbours, diagonals count', l.x + 14, y + 27);
    }
    // Feedback message line under the bar.
    if (state.message && state.messageUntil > performance.now()) {
      ctx.fillStyle = state.messageKind === 'bad' ? COLORS.bad : COLORS.good;
      ctx.font = '600 15px system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(state.message, l.x, y + 78);
    }
  }

  function drawSide(l, state) {
    const x = l.sideX;
    const w = l.sideW;
    let y = l.y;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';

    // Score card.
    roundRect(ctx, x, y, w, 118, 14);
    ctx.fillStyle = COLORS.panel;
    ctx.fill();
    ctx.strokeStyle = COLORS.panelEdge;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = COLORS.inkDim;
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.fillText('SCORE', x + 16, y + 24);
    ctx.fillStyle = COLORS.ink;
    ctx.font = '700 38px system-ui, sans-serif';
    ctx.fillText(String(state.score), x + 16, y + 62);
    ctx.fillStyle = COLORS.inkDim;
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillText(`target ${state.target}  ·  best ${state.best}`, x + 16, y + 92);
    // Progress to the target.
    const frac = Math.min(1, state.score / state.target);
    roundRect(ctx, x + 16, y + 100, w - 32, 6, 3);
    ctx.fillStyle = COLORS.tile;
    ctx.fill();
    roundRect(ctx, x + 16, y + 100, (w - 32) * frac, 6, 3);
    ctx.fillStyle = COLORS.accent;
    ctx.fill();
    y += 132;

    // Clock card.
    roundRect(ctx, x, y, w, 74, 14);
    ctx.fillStyle = COLORS.panel;
    ctx.fill();
    ctx.strokeStyle = state.timeLeft <= 10 ? COLORS.bad : COLORS.panelEdge;
    ctx.lineWidth = state.timeLeft <= 10 ? 2.5 : 1.5;
    ctx.stroke();
    ctx.fillStyle = COLORS.inkDim;
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.fillText('TIME LEFT', x + 16, y + 24);
    ctx.fillStyle = state.timeLeft <= 10 ? COLORS.bad : COLORS.ink;
    ctx.font = '700 34px system-ui, sans-serif';
    ctx.fillText(`${Math.ceil(state.timeLeft)}s`, x + 16, y + 58);
    ctx.fillStyle = COLORS.inkDim;
    ctx.font = '15px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(
      state.chain.length > 0
        ? `chain ×${chainMultiplier(state.chain.length).toFixed(2)}  ·  ${state.chain.length} in a row`
        : 'no chain yet — first word is free',
      x + w - 16,
      y + 58,
    );
    ctx.textAlign = 'left';
    y += 88;

    // Buttons.
    const bw = (w - 12) / 2;
    button(l, x, y, bw, 46, '💡 Hint', `−${state.hintCost} pts · H`, state.hintReady, () => state.onHint());
    button(l, x + bw + 12, y, bw, 46, '🔀 Shuffle', 're-roll · S', true, () => state.onShuffle());
    y += 58;
    button(l, x, y, bw, 46, '✂️ Pass', 'break chain · P', state.chain.length > 0, () => state.onPass());
    button(l, x + bw + 12, y, bw, 46, state.muted ? '🔇 Muted' : '🔊 Sound', 'toggle · M', true, () => state.onMute());
    y += 66;

    // Words woven so far.
    ctx.fillStyle = COLORS.inkDim;
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.fillText(`WOVEN — ${state.found.length} words`, x, y);
    y += 8;
    ctx.font = '15px system-ui, sans-serif';
    const shown = state.found.slice(-9).reverse();
    for (const f of shown) {
      y += 22;
      ctx.fillStyle = COLORS.ink;
      ctx.fillText(f.word.toLowerCase(), x, y);
      ctx.fillStyle = COLORS.accent;
      ctx.textAlign = 'right';
      ctx.fillText(`+${f.points}`, x + w, y);
      ctx.textAlign = 'left';
    }
    if (state.found.length === 0) {
      y += 22;
      ctx.fillStyle = COLORS.inkDim;
      ctx.fillText('Nothing woven yet — your words land here.', x, y);
    }
  }

  function drawStart(l, state) {
    // Dim the board behind the panel.
    ctx.fillStyle = 'rgba(16, 12, 28, 0.72)';
    ctx.fillRect(0, 0, l.w, l.h);
    const pw = Math.min(680, l.w - 80);
    const ph = 470;
    const px = (l.w - pw) / 2;
    const py = (l.h - ph) / 2;
    roundRect(ctx, px, py, pw, ph, 18);
    ctx.fillStyle = COLORS.panel;
    ctx.fill();
    ctx.strokeStyle = COLORS.panelEdge;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = COLORS.accent;
    ctx.font = '700 44px system-ui, sans-serif';
    ctx.fillText('🧵 Word Loom', l.w / 2, py + 66);
    ctx.fillStyle = COLORS.ink;
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillText('Weave a chain of words — one thread, no breaks.', l.w / 2, py + 100);
    const rules = [
      '1 · Trace neighbouring letters (diagonals count) to spell a word of 3+ letters.',
      '2 · THE TWIST — every next word must start with the last letter of the',
      '      word before it. Dotted tiles hold that letter: start there.',
      '3 · Scored words vanish; letters fall and fresh ones drop in. The chain',
      '      multiplier grows with every word woven in a row.',
      '4 · Reach the target score before the clock runs out to clear the level.',
    ];
    ctx.textAlign = 'left';
    ctx.fillStyle = COLORS.inkDim;
    ctx.font = '16px system-ui, sans-serif';
    let ry = py + 146;
    for (const line of rules) {
      ctx.fillText(line, px + 36, ry);
      ry += 26;
    }
    ctx.fillStyle = COLORS.inkDim;
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillText('Mouse or touch: drag across tiles · Enter: weave the word · Esc: clear', px + 36, ry + 12);
    ctx.fillText('H: hint (−5 pts) · S: shuffle · P: pass (breaks the chain) · M: mute', px + 36, ry + 36);
    ctx.fillStyle = COLORS.inkDim;
    ctx.font = '14px system-ui, sans-serif';
    ctx.fillText(`Best score so far: ${state.best}`, l.w / 2, ry + 72);
    button(l, l.w / 2 - 130, py + ph - 78, 260, 56, '▶  Start weaving', 'or press Space', true, () => state.onStart());
    ctx.textAlign = 'left';
  }

  function drawOver(l, state) {
    ctx.fillStyle = 'rgba(16, 12, 28, 0.72)';
    ctx.fillRect(0, 0, l.w, l.h);
    const pw = Math.min(620, l.w - 80);
    const ph = 430;
    const px = (l.w - pw) / 2;
    const py = (l.h - ph) / 2;
    roundRect(ctx, px, py, pw, ph, 18);
    ctx.fillStyle = COLORS.panel;
    ctx.fill();
    ctx.strokeStyle = COLORS.panelEdge;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = state.cleared ? COLORS.good : COLORS.ink;
    ctx.font = '700 38px system-ui, sans-serif';
    ctx.fillText(state.cleared ? '🎉 Tapestry complete!' : "⏰ Time's up!", l.w / 2, py + 62);
    ctx.fillStyle = COLORS.inkDim;
    ctx.font = '18px system-ui, sans-serif';
    ctx.fillText(
      state.cleared
        ? `You cleared level ${state.level} — the loom keeps weaving.`
        : `You reached level ${state.level} with ${state.score} points.`,
      l.w / 2,
      py + 96,
    );
    ctx.fillStyle = COLORS.ink;
    ctx.font = '700 64px system-ui, sans-serif';
    ctx.fillText(String(state.score), l.w / 2, py + 176);
    ctx.fillStyle = COLORS.inkDim;
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillText(
      `${state.found.length} words woven · best chain ${state.chain.best} · best score ${state.best}`,
      l.w / 2,
      py + 210,
    );
    // Best words of the round.
    const top = [...state.found].sort((a, b) => b.points - a.points).slice(0, 3);
    if (top.length > 0) {
      ctx.fillStyle = COLORS.accent;
      ctx.font = '600 16px system-ui, sans-serif';
      ctx.fillText(`Finest threads: ${top.map((f) => `${f.word.toLowerCase()} (+${f.points})`).join('  ·  ')}`, l.w / 2, py + 248);
    }
    button(l, l.w / 2 - 130, py + ph - 84, 260, 56, '↻  Weave again', 'or press R', true, () => state.onStart());
    ctx.textAlign = 'left';
  }

  function drawLevelFlash(l, state) {
    if (!state.levelFlashUntil || state.levelFlashUntil < performance.now()) return;
    ctx.save();
    ctx.globalAlpha = 0.92;
    roundRect(ctx, l.w / 2 - 220, l.h / 2 - 46, 440, 92, 16);
    ctx.fillStyle = COLORS.panel;
    ctx.fill();
    ctx.strokeStyle = COLORS.accent;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = COLORS.accent;
    ctx.font = '700 30px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`Level ${state.level} cleared! +${state.levelBonus}s`, l.w / 2, l.h / 2);
    ctx.restore();
  }

  function draw(state) {
    resize();
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    layout = computeLayout(w, h);
    ctx.clearRect(0, 0, w, h);
    // Background: a soft vertical wash.
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, COLORS.bg);
    grad.addColorStop(1, COLORS.bgDeep);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    drawHeader(layout, state);
    if (state.screen === 'start') {
      drawBoard(layout, state);
      drawWordBar(layout, state);
      drawSide(layout, state);
      drawStart(layout, state);
    } else if (state.screen === 'over') {
      drawBoard(layout, state);
      drawWordBar(layout, state);
      drawSide(layout, state);
      drawOver(layout, state);
    } else {
      drawBoard(layout, state);
      drawWordBar(layout, state);
      drawSide(layout, state);
      drawLevelFlash(layout, state);
    }
  }

  return {
    draw,
    getLayout: () => layout,
    resize,
  };
}
