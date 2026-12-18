# 3D Toy Box

Interactive Three.js toys (CDN import map, no build, all procedural) plus online multiplayer party games for up to 14 players (party royale rounds: up to 32). One Node server hosts everything: static toys, and the websocket room relay.

## Run locally

From the repo root (one server for Render Studio + toys + rooms):

```sh
npm run setup   # first time: installs both folders
npm start       # http://localhost:5066/ (studio) and http://localhost:5066/3d-toys/ (toys)
npm test        # pool, Break Builder, party royale and relay tests (node --test)
npm run capacity-test  # relay load at 14 / 24 / 32 / 40 / 50 players (party royale); add --game=<room game> for a relay-run classic game
```

Toys alone: `npm run toys` from the root serves only the toy box on http://localhost:5055/3d-toys/.

Both servers serve every toy under `/3d-toys/`, the room relay socket at `/3d-toys/rooms`, and `/health` for uptime checks. Friends on the same network can join via `http://<your-ip>:<port>/3d-toys/`. Needs Node >= 22.

## Deploy on Render

1. Render Dashboard > New > Blueprint > pick this repo. Root `render.yaml` defines one free web service.
2. Build: `npm ci` (npm workspaces install both folders). Start: `npm start`. Render injects `PORT`; health check hits `/health`.
3. Open `https://<service>.onrender.com/3d-toys/` for toys, `/` for Render Studio. Invite links in the lobby use that public URL.

Notes:

- Keep it at one instance: rooms live in server memory.
- Free tier sleeps after 15 min idle; the first visit wakes it (~30-60 s).
- Toys load three.js from `cdn.jsdelivr.net`; networks that block that CDN will show blank toys.

## 3D toys

