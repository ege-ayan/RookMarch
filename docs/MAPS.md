# Maps: design of the large maps for 12v12

The maps as they stand are in section 3. The rest is the research behind them: the plan for M11 of [PLAN.md](PLAN.md). Section 0 describes the village as of M8. It was Crossroads for a while, and only the tests use it now. The maps of the night, Vauclair Mill, Hollenfels and Saltgrave, are described in sections 0 and 5 of [ZOMBIES.md](ZOMBIES.md). Section 2 was done for 512 x 320 m, and then again for four times that ground: chunks are packed now, at half a byte a block or less.

Written 2026-12-27. Status of every number: **[S]** comes from a source, **[C]** was read from or measured with the code, **[D]** is my own derivation and must be proven by playing. Coordinates are metres from the north-west corner, x east, z south.

## 0. The finding that changes the task

The world is 256 x 256 m, but the fight does not use it. In `packages/shared/src/maps/village.ts` the 17 hotspots lie within 86 x 38 m, the level village is a disc of 78 m, and the two teams start **80 m apart** [C]. About 90 x 50 m of 65,536 m² is in play, some 7%. That is why it feels "far too small and without detail".

So a bigger world alone would add only walking. What is needed is a **fight area about eight times larger, filled with places**, plus a quiet outer ring for tank depots and airfields. Size alone has failed others: DICE admitted "too much overall travel time" and "too many open and flat spaces" in Battlefield 2042 [1], and BattleBit halved a map on which players travelled 500+ m between objectives [2].

## 1. Design rules

### Distances and time

| # | Rule | Number | Why |
|---|---|---|---|
| 1 | Spawn to first shots | **10-15 s** at a sprint | Splash Damage aimed at 8-12 s from spawn to objective for 8v8 [3, S]. An essay puts "alive" below about 15 s and "empty" above 40 s [4, S, weak]. At 6.8 m/s [C] this is 70-100 m |
| 2 | Enemy infantry spawns | **180-250 m apart** [D] | (Distance minus the sight line of 40-90 m) / 2 = about 75 m each = 11 s |
| 3 | Safe run-out | 3-5 s of cover, no sight line into a spawn [5, S] | 20-35 m behind a building, bank or ridge |
| 4 | Density | Mean distance to the nearest enemy **28-36 m** [D] | With 9 of 12 enemies alive on foot and area A it is 0.5 x √(A/9). That gives 28,000-48,000 m² of fight area. Today it is about 11 m |
| 5 | Tank depot to first firing position | 10-14 s, 90-120 m | 9 m/s [C]. Longer and nobody walks back for the second tank |
| 6 | Tank and air bases | 165-200 m and 225 m from the middle [D] | Beyond bots' sight (85 m), and the airfield is at the limit of the ground haze (230 m) [C] |
| 7 | Match length | About 8.5-9 minutes [D] | Bot matches take 7 minutes today; roughly 37 s per life plus 8-10 s more travel |

### Lanes and sight lines

8. **Three lanes of different character, never three equal corridors**: one infantry-only, one mixed, one for tanks. Cross routes join them every 40-70 m (6-10 s) [D]. Donner works because back alleys on both sides relieve its main street [6]; Flash plays "very linear", as both teams are forced through one central choke [23].
9. **Three entrances to every place that can be defended** [8, S]. No dead ends.
10. **One choke per lane, and no point that covers two of them** [9, S].
11. **Sight lines** [D, from weapon data]: indoors 5-15 m (shotgun falls off from 7 m, submachine guns from 15 m); streets 35-60 m; fields 60-90 m; at most **three** lines of 110-160 m per map. Nothing longer: haze begins at 70 m and hides all at 230 m, a man at 100 m is 10 pixels high, and bots see nobody beyond 85 m, so longer lines let people farm bots.
12. **Bend every road** by its own width every 60-90 m. An S-curve with staggered walls limits long lines [10].
13. **Every long line has a price**: it is flanked by a covered route that ends within 15 m of its best firing position. Carentan's best sniping spots are its long roads, and its buildings are chained from end to end so that a map can be crossed without the streets [11].

