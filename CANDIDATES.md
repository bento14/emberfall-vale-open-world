# Emberfall Vale — 3x analysis before build (2026-12-24)

Fee evidence: download-kit `fee=null`; kit CLI `fee show` -> HTTP 404
`no_entry_fee` "sets no entry fee: it is free to enter". Prize $175, top 50
(1st $35 ... 33rd-50th $1). Blind rounds, 4 rounds, deadline 2026-12-27
00:00 UTC. Max 10 submissions/UTC day, 20 total; latest counts.

## Analysis 1 — criteria / judge scoring (RULES.txt, read fully)
Judge sees ONLY: one contact sheet (cover screenshot large <=768x480, others
small beneath) + a short source outline (file paths, sizes, first
declarations), 1,536 tokens/entry. It never runs the game.
Criteria, most important first:
1. Complete open world shown in screenshots: map, character, route,
   landmarks, task, world crossable on foot or by vehicle. Non-playable loses.
2. Fun/depth: navigation, discovery, systems rewarding route choice.
3. Feel/polish: movement weight, camera framing distance, landmarks pull.
4. Look/originality: horizon + landmarks, readable terrain, map matches
   world, style holds at distance; no copied commercial names/art.
5. Structure: source split into files with one clear job, named for it.
Gate (valid 1/0): game_files caps, references all local/data:, 3-4
screenshots <=256KiB, long side <=1280, short >=480, dossier byte-identical
to buildDossier output, vendor/makefun-game.ts unchanged, LICENSE OSI,
static game/index.html, no network, keyboard+mouse desktop Chrome.
Transcript gate: session in window (opened 2026-12-24T00:00Z), >=30%
authored, <=40% unwritten, >=5 turns, entrypoint revised >=2 writes,
repo created after opening, README 3 live badges, About website+makefun.

## Analysis 2 — concepts compared (winning pattern / differentiation)
Most entries will be: (a) flat top-down walk-around with dots, (b) pseudo-3D
city block, (c) island with a boat. Weaknesses: cover shows empty terrain,
no route/task/vehicle visible at once, minimap absent or tiny, landmarks
unlabelled, source one giant file.
- A. Saltwind Archipelago courier (islands+boat): pretty, but water reads
  empty shrunk; route across water hard to show; foot traversal weak.
- B. Emberfall Vale courier (CHOSEN): one dense valley — harbor town,
  pinewood, crystal lake, sunfield farms, old ruins, ember peak volcano,
  lighthouse point; road + river + bridges; walk, sprint, drive a
  steam-cart, sail a skiff; 6-delivery quest chain with route line,
  named landmark labels, big minimap matching world, day cycle, NPCs,
  coins/secrets. Every criterion-1 element fits ONE cover frame.
- C. Sky-island glider: striking horizon, but "crossed on foot or vehicle"
  and map/route readability suffer; fall physics eats build time.
Differentiation: cover screenshot is a composed proof — character large,
cart beside her with "E Drive" prompt, dotted gold route to a beacon,
quest card, minimap with route+landmarks, labelled volcano/lighthouse/
town in frame. Other shots: driving, full map overlay, night delivery.

## Analysis 3 — build weaknesses + mitigation
- Shrunk contact sheet illegible -> huge HUD type, thick outlines, labels
  with dark pills, cover at 1280x800, saturated district colours.
- Empty world feel -> ~900 props (trees, houses, stalls, rocks, lamps,
  fences, crops, boats), NPC wanderers, birds, particles, shadows.
- Outline looks thin -> 7 source files, one job each, descriptive function
  names (drawMinimapWithRoute, updateVehiclePhysics, ...).
- Gate failures -> no external refs at all, screenshots JPEG <=256KiB,
  main.ts hand-written, vendor copied byte-identical (sha verified).
- Playability doubt -> real systems: collision (water/buildings), stamina,
  vehicle physics with drift, quest chain with timer/score/win screen,
  pause/restart, mouse click-to-set waypoint, WebAudio chimes.
Skill: game-development (state machine, fixed-step loop, input actions,
60fps budget, AABB/circle collision) + eval-frameworks (judge-perspective
rubric slices checked per screenshot before submit).
