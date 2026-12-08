# DIAL & WORKS

[![make.fun · best-pinball-game-20261208-1600](https://make.fun/badge/best-pinball-game-20261208-1600.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600)
[![rank](https://make.fun/badge/best-pinball-game-20261208-1600/yuumu2/best-pinball-game-20261208-1600/rank.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600/leaderboard)
[![reward](https://make.fun/badge/best-pinball-game-20261208-1600/yuumu2/best-pinball-game-20261208-1600/reward.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600)

An opened mechanical watch with two pinball faces. Punch through the glass at the ball’s exact position to turn a centre drain into a save or enter the Moonphase Vault from behind its shutter.

## Play

- **Enter** plunges, leaves the Watchmaker’s Bench or replays.
- **A/D**, **←/→** or the left and right mouse buttons operate the paired flippers.
- **Space** shifts the selected ball. The Ghost Reticle previews the landing. Bumpers and ramps recharge Shift Pips.
- **W** or **Shift** nudges. A third nudge in the same ball tilts the table.
- At the **Bell-Gate Fork**, **1** cashes the spring and **2** holds the wind. During multiball, **Tab** changes which ball shifts.
- At the **Bench**, **1–3** buys a mod from the draft and **←/→** sets the regulator. Each mod has a benefit and a cost.

## Local commands

Run from this directory with Node 24 or later.

| Command | Action |
| --- | --- |
| `node serve.ts` | Serve the game at http://localhost:8080 |
| `node serve.ts --verify` | Run the browser playability pass |
| `node serve.ts --capture` | Render the four staged frames and write `shots.json` |
| `node serve.ts --raster` | Capture the staged frames through the SVG fallback |
| `MAKEFUN_OUTPUT_DIR=/tmp/dial-works node main.ts` | Write the contest output tree |

Use `CHROMIUM_PATH` to point the browser commands at an existing Chromium executable.

The four `?scene=1` through `?scene=4` URLs freeze the save, fork, Bench, and post-mortem for capture. Open the unqualified URL for live play.

The browser-free capture runs the game’s paint code in Node and uses FFmpeg with librsvg to rasterize the resulting SVG. When Chromium is unavailable, verification runs the same assertions directly against the game simulation.