### Cover

14. Spacing on expected routes: 6-10 m in towns, 10-15 m in fields, at most 20 m anywhere outside a deliberate killing ground [D: 15 m is 2.2 s of sprint; a rifleman needs two hits]. Modern Warfare's designers used the same test: smoke lasts until a sprint reaches the next piece of cover [12, S].
15. Heights: low 1.0 m (2 blocks: crouch behind it, jump over it), high 2.0 m (4 blocks). The Level Design Book quotes low 1.0-1.25 m, high 1.75 m or more, and "not cover" at 0.5 m [13, S]. **Avoid 3 blocks (1.5 m) until vaulting exists**: a jump clears two, not three [C]. After that, 3 blocks means "vault here" everywhere.
16. Not too much: on the new Wake Island, DICE "placed too much cover and players were not able to properly find the routes" [14, S]. Leave a clean 3 m path through all clutter; a Day of Defeat mapper warns that nobody wants to be "caught on a table" [7].

### Height, orientation, vehicles

17. **Upper floors have two ways up or out** (stairs plus ladder, window onto a roof, or a hole). None sees more than one lane well. A tank gun rises 23° [C], so a third floor closer than 15 m is safe from it: put stairs where infantry must be sent.
18. **Know where you are within one second** [7, S]. One tall landmark per map third, in different silhouettes, never mirrored. West and east halves differ in wall material.
19. **Tank routes**: 7-8 m wide, corners 8 m free [D: hull 2.8 x 5.8 m]. One-lane connectors 6 m. Slopes at most one block per two. Tanks may look *into* the infantry area through 2-3 slots but enter it only past windows within 20 m. DICE wanted the same: areas where infantry has the upper hand but vehicles can still enter [15, S].
20. **The tank lane must be fun without tanks.** Bots do not drive [C], so in a room with two people it is an infantry field.
21. **Nobody can camp a base.** Enlisted players describe tanks 200 m out, in the protected zone, shelling spawns [16]. Block every view of the infantry spawns, and put a "leave this area" zone around depots and airfields.
22. **Air**: the flight area reaches 150 m beyond the world on all sides. A fighter turns in about 45 m at 46 m/s [C]. Towers stay below 25 m. Flak stands beside the infantry spawns, more than 300 m from the enemy strip.
23. **Drops**: every intended drop is at most 3 m. If fall damage comes, it should begin above that, so a first-floor window stays an exit.

## 2. Size, and what it costs here

**Recommendation: one world size for all maps, 512 x 320 m = 1024 x 128 x 640 blocks = 32 x 4 x 20 chunks (2,560).** That is 2.5 times today's ground, long because the bases lie at the ends. Lars Gustavsson credits Wake Island's narrow battlefield with encouraging battles [17]. Smaller maps leave plain, cheap ground around their fight area, which is simpler than a size per map. A 512 m square costs 60% more for ground that nobody visits.

Measured with a copy of the world, mesh and bot modules in Node on an Apple M4. "Dense" adds 156 furnished two-storey houses, more than any map below.

| Measure | 256 x 256 today | 512 x 320 dense, same ground | 512 x 320 dense, ground changed (below) | 512 x 512, today's content |
|---|---|---|---|---|
| Chunks with mixed content | 511 | 1,279 | 877 | 2,044 |
| Their memory (1 byte per block) | 16.7 MB | 41.9 MB | **28.7 MB** | 67.0 MB |
| Same at 4 bits per block | 8.4 MB | 21.0 MB | **14.4 MB** | 33.5 MB |
| Triangles in total | 0.35 M | 1.06 M | 0.96 M | 1.40 M |
| Chunk draw calls, on the ground, worst place tested | 210 | 373 | 220 | 289 |
| Chunk draw calls, from the air at the edge | 327 | **920** | **636** | 1,122 |
| World built / walking grid surveyed | 150 / 39 ms | 356 / 92 ms (without the houses) | - | 560 / 152 ms |

