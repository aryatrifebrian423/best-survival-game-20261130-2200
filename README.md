# Emberfall Isle: 3 biomes, 7 craftables, 4 threats — survive 7 nights

[![make.fun](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/aryatrifebrian423/best-survival-game-20261130-2200/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/aryatrifebrian423/best-survival-game-20261130-2200/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)

A complete, original 2D top-down survival game. You are **the Survivor**, washed
up on **Emberfall Isle** — a volcanic island at dusk where the ash never
settles. Gather wood, stone, emberberries and ember shards by day; craft a
campfire, a spear, a torch, a shelter and more; and hold the dark back when
the **Ash Wolves**, **Ember Imps** and the **Night Stalker** come hunting —
especially when an **Ash Storm** rolls in.

## How to play

- **Move:** WASD or arrow keys. **Aim:** mouse. **Attack:** click.
- **Gather:** hold **E** near a pine, shard, bush or vent (faster with the Stone Axe).
- **Dodge roll:** **Space** — brief invulnerability, good for slipping a wolf's bite or an imp's coal.
- **Craft:** keys **1–7** (or open the panel with **C**): Campfire, Wooden Spear, Stone Axe, Torch, Shelter, Berry Stew, Ember Charm.
- **Eat a berry:** **Q** (+14 hunger, +4 health).
- **Bestiary:** **H**. **Pause:** **P**. **Mute:** **M**. **Restart:** **R** after the run ends.

## The three biomes

| Biome | Look | Resources | Threats |
| ----- | ---- | --------- | ------- |
| Ashwood Forest | charred pines, berry thickets | wood, berries | Ash Wolves at dusk |
| Ember Shore | black sand, hissing vents | ember shards, stone | Ember Imps |
| Obsidian Ridge | glass-sharp stone, cold wind | stone, ember | Ash Wolves, Night Stalker |

## The systems

- **Day / night cycle** — 120-second days. Day is for gathering; dusk warns you; night sends a wave scaled to the night number; dawn burns the Stalker away and counts a survived night.
- **Health / hunger / warmth** — hunger always drains; warmth drains at night and in storms, and regens by firelight. At zero hunger you starve; at zero warmth you freeze.
- **Gathering → crafting → danger** — every recipe answers a threat: the campfire's light is a wall the Stalker will not cross, the spear doubles your damage, the torch halves the cold, the shelter lets you mend wounds through a storm, the charm thins the wolf pack.
- **Night waves** — night 1 is a warning (2 wolves, 1 imp); night 7 is a siege (7 wolves, 5 imps, 3 stalkers).
- **Ash Storms** — from day 3, storms roll in without warning: warmth drains fast, visibility drops. Shelter or fire is the only answer.
- **Objectives** — an 8-step milestone chain (gather, craft, slay, survive) with small rewards, plus a bestiary of all four threats and a survivor's log.
- **Win:** survive all 7 nights. **Lose:** health reaches zero.

## The seven craftables

| # | Recipe | Cost | What it does |
| - | ------ | ---- | ------------ |
| 1 | Campfire | 5 wood + 3 stone | Warmth + light radius 190; the Stalker will not enter its glow |
| 2 | Wooden Spear | 3 wood + 1 stone | Damage 1 → 2, range 72 → 96 |
| 3 | Stone Axe | 2 wood + 2 stone | Gather time 0.65s → 0.38s |
| 4 | Torch | 1 wood + 1 ember | Carried light; warmth drain halved at night |
| 5 | Shelter | 8 wood + 4 stone | Heal 2 hp/s inside; blocks Ash Storm drain |
| 6 | Berry Stew | 3 berry + 1 ember | Eaten at once: +45 hunger, +18 health |
| 7 | Ember Charm | 3 ember + 2 stone | Wolves approach 35% slower and break off sooner |

## The four threats

- **Ash Wolf** — pack hunter of the Ridge. Hunts in threes; will not step into campfire light.
- **Ember Imp** — lobs burning coals from range; drops the ember shards every good recipe needs.
- **Night Stalker** — night-only apex shadow. Fastest thing on the isle; fears firelight; burns away at dawn.
- **Ash Storm** — a weather event, not a creature: drains warmth, kills visibility, arrives from day 3.

## Play it

Open `game/index.html` in desktop Chrome (or serve `game/` with any static
server). No network, no build step, no libraries — vanilla JS + canvas +
WebAudio synth. Screenshots: `?scene=cover|day|craft|night` stages a real
mid-game frame for capture.

## Source layout

| File | One job |
| ---- | ------- |
| `game/src/config.js` | tuning, biomes, creatures, recipes, tips |
| `game/src/rng.js` | seeded RNG + value noise (same seed, same isle) |
| `game/src/world.js` | island generation, day clock, weather, warmth/light |
| `game/src/creatures.js` | the four threats' AI, damage, drops |
| `game/src/player.js` | movement, roll, gathering, meters, eating |
| `game/src/crafting.js` | the seven recipes |
| `game/src/combat.js` | projectiles, particles, floating numbers, ambient ash |
| `game/src/waves.js` | the night wave director |
| `game/src/weather.js` | Ash Storm forecast, severity, streaks |
| `game/src/bestiary.js` | creature lore + how to beat each one |
| `game/src/logbook.js` | survivor's log, journal lines, tips |
| `game/src/objectives.js` | 8-step milestone chain + rewards |
| `game/src/render.js` | drawing the isle, entities, firelight |
| `game/src/hud.js` | meters, inventory, craft panel, screens |
| `game/src/minimap.js` | the isle at a glance |
| `game/src/scenes.js` | staged screenshot scenes (real play, autopilot) |
| `game/src/save.js` | best-run record (localStorage, guarded) |
| `game/src/audio.js` | synthesized SFX (WebAudio, no files) |
| `game/src/input.js` | keyboard + mouse state |
| `game/src/game.js` | state, stepping, camera, win/lose |
| `game/src/main.js` | bootstrap, loop, hotkeys |
| `main.ts` | the entry program (copies game/ + screenshots/, writes dossier.json) |

Built for the [make.fun best survival game bounty](https://make.fun/bounty/best-survival-game-20261130-2200) by [@triferbrian](https://make.fun/bounty/best-survival-game-20261130-2200). Original game, art, sounds and names — no commercial game copied.
