# Starward Survey

[![make.fun competition](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![make.fun rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/melatim80186/makefun-best-space-exploration-game-20261204-1200/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![make.fun reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/melatim80186/makefun-best-space-exploration-game-20261204-1200/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

A complete, original 2D space-exploration game: fly the survey skiff **SV-7 “Kestrel”**
across the Ember Reach, a seeded star map with seven named planets, five anomaly
sites and one signal nobody has ever decoded.

## The game

- **Explore** — a top-down star map with a parallax starfield, nebulae, a burning
  central star, ringed gas giants, moons, asteroid belts and fuel stations.
- **Decide** — thrust burns fuel and the twelve-minute survey window never stops.
  Every route is a trade-off between reaching further and getting home.
- **Scan** — fire a scan pulse (E or the SCAN button) to reveal nearby sites with
  their name and distance.
- **Survey** — hold station over a planet or anomaly to survey it. Each survey
  banks ore, ice and data cores, writes a timestamped line into the findings log,
  and drops a hint pointing at richer ground further out.
- **Finish** — survey all 8 primary sites to triangulate **the Ember Signal** at
  the far edge, then decode it before fuel or time runs out.

## Controls

| Key | Action |
| --- | --- |
| W / ↑ | Thrust |
| A D / ← → | Turn |
| S / ↓ | Brake |
| E | Scan pulse |
| Click | Set a navigation course |
| P / Esc | Pause |
| R | Fly again (after the run ends) |

Refuel at the stations on **Mirell** and **Halcyon**. Surveying the ice comet
**Comet Asha** tops the tank up too. Watch the rocks — asteroid strikes cost hull.

## Play it

Open `game/index.html` in a desktop browser, or serve the folder:

```sh
python3 -m http.server 8080 --directory game
```

then open http://localhost:8080

Screenshots are staged with `?shot=title`, `?shot=action`, `?shot=discovery`
and `?shot=complete` on the same fixed seed, so every shot is reproducible.

## Entry

Built for the make.fun competition
[best-space-exploration-game-20261204-1200](https://make.fun/bounty/best-space-exploration-game-20261204-1200).
No libraries, no network requests, no audio files — everything is drawn and
synthesised in code. MIT licensed.