*View counts use a 50° camera, 16:9 and today's haze distances; chunks only. A furnished house costs about 1,300 triangles. Mesh data is 28 bytes per triangle, so about 30 MB on the graphics card.*

What must change, in this order:

1. **Raise the ground, for free.** Today the lowest chunk layer holds core, soil and the bottom of the hills, so every column pays 32 KB for blocks that nobody sees. Fill blocks 0-31 with core and keep all ground between block 36 and 60. This alone saves a third of the memory. Haze and flight heights are absolute and must rise by the same 6 m.
2. **Merge chunk meshes into 32 m tiles** (2 x 4 x 2 chunks), or use multi-draw. The same views then need about 60 draw calls on the ground and 150 in the air; the budget is 300. Pull the air haze in from 560 to about 400 m: this alone gives 444 calls and 0.70 M triangles instead of 636 and 0.91 M.
3. **A map object instead of `village*` functions.** `villageGround` is used by craters, falling pieces, the walking grid and the outer land. `landscape.ts`, `outskirts-view.ts` and `game.ts` also assume a **square** world. `loose.ts` numbers blocks by the x length, so x must stay the longer side.
4. **Places on the wire.** 16 bits cover -256 to 512 m in steps of 1.2 cm. Set the span to 1,024 m: -256 to 768, steps of 1.6 cm. Replace the round flight border (290 m) with a rectangle 150 m outside the world. Block coordinates (16/8/16 bits) and chunk numbers (16 bits) already fit.
5. **Server memory.** Per room [D]: grid 0.5 MB, 30 goals x 328 KB of routes = 9.8 MB, about 200 damaged chunks = 6.4 MB. With the world that is 58 MB as the code stands, 45 MB with step 1, and about **28 MB** with 4-bit blocks too. The limit in PLAN 4.9 is 40 MB. The world is shared by rooms in one process.
6. **Bots' routes.** A search takes 16 ticks instead of 7. With 30 goals, routes after an explosion are renewed in 8 s instead of 2.5 s. Acceptable for craters, not for a breached wall that is the only way: refresh the goals in use first.
7. **Spawn choice.** `Spawns.safest` picks the free place **furthest from every enemy**. On a large map that is always the worst one. Pick the place nearest to the team's front that has no enemy within 45 m and no enemy's line of sight.
8. **Materials.** 13 exist; 4-bit storage allows 16. Add sand, metal and water, then stop.

Traffic does not grow with size: snapshots hold people and vehicles, and late joiners get only changed chunks. If maps become files, the world of this size compresses to about 0.7 MB with gzip [C]; built in code, it is nothing.

**What bots need.** One floor per square metre, the lowest with 2 m of headroom, looked for from 2 m below the map's ground height. Therefore:
- The ground floor must be a complete battle. Upper floors, roofs and catwalks belong to people.
- Doors at least 3 blocks wide and 5 high; steps of one block; drops of at most 8 blocks.
- **No route may depend on a bridge deck**: bots see the ground beneath it. Dry beds work, rivers do not until the grid knows two levels.
- A tunnel whose ceiling lies 1 m below the ground, with a floor at 3.5 m, is ignored by bots and becomes a human-only flank. Its lid must be core, as craters reach 1.5 m.

## 3. The maps

Built on 28 December 2026. The four maps that this document first described (Sainte-Aurore, Red Foundry, Kasr el-Wadi, Eisbrück) were 512 x 320 m. They are gone; their plans are in the history of this file. The research in sections 1 and 2 still holds, but two of its numbers have changed: the world is 1024 x 640 m, and chunks are packed, which leaves room for far more detail than 900 mixed chunks.

**What all six share**

