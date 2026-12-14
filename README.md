# Tideglass Harbor — read the thrash

**A complete fishing game: 48 species · 8 fishing spots · 6 rods · 5 lines · 8 baits · market orders · 4 hours of day · 5 weathers.**

[![make.fun bounty](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/rengorengoku-a11y/makefun-fishing-game/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/rengorengoku-a11y/makefun-fishing-game/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)

## The headline mechanic: read the thrash

Most fishing games are a button-mashing contest. Tideglass Harbor is a
reading contest. When a fish is on the line it **telegraphs every surge**:
an arrow flashes the direction it is about to lunge — left, right, or
straight out — a beat before it thrashes. Ease off and steer *with* the
arrow and the tension bleeds away while the fish tires. Haul into the surge
and the tension meter spikes into the red snap zone. Big fish (a 172 cm
Storm Leviathan Pup, the 4-metre Tideglass Whale-Shark) cannot be muscled;
they can only be read. The cover screenshot shows the mechanic mid-fight:
arrow up, line singing, day log counting what the harbour owes you.

## What's in the harbour

- **48 named species** across 5 rarity tiers (16 Common, 14 Uncommon,
  10 Rare, 5 Epic, 3 Legendary), each with its own size range, gold value,
  home spots, favourite hours and weather, preferred bait, fight strength,
  and a drawn look (hue + body shape + pattern) so a Crimson Lionfish never
  looks like a Harbour Sprat.
- **8 fishing spots** — Lantern Pier, Reed Shallows, Deep Channel,
  Lighthouse Rocks, Mangrove Hollow, Storm Reef, Moonlit Lagoon and the
  Sunken Bell Tower — each with its own depth (1–22 m), resident species
  and scenery, unlocked with gold as you progress.
- **A living clock**: dawn, day, dusk and night turn every few casts, and
  clear/breeze/rain/storm/fog weather drifts through, waking different
  fish. Storms wake the monsters; fog wakes the bell tower.
- **Gear that changes the cast**: 6 rods stretch cast power and reel speed,
  5 lines raise the tension ceiling before a snap, 8 baits decide who
  shows up hungry.
- **An economy with a point**: sell the creel, fill rotating market orders
  (catch X of a species, land Rare fish, one fish over 100 cm) for bonuses
  above shelf price, and reinvest in tackle and new water.
- **A collection log** tracking all 48 species with counts, best sizes and
  completion percentage, plus a day log that shows what today was worth.
- **Deterministic per seed**: every bite, size, surge and weather turn
  flows from a seeded RNG (`?seed=` in the URL), so any day replays exactly.
- **Sound composed in code** (WebAudio bleeps: cast pluck, bite blip,
  thrash-read chirp, line snap, harbour-bell landing arpeggio), mutable.
- Progress saves to `localStorage`; screenshot scenes (`?shot=cover|fight|
  log|shop`) render rich deterministic states through the real game code.

## How to play

| Step | Action |
|---|---|
| Cast | Hold **SPACE** or mouse to charge, release in the gold zone. Long casts reach deep, heavy fish. |
| Strike | Watch the bobber; when **BITE!** flashes, press SPACE/click fast. |
| Fight | **↑/W** haul (calm water only) · **↓/S** ease · **←/→** steer with the thrash arrow. |
| Spots | **1–8** travel/unlock spots. |
| Screens | **L** collection log · **B** tackle shop & market · **S** sell creel (in shop) · **H** help · **M** mute · **Esc** close. |

Mouse works throughout: hold/release to cast, click to strike, click shop
rows to buy/equip/travel, click spot pips to move.

## Run it

```bash
node serve.ts            # static server, then open the printed address
# or any static server over game/, e.g. python3 -m http.server -d game
node main.ts             # hand-in: copies game/ + screenshots/ to /output,
                         # writes dossier.json (MAKEFUN_OUTPUT_DIR overrides)
node tests/run-tests.mjs # 14 balance/correctness tests, no dependencies
```

Requires Node 22.18+ for `main.ts`/`serve.ts`; the game itself is static
files with no network requests and no build step.

## Source layout (one job per file)

| File | Job |
|---|---|
| `game/src/species-catalog.js` | The 48 fish: rarity, size, value, habitat, drawn look |
| `game/src/spots-and-weather.js` | 8 spots, 4 hours, 5 weathers and their bite effects |
| `game/src/tackle-shop.js` | 6 rods, 5 lines, 8 baits, market-order generation |
| `game/src/cast-and-reel.js` | Catch tables + the read-the-thrash fight math (pure, tested) |
| `game/src/angler-state.js` | Purse, creel, collection log, orders, clock, economy rules |
| `game/src/harbor-art.js` | All painting: sky, water, pier, angler, species-shaped fish |
| `game/src/hud-panels.js` | Top bar, day log, tension meter, log/shop/help screens |
| `game/src/sound.js` | WebAudio bleeps composed in code |
| `game/src/shot-scenes.js` | Deterministic screenshot scenes through the real renderer |
| `game/src/rng.js` | Seeded RNG every roll flows through |
| `game/src/main.js` | Game loop, input, state machine |
| `main.ts` | Hand-in program (copies game/ + screenshots/, writes dossier) |
| `tests/run-tests.mjs` | Catalog/catch-table/fight/economy/determinism/session tests |

## Requirement mapping

| Competition requirement | Where it is met |
|---|---|
| Complete fishing game: water, a line, a fish on the end of it | Cover + fight screenshots; `harbor-art.js` paints water/pier/line, `main.js` runs cast→bite→fight |
| A catch that is counted | Day log panel (landed count, per-fish cm + gold), collection log counts/best sizes |
| A log or shop showing what the day was worth | Day log + market orders in-scene; shop screen with creel value, today's earnings, orders |
| Spots and times that matter | 8 spots with depth/resident species; dawn/day/dusk/night + 5 weathers bend every catch table (`cast-and-reel.js`) |
| Gear that changes the cast | Rod power/reel, line tension ceiling, bait lure (`tackle-shop.js`, applied in fight/cast math) |
| A catch that needs reading, not mashing | Read-the-thrash telegraphs; tests prove mashing snaps big fish while reading lands them |
| Original idea, art, sounds, names | All names, canvas art and WebAudio sounds are original to this repo; no external assets |
| Static files, no network, keyboard + mouse | `game/` is self-contained HTML/JS; every reference is a file inside `game/` |
| `main.ts` at root (Node 22) + `vendor/makefun-game.ts` unchanged | `main.ts` copies `game/` + `screenshots/` to `/output` (or `MAKEFUN_OUTPUT_DIR`) and writes `dossier.json` via `buildDossier` |
| 3–4 real screenshots | `screenshots/1-cover.jpg` … `4-shop.jpg`, rendered by the game's own `?shot=` scenes (see `shots.json`) |
| OSI-approved license | MIT, see `LICENSE` |

## Screenshots

1. **Cover** — dawn at Lantern Pier: a Golden Mahi mid-thrash, arrow up,
   tension climbing, day log and market orders counting the day.
2. **Fight** — Storm Reef at dusk in a storm: a 172 cm Storm Leviathan Pup
   surging right with the line near snap.
3. **Log** — the 48-species collection grid with rarities and best sizes.
4. **Shop** — rods, lines, baits, spots, market orders and the sell-creel
   till: what the day was worth.
