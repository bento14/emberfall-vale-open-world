# 🌋 Emberfall Vale — an open-world courier adventure

[![make.fun competition](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/c/best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/bento14/emberfall-vale-open-world/rank.svg)](https://make.fun/c/best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/bento14/emberfall-vale-open-world/reward.svg)](https://make.fun/c/best-open-world-game-20261224-0000)

Entered in the [make.fun best open world game bounty](https://make.fun/c/best-open-world-game-20261224-0000).

You are **Wren the courier**, crossing one big hand-drawn valley on foot, by
steam-cart, and by skiff. Six parcels chain the landmarks together — Harbor
Town, Market Square, Pinewood, Windmill Hill, Sunfield Farms, the Old Ruins
and Lighthouse Point, under the smoking cone of Ember Peak.

## What's in the world

- **A real map**: the minimap (and full map on `M`) matches the world —
  roads, river, lake, sea, volcano — with a gold dotted route to your target.
- **Three ways to travel**: walk and sprint with stamina, drive the
  steam-cart with drift and dust, sail the skiff along the coast.
- **A task with a chain**: pick up, deliver, get paid; six quests, a timer,
  coins, and 24 hidden ember shards rewarding the scenic route.
- **A living valley**: wandering villagers, birds, day-to-dusk cycle, street
  lamps, a rotating windmill, a sweeping lighthouse beam, market stalls,
  farm fields, bridges, docks and a harbor crane.
- **Mouse + keyboard**: click anywhere to set a waypoint, wheel to zoom.

## Controls

| Input | Action |
|---|---|
| WASD / arrows | Move, drive, sail |
| Shift | Sprint (stamina) |
| Space | Hop |
| E | Drive / sail / step out |
| M | Full map |
| Mouse click | Set waypoint |
| Wheel | Zoom |
| P / R | Pause / restart |

## Run it

Static files, no build step, no network: serve `game/` with any static
server, or `node serve.ts` then open http://localhost:8080.
`node main.ts` (Node 22) hands the entry in: it copies `game/` and
`screenshots/` to `/output` and writes the dossier.

## Structure

- `game/src/world.js` — map data: landmarks, roads, river, quests, props
- `game/src/render.js` — terrain, landmarks, people and vehicles drawing
- `game/src/hud.js` — quest card, minimap, full map, status bars
- `game/src/main.js` — state machine, fixed-step loop, route finding
- `game/src/input.js` — keyboard/mouse mapped to named actions
- `game/src/audio.js` — synthesized WebAudio chimes

MIT licensed. All art, names and code are original.