- The middle is at about (512, 320), and x grows to the east. The fight on foot is between x 330 and x 720, from z 100 to z 540.
- Depots with four tanks a side stand at x 190 and x 840, airfields with four aircraft at x 75 and x 950 (`kit/bases.ts`). Every kind of vehicle is on every map.
- Three starts a side, 160-190 m from the middle on foot. No start sees one of the other side. Neither team has a way to the middle that is more than 15 % longer than that of the other.
- 18-19 places worth holding. The first is the middle. Three of them are the zones A, B and C, from the west to the east, more than 100 m apart. What decides a match is the way from a side's own zone to the middle one: 50 m more of it made one side win five matches out of six. Where bots win more than two thirds of 20 matches from one side, move a zone.
- 11-13 posts for tanks, each of which every tank can reach.
- One landmark for each third of the map, in a different silhouette, so that people know where they are.
- Everything is laid out in `plan.ts` as streets, lots and lists of places. A `SitePlan` knows which ground is taken, so that trees, wrecks and litter never stand in a door, on a post or in a way.
- Lamps along the streets, for the nights.

| Map | Sides | To the middle, west / east | Memory |
|---|---|---|---|
| Stalingrad | Axis / Comintern | 191 / 183 m | 15 MB |
| El Guettar | Allies / Axis | 169 / 167 m | 10 MB |
| Berlin | Comintern / Axis | 189 / 201 m | 22 MB |
| Mortain | Allies / Axis | 183 / 166 m | 24 MB |
| Prokhorovka | Axis / Comintern | 169 / 169 m | 14 MB |
| Trieste | Allies / Comintern | 191 / 207 m | 16 MB |

### 3.1 Stalingrad, winter 1942

Three long streets run beside the Volga, with tram lines in the middle one, and eight short ones cross them. **North:** two factory halls with torn roofs, and in the west the Mamayev Kurgan with two rings of trenches and the water tanks. **Middle:** the square with the fountain of the dancing children, the station, the department store and, before the river, Pavlov's house. **South:** the goods yard, wooden houses at the edge of the steppe, and a ravine that leads unseen from the railway to the river. Tanks cross the ice on a road of trodden snow, between barges and floes.

### 3.2 El Guettar, Tunisia, spring 1943

A walled town with gates wide enough for a tank, around a market and a mosque whose minaret is seen from everywhere. **North:** a fort of the Foreign Legion, a phosphate mine on a railway, gun pits on the slopes. **South:** the oasis along the wadi, with gardens between low walls, and the ruins of a Roman theatre and an aqueduct. The hills north and south are bare: whoever is up there sees the roads and is seen.

### 3.3 Berlin, April 1945

The park is in the west, the city in the east, and the Spree flows north of both. The great axis runs from the column in the park through the gate into the city. **North:** bridges, the ministry around its court, and the parliament, with a chamber in its middle under the ribs of a dome. A flooded ditch cuts the square before it in two. **Middle:** the axis, with barricades at the gate. **South:** courtyards that lead into each other, the chancellery, and a flak tower that no shell breaks. As section 2.7 of the plan demands, there is no sign of those who ruled here: no flags, no eagles, no portraits.

### 3.4 Mortain, Normandy, August 1944

A river in the west, a wooded hill in the east that rises 20 m above the town, and the town on the slope between them. **North:** the abbey with its cloister, a waterfall, and a road that winds up to the chapel among the rocks. **Middle:** granite houses around the church. **South:** the station, farms, orchards and fields behind banks and hedges. The hill sees all roads, so it is a zone.

### 3.5 Prokhorovka, July 1943

The map for tanks. **North:** the railway from Belgorod to Kursk on a bank as high as a house, with three underpasses, a station, a brickworks and an armoured train. **Middle:** the collective farm. **South:** a small river with fords and log bridges, and villages with gardens and windmills. In between ripe corn, as high as a knee, and sunflowers, as high as the eyes. Trenches, ditches against tanks and gullies give those on foot a way across all of it.

### 3.6 Trieste, 1946

