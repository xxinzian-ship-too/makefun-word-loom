// Word Loom — bootstrap: build the game, the renderer and the input wiring,
// run the animation loop, and apply a screenshot mode when one is asked for.
import { Game } from './game.js';
import { createRenderer } from './render.js';
import { Tracer, wireInput } from './input.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const game = new Game();
const renderer = createRenderer(canvas);
const tracer = new Tracer();

tracer.onTrace = (path) => game.trace(path);
tracer.onSubmit = (path) => game.submit(path);
tracer.onCancel = () => game.trace([]);

game.onChange = () => {
  const state = game.viewState();
  renderer.draw(state);
  status.textContent = state.message || '';
};

// Buttons and keys, through the input module.
wireInput(
  canvas,
  tracer,
  {
    submit: () => game.submit(tracer.path.slice()),
    hint: () => game.hint(),
    shuffle: () => game.shuffle(),
    pass: () => game.pass(),
    toggleMute: () => game.toggleMute(),
    start: () => {
      if (game.screen !== 'playing') game.startRound();
    },
  },
  () => renderer.getLayout(),
  (cell) => game.allowedCell(cell),
);

// A screenshot mode (?shot=start|play|end) drives the real game into that
// state before the first frame; otherwise the player gets the start screen.
const shotMode = applyShot(game);

// The loop: advance the clock and redraw every frame.
function frame(now) {
  game.tick(now);
  renderer.draw(game.viewState());
  requestAnimationFrame(frame);
}

// In a screenshot mode, draw a few settled frames first so the canvas is
// exactly what the shot shows; in play, start at once.
if (shotMode) {
  renderer.draw(game.viewState());
  setTimeout(() => renderer.draw(game.viewState()), 120);
}
requestAnimationFrame(frame);
