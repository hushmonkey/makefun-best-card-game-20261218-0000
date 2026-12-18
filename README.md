# Elemental Clash

A strategic card game for make.fun's "Make the best card game" bounty.

## Overview

Elemental Clash is an original card game where four elements — **Fire**, **Water**, **Earth**, and **Air** — clash in strategic battles. Build your deck, exploit elemental weaknesses, and outmaneuver your opponent in this tactical card game playable entirely in your browser.

## Features

- **Four Elements** with rock-paper-scissors style advantages: Fire > Earth > Water > Air > Fire
- **43 Unique Cards** including creatures, spells, and artifacts across all elements
- **Strategic Depth** with keywords: Taunt, Flying, Haste, Windfury, Poisonous, Reborn, and more
- **AI Opponent** with adaptive playstyle
- **Complete Game Flow**: Title screen → Mulligan → Battle → Victory/Defeat
- **No Network Required** — runs entirely offline as static files

## Screenshots

| Title Screen | Mulligan | Gameplay | Victory |
|-------------|----------|----------|---------|
| ![Title](screenshots/1-title.png) | ![Mulligan](screenshots/2-mulligan.png) | ![Play](screenshots/3-play.png) | ![Victory](screenshots/4-victory.png) |

## How to Play

1. Open `game/index.html` in a desktop browser (Chrome recommended)
2. Click **PLAY** to start
3. During **Mulligan**, click high-cost cards to redraw them, then **CONFIRM**
4. On your turn: **Drag cards from hand to the field** to play them (if you have enough mana)
5. **Click a creature on your field**, then click an enemy creature or hero to attack
6. Press **E** or **Tab** to end your turn
7. Reduce opponent's life to 0 to win!

## Run Locally

```bash
# Serve the game on http://localhost:8080
node serve.ts
```

Or simply open `game/index.html` directly in your browser.

## Submission

This entry was built for the [make.fun "Make the best card game" bounty](https://make.fun/bounty/best-card-game-20261218-0000).

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/hushmonkey/makefun-best-card-game-20261218-0000/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/hushmonkey/makefun-best-card-game-20261218-0000/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

## License

MIT License — see [LICENSE](LICENSE) for details.