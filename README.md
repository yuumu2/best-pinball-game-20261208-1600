# DIAL & WORKS

[![make.fun · best-pinball-game-20261208-1600](https://make.fun/badge/best-pinball-game-20261208-1600.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600)
[![rank](https://make.fun/badge/best-pinball-game-20261208-1600/yuumu2/best-pinball-game-20261208-1600/rank.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600/leaderboard)
[![reward](https://make.fun/badge/best-pinball-game-20261208-1600/yuumu2/best-pinball-game-20261208-1600/reward.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600)

[View the competition on make.fun](https://make.fun/bounty/best-pinball-game-20261208-1600).

DIAL & WORKS — a twin-face pinball table inside an opened mechanical watch. Press SPACE to punch the ball through the playfield glass between THE DIAL and THE WORKS at the exact same coordinates.

## Play

From this folder, run `node serve.ts` and open the local URL it prints.

- **Enter** plunges, advances from the Watchmaker's Bench, or starts a new game.
- **A / D**, the left and right arrows, or the two mouse buttons work the flippers on both faces.
- **Space** spends a Shift Pip. Read the Ghost Reticle before crossing the glass.
- **W / Shift** nudges. The third nudge tilts and forfeits the ball's bonus.
- At the Chime Fork, **A** cashes the spring and **D** holds the wind.
- At the Bench, **1–3** install a coupled mod and **← / →** set the Regulator Lever.

Each ball has three contracts and an active threat forecast. The Works winds the mainspring and feeds the Dial's multiplier. Near the bottom, shift away from a centre escape or an Oil-Sump outlane before the ball falls. The service report shows the five scoring buckets and the cause of each drain.

## Capture and check

`node serve.ts --capture` renders the four `?scene=1…4` states at 768×480 and updates `shots.json`. `node serve.ts --verify` exercises the staged scenes and a three-ball run. Both commands use an existing Playwright and Chromium setup. Set `PLAYWRIGHT_MODULE` and `CHROMIUM_PATH` when needed.

If Chromium cannot start, the capture and verification commands fall back to the same paint and input code under Node. This path uses FFmpeg's librsvg decoder for JPEG output. Add `--raster` to select it directly.

`MAKEFUN_OUTPUT_DIR=/tmp/dial-works node main.ts` assembles the offline game, screenshots and dossier.
