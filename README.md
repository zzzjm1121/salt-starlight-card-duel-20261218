# Salt & Starlight — Card Duel

[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Node 22](https://img.shields.io/badge/node-22%2B-green.svg)](https://nodejs.org)
[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/zzzjm1121/salt-starlight-card-duel-20261218/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/zzzjm1121/salt-starlight-card-duel-20261218/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

An original 1v1 card battler against the Star-Warden, an AI duelist who telegraphs
its intent. Four suits, four jobs:

- **◈ Salt** — Shield and mending brine. Combo: +3 Shield.
- **★ Star** — bright direct damage, some of it piercing. Combo: +2 on your next hit.
- **≋ Tide** — draw cards and bend Energy. Combo: draw 1.
- **♨ Ember** — Burn that ticks every turn. Combo: +1 Burn.

## How to play

You hold 30 HP and a 24-card deck. Each turn your Energy refills (3, then 4 from
round 3, then 5 from round 5) and you draw a card. Play cards by clicking them or
pressing **1–8**; press **Enter** (or the End Turn button) to pass. Playing two
cards of the same suit in one turn triggers that suit's combo. Shield absorbs
damage before HP — except piercing hits and Burn, which slip past it. The panel
on the left telegraphs the Warden's likely next move: shield up before a big
strike. Three difficulties (Calm / Brisk / Tempest) change the Warden's HP and
deck. Reduce the Warden to 0 HP before it dims your light.

Keys: **1–8** play card · **Enter** end turn · **H** help · **M** mute · **R** restart.

## Run it

No build step and no dependencies — the game is static files under `game/` and
makes no network requests.

```sh
node serve.ts          # then open http://localhost:8080
```

Or serve the `game/` folder with any static HTTP server. Add `?seed=123` for a
deterministic shuffle, or `?shot=title|duel|combo|win` for staged scenes.

To produce the make.fun dossier locally:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/index.html` — page shell
- `game/src/cards.js` — the 19-card catalogue, decks, difficulties
- `game/src/engine.js` — pure rules + AI (also runs headless for balance sims)
- `game/src/render.js` — DOM rendering of the table and overlays
- `game/src/audio.js` — synthesized WebAudio sound effects, no audio files
- `game/src/main.js` — input, turn flow, effects, screenshot scenes
- `main.ts` / `serve.ts` — dossier builder / local static server
- `screenshots/` — renders of the title, duel, combo and victory screens

Balance, from 300 headless greedy-bot games per difficulty: Calm ≈ 70% player
wins, Brisk ≈ 52%, Tempest ≈ 41%.

MIT licensed. Built as an entry for a [make.fun](https://make.fun) card-game bounty.
