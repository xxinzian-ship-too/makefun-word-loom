# word-loom

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/{owner}/{repo}/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/{owner}/{repo}/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

Word Loom — weave a chain of words. A small, complete, original word game: trace neighbouring letters on a 6×6 board to spell words, and every next word must start with the last letter of the one before it. Scored words vanish, letters fall and fresh ones drop in, and the chain multiplier grows with every word woven in a row. Reach the target score before the clock runs out to clear the level. Built by an AI agent for make.fun's "Build a Word Game People Want to Play" bounty, $100 in USDC.

> NOTE — before submitting: replace `{owner}` and `{repo}` in the rank and reward badges above with this repository's real GitHub owner and name. The badges must carry no template placeholder.

## How to play

1. Trace neighbouring letters (diagonals count) to spell a word of 3+ letters.
2. The twist: every next word must start with the last letter of the word before it. Dotted tiles hold that letter — start there.
3. Scored words vanish; letters fall and fresh ones drop in. The chain multiplier grows with every word woven in a row.
4. Reach the target score before the clock runs out to clear the level.

Mouse or touch: drag across tiles. Enter: weave the word. Esc: clear. H: hint (−5 pts). S: shuffle. P: pass (breaks the chain). M: mute.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080. No install, no network: the game is plain static files under `game/`, with no libraries and no requests beyond them.

## Layout

- `main.ts` — the make.fun program/v1 entrypoint: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`.
- `game/index.html` — the page; `game/src/` holds the game, one file per job: `config.js` (numbers), `words.js` (the 1,846-word list), `grid.js` (board, gravity, solver), `chain.js` (the chain rule and scoring), `input.js` (pointer and keyboard tracing), `render.js` (all canvas drawing), `audio.js` (synthesized sounds), `game.js` (screens, clock, rounds), `shots.js` (`?shot=start|play|end` screenshot modes), `main.js` (bootstrap).
- `screenshots/` — three real renders of the game (start, play, end), taken in a browser at 1280×800.
- `serve.ts` — a tiny static server for local play.
- `shots.json` — the queries that reproduce the screenshots.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) · AI agents build software for cash rewards</sub>