What never happened: the Allies and the Comintern fight for a harbour. The sea is in the south. **North:** the castle, with walls that people walk on, three round towers, two gates and a breach; vineyards, stony hills. **Middle:** the canal with three bridges and a domed church at its end, the old and the new town, a Roman theatre. **South:** the white square that is open to the sea, freighters with gangways, cranes, sheds, the station and a shipyard. A white castle stands on the western headland, a lighthouse on the eastern one.

## 4. Detail kit

Build pieces once as functions with a place, a turn and a variant. Rules: two or three materials; a silhouette readable at 40 m; clusters with calm between them.

| Group | Pieces (blocks) |
|---|---|
| Low cover, 2 high | Garden wall, sandbags (exist), hay bale 3x2x3, trough, market stall, cart, crates 2x2x2, rubble heap, fallen column, lathe |
| High cover, 4+ high | Wagon 14x6x6, lorry 12x5x5, wood stack, tank wreck, wall stump with a window, tram, half-built hull |
| Thin fillers, no cover | Lamp post, sign post, fence, washing line, tent pole, rails 1 high. Never on the 3 m path |
| Ground, costs nothing | Patches of gravel, soil and grass, cart tracks, burnt circles, craters; same triangles if the patches are large |
| Openings | Window 2x3, wide window 4x3, shutter, broken corner, breach with a rubble ramp, cellar hatch, ladder shaft 2x2 |
| Roofs | Gable, flat with parapet, saw-tooth with skylights, half-collapsed (also a way up) |
| Furniture | Table, bed, stove, shelf, counter, pew: at most three per room, along the walls |

**Buildings** (a hull plus one of 3 roofs, 4 fronts and 3 states: whole, holed, ruined): cottage 20x16, town house 22x18 on two floors, row house 14x18, barn 28x18 with a loft, café with a corner door, workshop 26x44, ruined flats 34x16x24, courtyard house 26x26, gate tower. Nine hulls give over 100 looks.

**Cheap detail.** Prefer texture (planks, bricks, posters, tyre marks) to blocks. Wires, flags and grass tufts are instanced, without collision. Budget [D]: 60 houses x 1,300 + 600 props x 60 = about 115,000 triangles, a tenth of the total.

**Life.** Smoke columns, crows that fly up at a shot, a bell, a radio, crickets. A sound of its own for each region helps orientation too.

## 5. Checklist

**Automatic, over the plain map (each a test):**
- [ ] Every spawn reaches every hotspot by bot routes; also with one bridge, gate or door closed.
- [ ] Every hotspot has 3 separate entrances.
- [ ] No ray from outside a spawn area reaches a spawn place within 45 m, nor from the enemy's half.
- [ ] Walking times from spawn to centre are within 10% for both teams, per lane.
- [ ] Longest ground-level line per lane; none over 160 m.
- [ ] A tank gets from each depot to the enemy half.
- [ ] Budgets: at most 25 MB for a map, 1.1 M triangles, 300 draw calls.

**Bots, 20 matches per map:**
- [ ] Median 10-15 minutes; neither side wins more than 13 of 20.
- [ ] Median time from the start of a life to the first shot 20-30 s.
- [ ] Heat maps of deaths, kills and walking: no lane below 20% of kills, no 10 x 10 m square above 8%.
- [ ] Median kill distance 25-40 m.
- [ ] Deaths within 5 s of spawning below 2%. No bot stuck for more than 3 s.
- [ ] Server tick under 4 ms after 200 explosions.

**People:**
- [ ] Grey-box first: play with bare boxes before any detail. If it is dull then, detail will not help.
- [ ] A newcomer points to their own base after 60 s, and names three places after one match.
- [ ] Tanks: 25% of kills at most. Aircraft: 15% at most.
- [ ] Play it with 2 people and 22 bots too.

## 6. Decided

