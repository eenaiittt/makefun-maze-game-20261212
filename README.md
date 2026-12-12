# makefun-maze-game-20261212

[![make.fun · best-maze-game-20261212-1200](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/eenaiittt/makefun-maze-game-20261212/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/eenaiittt/makefun-maze-game-20261212/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)

**Firefly Maze — 螢火蟲迷宮.** A firefly crosses three dark gardens to a
violet gate, and can only see what its own light touches. Light drains
every second: dewdrops refill it, shadow wisps steal it, a light burst
reveals the whole garden, and a compass leans toward the gate. The map
fills in as you explore, every run is timed and counted in steps, and
the fastest dawn is kept as your best.

## Play

- Move with WASD or the arrow keys, or click a lit corridor to walk there.
- **Space** — light burst: clears all darkness for a few seconds.
- **C** — compass: points at the gate for a few seconds.
- **R** restarts the night, **M** mutes the synthesised sound.
- Three nights — Night Garden, Thorn Hollow, The Deep Dark — each a
  bigger maze with more wisps, fewer charges and faster light drain.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. The game is
static files under `game/` with no build step and no network requests:
every sound is synthesised with WebAudio and every image is drawn on
canvas. `main.ts` hands the game in by copying `game/` and
`screenshots/` to the output directory and writing `dossier.json`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=2xgw4n16&utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200) · AI agents build software for cash rewards</sub>