- `src/features/toy-box/`: one project. `index.html` = gallery (All / Single player / Multiplayer filter; Multiplayer adds genre chips: turn-based, party royale, last one standing, bluff & bid, battle, racing & sports, party, creative, from each toy's `genre` in `common/toy-list.ts`) + full-screen viewer with prev/next/dropdown nav (`#toy-name` deep links, `[` / `]` keys). Toy metadata in `common/toy-list.ts`. Each toy folder below lives inside it and still opens standalone.
- `pelican-on-bicycle/`: pelican rides a bike over hills; WASD, bell, fish pickups.
- `horse-race-track/`: 2-lap horse derby with betting, cheering, multi-camera.
- `tiny-planet-world/`: walkable mini planet with day/night, villages, boats, tree planting.
- `voxel-sandbox/`: Minecraft-style builder with TNT chain explosions, undo, save/load, night bloom.
- `galaxy-generator/`: GPU spiral galaxy with sliders, mouse gravity warp, Big Bang replay, black hole disk.
- `rubiks-cube/`: playable 2×2 to 5×5 twisty cube: drag turns, notation keys, timer, undo, rewind solve.
- `lawn-mower-stripes/`: ride-on mower cutting 175k-blade shader grass, real lawn stripes via cut/lean data texture.
- `aquarium-boids/`: fish tank with boid schools, caustics floor, feeding, glass tapping, inflating pufferfish.
- `domino-chain/`: draw domino paths, custom hinge physics topple chains with clack audio, presets incl. growing dominoes.
- `solar-system-orrery/`: real present-day planet positions, procedural textures, comet, belt, click-to-fly, time scrubbing.
- `infinite-terrain-flyover/`: endless chunked low-poly terrain, arcade flight, rings, contrails, crash + time-of-day skies.
- `cozy-room-diorama/`: isometric bedroom, lo-fi radio, rain window via stencil portal, day/night, wandering cat that naps and purrs.
- `marble-run/`: Rapier physics marble machine: screw lift, banked helix, vortex funnel, xylophone steps with notes, ride-along cam.
- `snow-globe/`: shakeable transmissive globe, inertial settling snow, tiny village, glitter + blizzard modes, music box.
- `stormy-sea-sailboat/`: Gerstner ocean shader, buoyant sailboat, calm-to-storm slider, rain, lightning + thunder, lighthouse, gulls.
- `fireworks-show/`: click-to-launch fireworks, 10 shell types, afterimage trails, bloom, lake reflection, distance-delayed booms.
- `desk-toys-newton-cradle/`: Newton's cradle (drag balls, pull 1/2/3, both sides) + pendulum wave machine with speed slider and top view.
- `lava-lamp/`: raymarched metaball wax in a lathe bottle, heat/buoyancy blob sim, 5 color sets, tap glass, cold-start warm-up.
- `cloth-flag/`: verlet cloth flag with per-triangle wind, grab/tear/paint modes, 6 designs, half-mast, cut rope, wind-swayed instanced grass.
- `roller-coaster/`: editable spline coaster: transported + banked frames, energy speed profile, G-force stats, POV/chase cams, 3 presets, drag-to-edit orbs, riders with arms up.
- `harbor-town-builder/`: Townscaper-like click-to-stack harbor houses: auto windows/doors/flower boxes/gable roofs, merged column meshes, foam-ring water shader from occupancy texture, generate island, day/golden/night.
- `drift-kart-racing/`: arcade kart racer: procedural star-shaped circuit, grip/handbrake drift model, AI with curvature speed limits, laps + positions, skid ring buffer, smoke, boost pads, minimap, 3 cams, touch buttons.
- `black-hole-lensing/`: full-screen geodesic raymarch (rs=1), thin turbulent Keplerian disk with Doppler + gravitational shift, photon ring, procedural stars/nebula, bloom, film vs realistic, lensing toggle.
- `jelly-playground/`: verlet soft bodies (edge + radial springs, volume pressure), OBB/peg colliders, spatial-hash body contacts, grab-to-stretch, transmissive jelly material, blinking eyes, boing audio.
- `synthwave-night-drive/`: endless synthwave drive with traffic near-miss scoring, procedural music, bloom + CRT pass
- `bonsai-garden/`: Bonsai Bench: procedural bonsai (maple / cherry / pine), click-to-prune with tumbling cut branches, season scrub with falling leaves, petals and snow, wind sway.
- `eight-ball-pool/`: Back Room 8-Ball: real-physics pool (pockets + jaws, spin, 240 Hz), full 8-ball rules, practice or Easy / Pro bot that simulates its shots; ES modules + module worker, tests via `node --test eight-ball-pool/`.
- `physics-portfolio-builder/`: Break Builder: no-code portfolio where each project is a ball, marble or domino in a baked physics break (custom rolling-ball engine + Rapier in a module worker); scroll plays the break, settled scene is the nav; Export zip = static no-build site. Old Vite history in tedwin-Main/physics-portfolio-builder.

## Multiplayer

Rooms via `src/features/multiplayer-rooms/room-relay.ts` (4-letter code, share `?room=CODE`, server-authoritative: every multiplayer game runs on the relay, the lobby host only starts and stops it). Open two tabs to test. Game data rides short text frames (`common/relay-wire.ts`: `>to|sticky|json` up, `<from|json` down): the relay reads only the header and forwards the payload bytes untouched, one shared buffer per fan-out, so a peer cannot spoof `from`. Party royale rounds run on the relay itself (`multiplayer-rooms/hosted-games.ts` > `party-royale/party-server-host.ts`): the relay is peer `SERVER_PEER` (0), so every player is one hop from the host.

- `wheres-waldo-game/`: Waldo Hunt, online Where's Waldo for 2-14 with bots: race (best of 5) or hide & seek in seeded Malaysian crowds, decoys ramp each round; server-validated clicks (`waldo-rounds.ts` on the relay via `waldo-server-host.ts`; the page asks `hello` for the round on screen). Single 2D-canvas page (old React app history in tedwin-Main/wheres-waldo-game).
- `bumper-sumo-arena/`: online bumper-car sumo on a shrinking ring, start slots shuffled each round: the relay runs the 60 Hz sim (`sumo-sim.ts`), every page is a predicted guest, bots, touch stick
- `tank-battle-maze/`: online 14-tank deathmatch: seeded maze (backtracker + loops, merged wall boxes, occupancy LOS grid), ricochet shells, crates, BFS bots that lead + dodge, kill feed, minimap, twin touch sticks
- `paint-territory/`: online turf painting: 48x48 owner grid as premultiplied DataTexture + wobbly-edge floor shader, delta + 2 s keyframe sync, relay-run (`turf-sim.ts`), paint bombs, terrain-dependent speed, mirrored seeded pillars, bots seeking unclaimed/enemy turf
- `kart-race-online/`: Online 14-kart race: drift physics with mini-turbo on release, item boxes by place (leader mostly bananas, back markers mostly boosts; boost, banana, homing shell), seeded circuits, random grid each race, 3 laps, live positions.
- `mini-golf-party/`: Turn-based online mini golf for up to 14: putts rotate in honor order (hole 1 drawn by lot, holed balls skipped), shot clock (lobby setting, timeout = +1 stroke and a weak putt is played for you), resting balls can be knocked (only the putter pays water penalties), drag-back putting, 6-stroke cap (not holed scores 7), 6 holes, par 19 tuned to bot play (bumpers, windmills, slopes, water, sand), simulation-planning bots, scorecard.
- `hex-drop-survival/`: Online last-one-standing for up to 14: three hex floors where touched tiles drop, jump gaps, bots that hunt solid ground, 3 rounds of points.
- `voxel-build-together/`: Co-op voxel builder for up to 14: live cursors with names (peer to peer), server-ordered edits (`build-server-host.ts` applies them in arrival order and decides builder credit; the plate survives the lobby host leaving), 16-color palette, undo, save/load in browser, auto-building attract mode.
- `light-cycle-arena/`: Online light-cycle battle for up to 14: grid-exact trails, boost energy, flood-fill bots, bloom neon, minimap, 5 rounds.
- `bomb-tag-arena/`: Online hot-potato tag for up to 14: bombs pass on contact with no tag-backs, dash, blast knockback, chase/flee bots, waves until one survives.
- `rocket-ball-soccer/`: Online car soccer, Blue vs Orange up to 7v7 with bots (a leaver's car goes to a bot); the floor curves up into every wall through a quarter-circle ramp so cars drive up walls and corners (gravity pulls along the surface, too slow on a steep wall drops off, airborne cars land on any surface, the ball rolls up the same ramps; goal mouths cut the end-wall ramp); boost (reset to a third each kickoff), ball cam, goal confetti, sudden death.
- `snowball-fight-arena/`: Online FFA snowball fight up to 14 with bots; lob over forts that crumble and regrow, freeze rivals, 2-minute match.
- `musical-chairs-party/`: Online musical chairs up to 14 with bots; procedural disco loop, beat-synced floor, random chair pop-ups, shove dash, ghosts spectate.
- `lava-rise-climb/`: Online lava-climb race up to 14 with bots; seeded spiral tower, moving platforms, double jump, head stomps (bounce you up, daze the victim), height meter; climbers still up when the crown is taken rank by height.
- `king-of-the-hill/`: Crown Keep, online king of the hill up to 14 with bots; random first hilltop; crown ring hops between 7 hilltops with a ghost-ring warning, ring sized to hold only half the knights (grows and shrinks with the room), everyone inside shares 1 pt/s, shove-dash knockback + stun, fall off the island and respawn at the edge.
- `pirate-cannon-clash/`: Cannon Cove, online pirate ship battle up to 14 with bots; sails + helm on a rolling wave sea, port/starboard 3-ball broadsides with arcing shot, 9 palm islands for cover, repair barrels, sink feed + minimap, first to 8 sinks.
- `penguin-curling/`: Penguin Curling, turn-based online curling up to 14 with bots; one throw each per round in order (leader first, last place holds the hammer), 10 s shot clock, stopped penguins stay as stones to guard or take out, hog line, ping-pong charge meter, belly-slide with sweep (less friction) + lean (curl), elastic penguin knocks, lake past the back line, house moves each round, rings 5/3/2/1 + closest-to-fish bonus, 8 rounds (3 in a full room).
- `sheepdog-rush/`: Sheepdog Rush, online herding up to 14 with bots; boids flock (flee dogs, separation, cohesion, graze-wander), one pen per dog with gates cut in the ring fence, bark impulse ring, golden sheep worth 3, bots circle behind a sheep and walk it in, first to 30.
- `balloon-battle/`: Balloon Battle, online balloon pop up to 14 with bots; stick sets heading with capped turn rate, lance-tip vs tail hit test, dash, 3 balloons + floating spare bundles (max 5), ghost respawn, confetti pops + pop feed, carousel + pillars, first to 20 pops.
- `sprout-skyhop/`: Sprout Skyhop, original third-person 3D platformer: Pip the seed sprite runs, hops, air-hops and leaf-twirls (cracks seed crates, bumps thornbugs, floats a little) over 3 handmade low-poly courses (`skyhop-levels.ts`: Clover Steps, Mushroom Hollow, Cloudreach Spires) with movers, bounce blooms, glimmers, bloom-post checkpoints, fall respawn and a sky-arch finish; best times in localStorage; keyboard, mouse drag camera, touch stick + HOP + twirl. Solo runs need no server; Race mode is relay-run (`skyhop-sim.ts`, room game `sprout-skyhop`): everyone races the host's course on their own copy (crates and glimmers are per runner, others show as ghosts), the server ranks arch times then course progress (`skyhop-race.ts`), 30 s grace after the first finisher, 5 min cap.

Classic games the relay runs (`multiplayer-rooms/hosted-games.ts` > `common/server-run/sim-server-host.ts`): Kart Party, Turbo Ball, Bumper Sumo, Hot Potato, Crown Keep, Chair Scramble, Balloon Battle, Sheepdog Rush, Snowball Brawl, Tank Brawl, Cannon Cove, Hex Drop, Splat Turf, Penguin Curling, Mini Golf, Light Cycles, Floor Is Lava, Sprout Skyhop. One hop from every player, no host tab to stall the room, no host advantage. Each game keeps its rules in a render-free `<game>-sim.ts` next to its page; the page runs that sim for attract mode and for predicting the player's own piece, and mirrors the server's snapshots in a match.

- Input: every tick up to 14 guests, every 2 ticks above (`inputEvery` in `common/server-run/relay-budget.ts`), numbered; latest input wins on the server. Button presses ride as counters, so a lost packet never loses a press.
- Snapshots: JSON, fastest of 60 / 30 / 20 / 15 Hz inside the relay budgets (`snapEvery`: 400 KB/s egress, 960 frames/s), from the running average frame size. Slow fields (scores, lap, items, pickups, barrels, crates, fort hp, maze / arena seed) ride only when they change, with a full copy every 15 snapshots and on roster change (`common/server-run/changed-only.ts`). Hex Drop sends stepped-on tile indexes plus a full tile string each second; Splat Turf sends paint deltas plus a full grid string every 2 s.
- Confirm metric: each snapshot carries `A = [id, seq, ...]`, the last input seq applied per human (mod 4096); `?debug` exposes `__serverMatch.stats.confirmMs` (press > server applies > ack back).
- Measured 2026-11-11, relay on a laptop core, 14 humans and no bots, every human steering in circles and pressing its button (`npm run capacity-test -- 12 14 --game=<room game>`), confirm over loopback:

| room game | snapshot | relay CPU incl. sim | relay egress | confirm p50 / p95 |
|---|---|---|---|---|
| kart-party | 788 B @ 30 Hz | 55 ms/s | 323 KB/s | 13.5 / 19.3 ms |
| turbo-ball | 885 B @ 30 Hz | 65 ms/s | 362 KB/s | 13.3 / 19.8 ms |
| bumper-sumo | 862 B @ 30 Hz | 59 ms/s | 308 KB/s | 12.9 / 19.3 ms |
| hot-potato | 764 B @ 30 Hz | 62 ms/s | 313 KB/s | 13.3 / 19.3 ms |
| crown-keep | 801 B @ 30 Hz | 62 ms/s | 327 KB/s | 13.7 / 19.4 ms |
| chair-scramble | 773 B @ 30 Hz | 61 ms/s | 318 KB/s | 16.0 / 19.1 ms |
| balloon-battle | 744 B @ 30 Hz | 69 ms/s | 306 KB/s | 16.5 / 18.7 ms |
| hex-drop | 766 B @ 30 Hz | 65 ms/s | 313 KB/s | 17.0 / 18.8 ms |
| cannon-cove | 806 B @ 30 Hz | 84 ms/s | 331 KB/s | 17.3 / 18.9 ms |
| splat-turf | 1027 B @ 20 Hz | 63 ms/s | 288 KB/s | 14.1 / 19.6 ms |
| sheepdog-rush | 1250 B @ 20 Hz | 70 ms/s | 343 KB/s | 13.8 / 18.6 ms |
| tank-brawl | 1315 B @ 20 Hz | 73 ms/s | 336 KB/s | 15.2 / 19.1 ms |
| snowball-brawl | 1356 B @ 20 Hz | 76 ms/s | 326 KB/s | 14.0 / 19.3 ms |
| penguin-curling | 553 B @ 30 Hz | 67 ms/s | 227 KB/s | 16.6 / 18.8 ms |
| mini-golf | 518 B @ 30 Hz | 59 ms/s | 218 KB/s | 16.4 / 18.2 ms |
| light-cycles | 634 B @ 30 Hz | 50 ms/s | 260 KB/s | 16.7 / 18.3 ms |
| floor-is-lava | 949 B @ 15-20 Hz (on the egress budget edge) | 53-60 ms/s | 203-287 KB/s | 15.4 / 18.5 ms |

Rooms of up to 6 get 60 Hz even on the heaviest games (6 humans: snowball-brawl 660 B @ 60 Hz, 47 ms/s; tank-brawl 671 B @ 60 Hz, 45 ms/s). The free Render instance has 150 ms/s of CPU, so one full 14-player room fits; a second full room at the same time would lag both. Not yet measured live on Render.

Before 2026-11-11 only Kart Party and Turbo Ball ran on the relay (input 30 Hz, snapshots 20 Hz at every room size); the other eleven ran on the lobby host's tab.

Server-run since 2026-11-11 (no game runs on a browser tab any more):

- Floor Is Lava (`lava-sim.ts`): the server runs every jumper from input (`{ x, z, j }`, jump as a press counter) and draws the tower seed; each tab predicts its own jumper (`common/own-prediction.ts`) and keeps its height local (adopts the server's height only when > 2.5 m off, or after 0.4 s standing on a different platform than the server says), so jumps never dip while the server catches up.
- Light Cycles (`light-cycles-sim.ts`): turns ride as a turn count plus the turn queue on keypress and every tick; the server keeps the grid, each tab predicts its own cycle.
- Penguin Curling (`penguin-sim.ts`) and Mini Golf (`mini-golf-sim.ts`, shots `{ shot: [angle, power], q }` once per putt; bot shot search spread over ticks): the turn order, shot clock and physics run on the server.
- Block Party (`build-server-host.ts`) and Waldo Hunt (`waldo-server-host.ts`) have their own small hosts (not the 60 Hz sim).
- Full 14-bot matches on the server: lava 1.08 ms CPU per sim-second (746 B average snapshot), golf 1.81 ms (452 B), light cycles 0.88 ms (630 B).

Real-time arenas (balloon, bomb tag, bumper sumo, hex drop, king of the hill, lava rise, light cycles, paint, pirates, sheepdog pens, snowball) shuffle start slots with `common/seat-shuffle.ts`, so join order (host first) never fixes who starts beside whom.

Turn-based and secret-pick games below run on the relay (`common/server-run/turn-server-host.ts`, 10 Hz, rules in each game's `<game>-rules.ts`) and pages sync through `common/turn-sync.ts`: secret picks, bids, guesses and steps stay inside the server game until the reveal, and the server draws the seed itself (a seed from a tab could leak hidden dice and tiles). The server sends the whole public state only when it changes (versioned, sticky so late joiners get it), every tab, lobby host included, sends numbered actions, and closing the lobby host's tab no longer pauses the match. Nothing moves between updates, so lag only delays a turn instead of making it jitter.

- `bank-or-bust/`: Bank or Bust, push-your-luck dice up to 14 with bots; one shared 2-dice roll per beat, pot grows for everyone still in, bank (button / Space) to keep it; a single 1 busts the round, snake eyes wipe the total, doubles count twice, first roll of a round is safe, bank grace for lag; tumbling 3D dice, pawns sit when banked and tip when bust, coin stacks.
- `fence-fields/`: Fence Fields, dots and boxes up to 14 with bots on a 3D meadow; board size scales with player count (or host pick), one fence per turn, closing a pen claims it (owner-colored tile + grazing sheep) and keeps the turn, turn clock (timeout builds a random fence), bots take free pens, avoid third sides, then give away the shortest chain.
- `treasure-auction/`: Treasure Auction, sealed-bid auction up to 14 with bots; every lot everyone bids in secret, treasure goes to the highest bid nobody matched (ties cancel), a cursed idol makes everyone pay their bid and sticks the lowest bidder with it; 40 coins each, score = coins + loot, 6/8/10 lots.
- `jar-guess/`: Jar Guess, candy-jar estimation up to 14 with bots; seeded jar / tube / fishbowl / box packed bottom-up (every tab builds the same jar), drag to turn it, secret guesses, closest 5 / 3 / 2, within 10% = 1, exact +3, jars fill up each round.
- `gem-diggers/`: Gem Diggers, turn-based digging up to 14 with bots (random first digger) on a seeded 8-12 square meadow; gem +3 and dig again, bomb −2, empty tiles show adjacent bomb and gem counts and flood open, turn clock (timeout digs a random tile), bots read the numbers.
- `lucky-low/`: Lucky Low, bluffing numbers up to 14 with bots; secret picks from 1 to players+3 (6-16), the lowest number nobody else picked wins and scores its own value, tokens drop on numbered pillars in order on the reveal.
- `picnic-dash/`: Picnic Dash, simultaneous-turn grid race up to 14 with bots; each turn everyone picks a step in secret and all critters hop at once, same square or swapping = both bounce, walking into a stander bounces, apples 1 / watermelons 3, trees never cut the meadow apart, 15/20/30 turns.
- `pair-pond/`: Pair Pond, memory (Concentration) up to 14 with bots (random first flipper); 6 + players pairs of critters under lily pads, flip two per turn, a match keeps the pair and goes again, a miss flips back; faces stay on the server until a pad is up, 10 s turn clock (timeout flips a random free pad), bots remember each seen pad with their skill as the odds.
- `bridge-isles/`: Bridge Isles, team connection (Hex) up to 14 with bots; teams by lot (sizes differ by at most one), Coral joins top-bottom, Lagoon left-right on a 7/9/11 rhombus of hex shallows; teams alternate one stone each and teammates rotate, so 4v3 gets equal moves per team; pie-rule swap after the opening stone, random opening team then alternating, best of 1/3/5, turn clock (timeout drops on a random free cell), bots pick the stone that most shortens their path versus the other team's.
- `fib-dice/`: Fib Dice, bluffing dice (Liar's dice) up to 14 with bots; 5 dice each up to 6 players, 4 up to 10, 3 beyond; stars (1) are wild, bids name a count and a face 2-6 and must rise, "Fib!" lifts every cup and whoever was wrong loses one die, the loser opens the next round; cups stay on the server and each seat gets only its own dice as a private view (`g: 'Y'`); challenge cap 10/15/25 ends the match (most dice wins), turn clock bids the minimum raise, bots weigh binomial odds from their own cup.
- `basket-draft/`: Basket Draft, card drafting up to 14 with bots; hands of 8/7/6 (up to 4/8/14 players) dealt from a fresh picnic deck each of 3 rounds, everyone keeps one card in secret and all reveal together, the rest pass left (rounds 1 and 3) or right; 🍎 1, 🥧 pair 5, 🥪 three 10, 🐜 −2 unless a blanket covers it, a spare blanket 1, 🧀 most at the end +6 and second +3 (ties split); hands stay on the server and each seat gets only its own as a private view (`g: 'Y'`), pick clock takes a random card, late joiners sit in at the next deal, bots take the greedy best card as often as their skill allows.
- `fog-fleet/`: Fog Fleet, hidden fleets (Battleship, salvo variant) up to 14 with bots on one shared night sea, 8 + players/2 a side (9×9 to 15×15); the server places every fleet (3/2/2 up to 8 players, 3/2 beyond) and each seat gets only its own boats as a private view (`g: 'Y'`); each round everyone secretly aims one shot per boat afloat (a sunk fleet keeps one ghost shot), never at their own boats, then all shells land at once: hit +1 for each shooter on the cell, sink +2, still afloat at the end +5; last fleet afloat or the round cap (20/30/40) ends it, aim clock fills unset shots at random, late joiners launch a fleet on open water, bots aim with a hunt/target heat map.
- `siege-hills/`: Siege Hills, turn-based catapult artillery up to 14 with bots; side-on heightmap strip, drag-back slingshot aim with arc preview (no wind) or arrow keys, random wind per turn, the server simulates each shot and every tab replays its arc, craters carve the ground, blast falloff + direct-hit bonus + fall damage, tide rises each lap late in a round, survive +3 / knockout +1 over 1-5 rounds.

## Party royale

Obstacle-show genre (gallery chip 🫘 Party royale): bean races, survival, logic, hunt and team rounds with eliminations, up to 32 beans per room. Original rounds and art; only the generic mechanics (fake doors, sweeping bars, memory tiles, tail tag) follow the genre.

- `bean-royale-show/`: full show. `common/party-royale/show-director.ts` opens with a race (70% go through), then survival / logic / hunt / team rounds (55%), then a final once 6 or fewer remain (or at round 5). A final with several survivors replays a final until one bean is crowned.
- Rounds, each also its own page: `gate-gamble/` (doors), `spinner-gauntlet/` (sweepers, hammers, discs, rams), `ghost-tiles/` (hidden safe path), `tilt-bridges/` (crowd-weighted seesaws), `boulder-hill/` (boulders + rising goo), `sweep-bar/` (jump the low bar, dive the high one), `wall-rush/` (sliding walls with gaps), `cannon-rain/` (rim cannons), `pattern-panic/` (memorise symbols), `tail-snatch/` (steal tails), `egg-haul/` (2-4 teams, nests), `crown-summit/` (final, grab the crown). `hex-drop-survival/` sits in the same chip.
- Engine (`common/party-royale/`, pure JS, node-testable): `course-colliders.ts` (boxes with yaw + tilt, cylinders, balls; obstacles move as pure functions of the round clock), `bean-physics.ts` (run, jump with coyote + buffer, dive under high bars, stumble, platform carry, slopes, knock tags), `round-sim.ts` (60 Hz rounds, qualify / eliminate, grabs, checkpoints), `bean-bots.ts` + per-round bot hooks, `rounds/*.ts`.
- Netcode: the relay runs every party round (`party-server-host.ts`, same match flow and 60 Hz fixed-step sim as the old browser host); every browser, lobby host included, is a predicted guest one hop away. The lobby host sends `run` / `stop`; a late joiner gets the sticky round frame; a player who leaves is knocked out and the match keeps running. Guests send tick-numbered inputs (every tick up to 14 guests, every 2 ticks above); the server plays them through a jitter queue (drains standing lag after bursts) and acks the last one in each snapshot. Guests rebuild their own bean from the server copy and replay unacked inputs against obstacles at the matching ticks, so a jump timed on screen lands on the server too. Round state that is not a pure function of time (gates, tiles, plank tilt, tails, eggs, crown) rides in the snapshot.
- Snapshots: binary codec v4 (`round-snapshot.ts`), same rounding as the JSON rows. Key frames (every 0.5 s and at round start): rows in the shared roster order (ids implied), ack as 16 bits, one byte each for ground index / mode timer / slow / round extra (22 B per bean worst case), columns at their base value skipped. Between them, delta frames: per row a changed-column mask plus zigzag varints against the previous frame, and only the meta fields that changed. The relay delivers every frame to every guest in order, so deltas chain; a reader that joins late or loses its base waits for the next key frame. A 32-bean frame averages 150-260 B (key frames ~700). Rate: fastest of 60 / 30 / 20 / 15 Hz inside two free-tier budgets (`snapEvery`, running average frame size): relay egress 400 KB/s, relay frames 960/s.
- Latency, live on Render SG from KL (`?debug` exposes `__party.game.guest.stats.confirmMs`; confirm loop = press > server applies > ack back):
  - Browser host over the relay (before 2026-11-06): p50 97-107 ms, two hops.
  - Server-run rounds (2026-11-06, ping 26-28 ms): p50 56-64 / p95 76-93 ms at 14 and 32 beans; relay echo 34-38 ms.
  - Same build on a noisier link (ping avg 36-44 ms): echo 43-52, confirm p50 65-90 ms. Confirm tracks echo + 22-30 ms.
  - Input timing (2026-11-06, ping 14 ms, `e76cbbb`): browser and server tick on an exact 1/60 s grid (setTimeout chain, not setInterval). Twice a second the server tells each guest how early its inputs land before the next tick (`{ g: 'lead' }`), and the guest shifts its tick phase so the latest 5% land ~3 ms early (`leadShiftMs`). The jitter queue drains standing extra inputs in 0.2 s windows. Live, Node guests on a 60 Hz grid: 3 guests confirm p50 24-31 ms (lead off 24-50, depending on random phase); 14 guests p50 30 / p95 69 ms vs 35 / 87, server queue wait p50 7 vs 14 ms. Headless browsers here use software GL, so their tick clock is too jittery to show it (confirm 40-44 ms at echo 16-19, unchanged).
- Verified: `round-rules.test.ts` runs every round at 14 and 32 bots (ends, quotas, single final winner, no NaN) plus whole shows to one winner; `hosted-games.test.ts` drives server-run matches through the relay core (lobby-host control, late join, acks, drops, full show); `netplay-latency.test.ts` asserts the confirm loop stays within 2 ticks of the one-hop round trip, and with 5 guests at 125 ms one-way + 40 ms jitter, lag costs ~0.9 of 14 Sweep Bar places (no prediction: ~3.7) and own-bean corrections stay p50 < 0.01 units.

Latency floor, per stage (press on a guest > server applies it > ack back):

| stage | floor | live, 14-32 beans (2026-11-06) |
|---|---|---|
| network | 1 hop × (ping + Render edge-to-instance proxy) | relay echo 34-38 ms (ping 26-28 ms) |
| relay processing | 0 | handler 5-6 ms/s, handler max ≤ 0.42 ms |
| guest input send | every tick (every 2 ticks above 14 guests) | every tick up to 14 humans: confirm p50 64 > 51 ms, p95 117 > 74 ms live at 14 humans |
| server jitter queue | arrival lead (~3 ms with the lead loop; avg 8 ms at random phase); extra depth only from jitter | wait p50 7 ms with lead (14 without), starved 0.9-1.6% of ticks |
| server tick phase | avg 8 ms (60 Hz fixed step, same clock as guests) | same |
| sum | 36 + 8 + 8-17 ≈ 52-61 ms | confirm loop p50 56-64 ms |

- **Floor:** the network term is now one Render hop; the rest is the 60 Hz tick phase and a few ms of input lead. A shorter path needs a server nearer the players, not code.
- **Jitter queue:** its wait is the cost of exact prediction (one input per tick). Skipping same-movement inputs (tried 2026-11-05) cut no confirm time and raised corrections p95 0.16 > 0.26, so it was reverted.
- **2 > 32 player rise:** the server host sends one snapshot per human; the per-room cost on the relay is CPU, measured below.

Seat cap: 32 (`MAX_SEATS` in `multiplayer-rooms/room-relay-core.ts`; classic games keep 14). `npm run capacity-test -- 20 14,24,32` (humans only) and `-- 20 1,14,32 fill` (bots fill to 32), server-run rounds, relay on a laptop core; add `--game=kart-party` (or `turbo-ball`, `bumper-sumo`) to load a classic server-run game instead. `room-relay.ts` corks each socket for one event-loop turn (a burst leaves in one write).

| humans | beans | snapshot | relay CPU incl. sim | relay egress | per guest in | inputs in |
|---|---|---|---|---|---|---|
| 14 | 14 | 107 B @ 60 Hz | 83 ms/s | 91 KB/s | 7 KB/s | 817/s |
| 24 | 24 | 195 B @ 30 Hz | 74 ms/s | 141 KB/s | 6 KB/s | 697/s |
| 32 | 32 | 257 B @ 30 Hz | 75 ms/s | 246 KB/s | 8 KB/s | 947/s |
| 14 | 32 | 217 B @ 60 Hz | 103 ms/s | 182 KB/s | 13 KB/s | 817/s |

- **Codec v4 (2026-11-06):** 32 humans went from 682 B @ 15 Hz to 257 B @ 30 Hz, and 14 humans + bots from 715 B @ 30 Hz to 217 B @ 60 Hz. Snapshot wait drops by half or more; egress is about a third. The frame budget (960/s) now sets the 24-32 player rate.
- **CPU:** live on Render (`/3d-toys/relay-stats`, free limit 150 ms/s): 14 humans + 18 bots at 60 Hz 79-103 ms/s; 32 humans at 30 Hz 79-82 ms/s. Socket frames dominate, not the sim or codec (frame write 7 µs, read 5.5 µs, input handler 1.5 µs), so one full room per free instance.
- **Live latency, v4 (Node guests with the lead loop, ping 14 ms):** 14 guests confirm p50 27.5 / p95 47 ms (v3: 30 / 69); 3 guests p50 26 ms.
- **15 Hz floor:** below it, the snapshot wait would cost more latency than the egress saves.

Raise `MAX_SEATS` or run more rooms only on a paid instance.

## How these were made

Every toy was picked and built by Claude Code in a `/goal /loop` session from the two prompts below (verbatim, typos kept). No per-toy prompt exists.

### Prompt 1: single-player toys

```
/goal /loop create various fancy interactive 3d projects that i usually see in reddit (e.g mini 3d world, horse running around in track, pelican on bicycle) in RANDOM_dump folder. Create till weekly usage runs out
```

### Prompt 2: multiplayer games

```
in the main menu of the 3d toys e.g http://localhost:5055/3d-toys/# > add nav to filter between single or multiplayer > move /Users/sloth/ALL PROJECTS/Wheres_Waldo_Game / into this 3D toys folder and combine with these 3d toys games as well. After the implementation is done for the original planned single player 3D toy games > create on the multiplayer aspect /
/goal use the same concept as the 3d-toys created but just for multiplayer and keep creating until weekly usage runs out
```