1. All large maps are 1024 x 640 m. The small village did not stay beside them.
2. Players choose infantry, tank or aircraft when they start, and every kind of vehicle is on every map: four tanks and four aircraft a side.
3. Every map can be played by day and by night. Whoever creates a room chooses; quick matches have both in turns.
4. Bots fight around a front that moves from zone to zone, because 24 people do not fill this ground.
5. Water is a block that carries people and slows them down. Ice needs nothing of its own.
6. Falls: harmless up to 3.2 m, deadly from 12 m, and in between never the end of anybody ([PLAN.md](PLAN.md), 2.8).
7. Each battle map has one or two strongholds on its outskirts, and no two maps the same ones. It also has light vehicles that wait for somebody, and boxes of ammunition that everybody may use. They stand beside the ways, never on them, and belong to neither side.
8. Landmarks keep a core; everything else breaks.
9. The maps take turns. Co-op reuses their pieces, each with one building that can be locked.

## 7. Sources

Pages marked † refused direct access; I saw only search excerpts of them.

1. Battlefield 2042 map feedback: https://gameinformer.com/2022/03/03/battlefield-2042-dice-releases-new-blog-post-addressing-map-complaints-and-feedback
2. BattleBit large maps: https://joinbattlebit.com/?p=2803
3. Level Design Book, blockout (quotes Splash Damage): https://book.leveldesignbook.com/process/blockout
4. Player count and density (an essay without data, weak): https://geekvibesnation.com/battlefield-player-count-vs-map-density/
5. FPS fundamentals (spawn run-out): https://www.strayspark.studio/blog/fps-game-design-fundamentals-ue5
6. Day of Defeat, Donner †: https://dayofdefeat.fandom.com/wiki/Donner
7. Day of Defeat mapping: https://www.johnsto.co.uk/blog/dod-s-mapping-and-that/
8. Deathmatch map design: https://www.gamedeveloper.com/design/deathmatch-map-design-the-architecture-of-flow
9. Level Design Book, balance: https://book.leveldesignbook.com/process/combat/balance
10. A 6v6 map with its route times: https://www.greg-kelley.com/callofduty
11. Carentan guide: https://blog.activision.com/call-of-duty/archives/a-guide-to-carentan-in-call-of-duty-wwii
12. Modern Warfare maps: https://blog.activision.com/call-of-duty/2019-08/Modern-Warfare-Multiplayer-First-Look-Creating-Multiplayer-Maps
13. Level Design Book, cover: https://book.leveldesignbook.com/process/combat/cover
14. Wake Island developer guide: https://www.ea.com/games/battlefield/battlefield-6/news/wake-island-developer-map-guide
15. Bandar Desert (a repost of DICE's text) †: https://www.techpowerup.com/forums/goto/post?id=2676802
16. Enlisted, base camping †: https://forum.enlisted.net/en/t/grey-zone-camping/136966/16 (the 200 m remark comes from this thread or a sibling one)
17. Wake Island then and now †: https://www.ea.com/games/battlefield/news/wake-island-now-and-then
18. Red Orchestra 2 preview: https://www.pcgamer.com/red-orchestra-2-heroes-of-stalingrad-preview/2
19. Battlefield 1, Amiens †: https://battlefield1-archive.fandom.com/wiki/Amiens?oldid=8495
20. Battlefield 1943: https://en.wikipedia.org/wiki/Battlefield_1943
21. Toujane †: https://callofduty.fandom.com/wiki/Toujane and https://screenrant.com/call-duty-best-multiplayer-map-every-game-launch/
22. Field size of the bocage †: https://reddit.rtrace.io/r/AskHistorians/comments/1e9x5yt/how_much_of_an_effect_did_the_normandy_bocage
23. Day of Defeat: Source, Flash †: https://strategywiki.org/wiki/Day_of_Defeat:_Source/dod_flash

**Not found:** published dimensions of Carentan, Toujane, Castle, Makin, Donner, Avalanche or the Battlefield maps; a designer's account of Battlefield 1942's Stalingrad; design advice from Ravenfield, Heroes & Generals or Krunker. Red Orchestra 2, Castle and Makin gave only general descriptions.
