# Maps: design of the large maps for 12v12

The plan for M11 of [PLAN.md](PLAN.md). Section 0 describes the village as of M8, which lives on as Crossroads. The map of the night, Vauclair Mill, is designed in section 5 of [ZOMBIES.md](ZOMBIES.md). Section 2 is done but for 4-bit blocks: with 27 materials a block takes a byte, and the maps stay within 900 mixed chunks instead.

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

Overviews: one character is 8 x 16 m. Fight areas: one character is 4 x 8 m. Everything is drawn from coordinates.

`A1-A3` / `X1-X3` infantry spawns, west and east · `T` tank depot · `P` airfield, `_` its strip · `F` flak · `M` machine-gun nest · `V` abandoned vehicle or gun · `#` building · `=` road · `~` trench, sunken lane or dry bed · `h` hedgerow · `:` rubble · `+` square · others per map.

**Shared rules.** The player picks how to go into battle: on foot, or in any vehicle that the team has ready. No vehicle stands about on any map; a depot is only where it arrives. Per team: 2 tanks, 1 light vehicle, 1-2 aircraft, 2 flak guns. Nests have a 60° arc, low elevation and an open back. The neutral vehicles `V` in the plans below were built and then taken out again: whoever wants one chooses it. Only the 88 mm gun is left of them.

---

### 3.1 Sainte-Aurore, Normandy 1944: Allies (west) v Axis (east)

*Balanced first map. "Fight for the square, get flanked through the orchard."* Fight area 220 x 160 m; nearest enemy about 31 m.

```text
z\x  0         80        160       240       320       400       480
 48  ................................................................
 64  ................h...............................h...............
 80  ..__...........hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh..........__...
 96  ..__............~~A2~~=~~##=~~~~~~##=~~~==~~~X2~h..........__...
112  ..__..........F.h....M=####=##CCCC##=###==M.B...hF.........__...
128  ..__............h.....=####=#.....##=###=====X1=============_...
144  ..__............h.....=##.===+++++=M=###==......h..........__...
160  .._P==============A1======.=M+++++##=...==......h.........._P...
176  ..__..........F.h.....=####=########=###==......hF.........__...
192  ..__...........hhhhhWh=hhhh=hhhhhhhh=hhh==hhhhhhh..........__...
208  ..__......T==============.M=.h....h.=.M==============T.....__...
224  ..__............h..A3...h==============h.....X3.h..........__...
240  ...............hhhhhhhhhhhhhhhhhVhhhhhhhhhhhhhhhh...............
256  ................................................................
```

`C` church · `W` windmill · `B` brick water tower. Fight area:

```text
z\x  120       160       200       240       280       320       360
 72  ..h...............................................................h.
 80  hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh
 88  ..h...............................................................h.
 96  ..h~~~~A2~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~X2~~~.h.
104  ..h............=.....###==.............###==.......==.............h.
112  ..h............=.###.###==###.CCCCCCCC.###==#######==.....B.......h.
120  ..h..........M.=........==###.CCCCCCCC....==.......==..M..........h.
128  ..h............=.###....==##..CCCCCCCC.###==#######==.............h.
136  ..h............=.#######==##...........###==.================X1=====
144  ..h............=....####==...++++++++++...==.=======================
152  ..h............=.###...======++++++++++==M==#######==.............h.
160  ..h............=.###....==.M.++++++++++...==#######==.............h.
168  =======A1==============.==...++++++++++###==.......==.............h.
176  ..h............=.###.###==####.#####.####.==#######==.............h.
184  ..h............=.###.###==####.#####.####.==#######==.............h.
192  hhhhhhhhhhhhhhh=hhhhhhhh==hhhhhhhhhhhhhhhh==hhhhhhh==hhhhhhhhhhhhhhh
200  ..h.......W....=...h....==...h.........h..==.....h.==.............h.
208  ..h............=...h..M.==...h.........h..==..M..h.==.............h.
216  ====================....==...h.........h..==....====================
224  ..h................h.........h.........h.........h................h.
232  ..h.....A3.........h============================.h..........X3....h.
240  ..h................h.........h....V....h.........h................h.
248  hhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhh
256  ....................................................................
```

**Lanes.** *North, sunken lane (z 100):* 3 m wide, 2 m deep, weaving every 25 m (drawn straight), with orchards beside it; infantry only, 10-30 m. *Middle, Rue de l'Église:* three pieces of 66-88 m, each shifted by 14 m, so nobody sees from end to end; the square (40 x 28 m) lies in the middle one. *South, tank road (z 220-240):* five hedged fields 40-68 m wide and a 3 m rise in the middle, so the depots never see each other. Real bocage fields are far larger, 200 x 400 yards by one account [22]; compress them.

**Landmarks.** Church tower (17 m, belfry), white windmill in the west, red water tower in the east. West houses are grey stone, east houses brick and plaster.

**Nests and vehicles.** Café window over the square from the west, bakery from the east: each sees the square and *not* the other's door. Two guard the ends of the northern streets, two overlook the fields from their northern edge. The abandoned tank `V` stands with a broken track in the middle field: its gun works, it cannot move.

**Climbing and interiors.** Church: stairs in the tower, ladder outside to the nave roof, floor trap over the altar. Windmill ladder. Six first floors joined by planks over the alleys. Every house: two doors, one inside wall, a stair. A core-lidded wine cellar joins café and bakery beneath the square.

**Destructible.** All house walls, roofs, hedges and garden walls. The belfry floor and tower shell are stone and can be shot away by tanks, ending any sniper's stay; the tower's lower 6 m are core. Tanks cut new gaps in hedges, so the south changes most.

**Classes.** Rifleman: garden walls, 40-60 m. Shock trooper: houses, smoke across the square. Shotgunner: sunken lane and stairs. Support: café window and hedge corners. Anti-tank: sunken gates, first-floor windows above the 6 m streets. Sniper: belfry (110 m, but three ways up and every tank knows it), windmill. Pilots: bombs on the square.

**Long lines.** Belfry to the south fields and along each piece of the tank road, 110 m each.

**As built.** In `maps/sainte-aurore`, with 763 mixed chunks. 38 matches of bots alone: 9-14 minutes, 12-16 s from start to first shot, kills at 18-27 m (medians), and neither side of the map better than the other. Not built yet: the wine cellar, planks between the houses, the bell, and a tank to take over instead of a wreck.

**The moment to remember.** The bell rings when a shell hits the tower, and the whole map hears that the sniper is gone.

---

### 3.2 Red Foundry, Stalingrad 1942: Axis (west) v Comintern (east)

*Close, vertical, grey and orange.* Fight area 190 x 150 m; nearest enemy about 28 m on the ground, less with the upper floors.

```text
z\x  0         80        160       240       320       400       480
 48  ................................................................
 64  ..................:::::::::::::::::::::::::::...................
 80  ..__..............:::::###:::#####:::####::::..F...........__...
 96  ..__..............::A2:###:::###M#:::####::X2..............__...
112  ..__.......T================t======t================T......__...
128  ..__..............::::##M:###########:#M##:::..............__...
144  ..__............F.::::###:#ooooooooo#I####:::..............__...
160  .._P================A1###:#oMooooooM#I####:X1===============P...
176  ..__..............::::~~~~:::::::V:::~~~~~:::...F..........__...
192  ..__............F--------~-----------~----------...........__...
208  ..__............----A3---~----M##----~-----X3---...........__...
224  ..__..............:::::::::::::#G::::::::::::..............__...
240  ................................................................
256  ................................................................
```

`o` hall floor · `I` chimneys · `G` grain silo · `t` wrecked tram · `-` railway tracks. Fight area:

```text
z\x  144       184       224       264       304       344
 72  .:::::::::::::::::::::::::::::::::::::::::::::::::::::..
 80  .:::::::::#######::::::::::::::::::::::#######::::::::..
 88  .:::::::::#######::::::#########:::::::#######::::::::..
 96  .:::A2::::#######::::::#########:::::::#######:::::X2:..
104  .:::::::::::::::::::::::::::M:::::::::::::::::::::::::..
112  ===================::t::::::::::::t::===================
120  .::::::::::::::::::==================:::::::::::::::::..
128  .:::::::####M#::::::::::::::::::::::::::::::::::::::::..
136  .:::::::######:::#####################:::##M####::::::..
144  .:::::::######:::##ooooooooooooooooo##:I:#######::::::..
152  .:::::::######:::##ooooooooooooooooo##:::#######::::::..
160  ====A1::######:::##ooMoooooooooooooM##:I:#######:::X1===
168  .:::::::######:::##ooooooooooooooooo##:I:#######::::::..
176  .:::::::~~~~~~~~:##############V######:::#######::::::..
184  .::::::::::::::~:::::::::::::::::::::::~~~~~~~~~::::::..
192  ---------------~-----------------------~----------------
200  ---------------~-----------------------~----------------
208  ---------------~-----------------------~----------------
216  .::::A3::::::::~::::::::M:####:::::::::~::::::::::X3::..
224  .::::::::::::::~::::::::::##G#:::::::::~::::::::::::::..
232  .:::::::::::::::::::::::::::::::::::::::::::::::::::::..
240  .:::::::::::::::::::::::::::::::::::::::::::::::::::::..
```

**Lanes.** *North, Tractor Boulevard:* 10 m wide, shifted by 8 m between two wrecked trams, so tanks duel at no more than 110 m; ruined flats on its north side. *Middle, assembly hall:* 84 x 48 m, 14 m high, with six entrances. Rows of lathes and half-built hulls make three aisles inside; the longest line is 60 m along the central crane aisle. *South, rail yard:* three tracks of goods wagons, standing in staggered rows with gaps of 6-8 m; trenches run into it from both sides. The hall is the shortcut, never the only way.

**Landmarks.** Three chimneys east of the hall (24 m), silo in the south (22 m), "House 41", a four-storey ruin without a front, in the north. Red Orchestra 2's eight-storey grain elevator shows what a building as the main character can do [18].

**Nests and vehicles.** House 41 rakes the boulevard, but its back wall is missing. The two ends of the crane walk face each other along the hall. Signal box over the yard. Workshop doors. **The star is `V`: a finished T-34 at the end of the assembly line, facing south.** Whoever reaches it first drives through the rolling door into the yard. It comes once per match, about 60 s after the start, with a siren.

**Aircraft.** One dive bomber per side, no fighters. Smoke columns above 40 m hide it part of the time. Amiens in Battlefield 1 allowed none [19]; see section 6.

**Climbing and interiors.** Crane walk at 6 m: two stairs, two ladders, one gap to jump. Roof skylights with a ladder down. House 41: stairs to the second floor, ladder to the third. Silo: inside ladder, top platform with three slits. A human-only sewer runs from the west to the east workshop, 130 m, with a middle hatch among the lathes.

**Destructible.** Brick panels between columns of core, so the hall opens up like a skeleton and never collapses (one connected piece of over 12,000 blocks would not fall anyway [C]). Bombs open the roof. Wooden wagons break, wheels stay as cover.

**Classes.** Shock trooper and shotgunner own hall, sewer and trenches. Rifleman: yard and window to window over the boulevard (40-60 m). Support: crane walk, signal box. Anti-tank: first floors on the boulevard; tanks have few escapes. Sniper: silo or third floor of House 41, about 100 m each, both reached in under 10 s by an enemy who knows the ladder.

**As built.** In `maps/red-foundry`, with 730 mixed chunks. The boulevard lies at z 110-118, the hall at z 136-184, the tracks at z 194, 202 and 210. The chimneys stand against the east workshop, so that tanks can pass on both sides of the hall, and the sewer lies 2.5 m under the hall behind a lid of core. A roof with 5 m of room below it counts as open sky for the ways of tanks, so bots drive the T-34 out by themselves; one bot of each team runs for it. 8 matches of bots alone: 12-13 minutes, one side of the map won as often as the other, and the Axis beat the Comintern 1191 to 1127 after the PPSh-41 was made stronger. The T-34 was taken 4-42 s after the siren, by either team, and then driven for 28-382 s. Not built yet: smoke columns.

**The moment to remember.** The siren, the engine, and everybody running for the tank.

---

### 3.3 Kasr el-Wadi, Tunisia 1943: Allies (west) v Axis (east)

*The big one: tanks, dogfights, and a cool, dark town.* Fight area 250 x 190 m; nearest enemy about 36 m.

```text
z\x  0         80        160       240       320       400       480
 48  ................................................................
 64  .........................###==####=##K..........................
 80  ..__=====================#====++++==========================_...
 96  ..__.........F...........###==++++=###............F........__...
112  ..__............A1.......#M#==####=##M.........X1..........__...
128  ..__...........................=...........................__...
144  ..__.........~~~~~~~~//~~~~~~~~=~~~~~~~~~/~~~~~~~~~........__...
160  .._P.............A2.....~~~~~~##M~~~~~~~......X2..........._P...
176  ..__..........F...............##.................F.........__...
192  ..__.............A3....._________N______......X3...........__...
208  ..__..................M^.......=........^M.................__...
224  ..__=====T=============^===^...=...^====^=============T=====_...
240  ...........................^===V===^............................
256  ................................................................
```

`K` fort tower · `/` ramp · `N` neutral aircraft · `^` dune ridge. Fight area:

```text
z\x  120       160       200       240       280       320       360
 56  ....................................................................
 64  .....................#######################K#......................
 72  .....................######==#########==######......................
 80  .....................######==##++++++#==######......................
 88  =====================#=========++++++===============================
 96  =====================#=========++++++===============================
104  .....................######==##++++++#==######......................
112  ...A1................######==#########==######..................X1..
120  .....................#M######################M......................
128  .................................==.................................
136  .................................==.................................
144  ~~~~~~~~~~~~~///~~~..............==..............~~~///~~~~~~~~~~~~~
152  ~~~~~~~~~~~~~///~~~~~~~~~~~~~~~~~==~~~~~~~~~~~~~~~~~///~~~~~~~~~~~~~
160  ...................~~~~~~~~~~~~~~==~~~~~~~~~~~~~~...................
168  ....A2........................###==M...........................X2...
176  ..............................###==.................................
184  .................................==.................................
192  ..................._________________N____________...................
200  .....A3............______________________________.............X3....
208  ................^^...............==...............^^................
216  ...............M^^...............==...............^^M...............
224  ................^^.......^^......==......^^.......^^................
232  ================^^=======^^......==......^^=======^^================
240  =========================^^......==......^^=========================
248  .........................^^======V=======^^.........................
256  .........................^^..............^^.........................
```

**Lanes.** *North, walled town:* 100 x 64 m, gates to the west, east and south, two breaches; covered souk, market court, flat roofs joined by planks. *Middle, the wadi:* a dry bed 14 m wide and 3.5 m deep that winds from side to side. It hides infantry from tanks; two ramps and steps beside the bridge lead out, and the teams meet at 15-40 m under it. *South, the plain:* four ridges running **north-south** break every east-west line; tanks crest them hull-down and duel at 60-140 m.

**The strip in the middle.** One neutral fighter stands by a hangar in the open. Battlefield 1943, also made for 24 players, gave each team two fighters and put a third at an airfield to be captured [20]. Here the first to climb in owns it. Reaching it costs 130 m, the last 30 m without cover: smoke's best use on any map.

**Landmarks.** Fort tower (18 m) at the north-east of the town, hangar, bridge. Tents and white walls in the west, wrecked lorries and ochre walls in the east.

**Nests and vehicles.** South corners of the town wall over the plain (back door in the souk), bridge bunker along the wadi, one on each outer dune. `V` is an abandoned 88 mm gun between the inner ridges: it turns fully, should kill a tank in two or three hits, and leaves its crew in plain view. Fixed machine guns must not reach aircraft; flak `F` stands behind each infantry spawn.

**Climbing and interiors.** Roofs are the town's second map: four ladders, two stairs, parapets 2 blocks high, every roof overlooked by another. Fort: spiral stair and an outside ladder. Hangar with a loft. Toujane, on rooftops in a Tunisian desert village, was "a haven for snipers" [21]; so no roof here has a view of the wadi *and* the plain.

**Destructible.** Mud walls are plaster: any rocket makes a door. The bridge breaks, except for its pillars; tanks then use the ramps. Gates break. The fort's core stands.

**Classes.** Rifleman: ridges and parapets. Shock trooper: souk, wadi. Shotgunner: stairs, bridge. Support: wall corners, sandbags on the strip. Anti-tank: wadi edge, 15-40 m from the plain's north side. Sniper: fort tower, outer dunes (140 m). Pilots: tanks in the open, under the most exposed flak approach.

**As built.** In `maps/kasr-el-wadi`, with 642 mixed chunks. Each team has two medium tanks and a heavy one, a fighter and a dive bomber; the neutral interceptor belongs to the team of whoever takes off in it, until it is replaced. An adobe outpost with a watchtower and boulders stands before each start, because the open plain let the teams see each other's. 16 matches of bots alone: 12-14 minutes, first kill after 28 s (median) and 35 s at worst, and even points (581 to 581 and 582 to 571 on average). Bots neither fly the neutral aircraft nor man the 88 mm gun: both are left for people. Not tested by people yet: climbing in the town, and how strong the 88 is.

**The moment to remember.** The neutral fighter lifting off over the tanks, with everyone on both sides shooting at it.

**As the Elbe.** PLAN's third pairing, Allies v Comintern, got a map of its own: Eisbrück, below.

---

### 3.4 Eisbrück, on the Elbe, winter: Allies (west) v Comintern (east)

*A frozen river through the middle of a town. "Over the bridge, over the ice, or through the woods?"* Alternate history: the winter after the war, and two armies that were allies stand on either bank. Fight area 230 x 180 m; the teams start about 220 m apart.

```text
z\x  0         80        160       240       320       400       480
 64  ........................................................::......
 80  ........^^^^^^^^^^^^^^^L^^^^^^^~~^^^^^^^^L^^^^^^^^^^^^^^........
 96  ........^^^^^^^^^^A2SSS^^^^MM=~~~=MM^^SS^X2^^^^^^^^^^^^.........
112  ..........^^^^^^^^^^^^^^^^^^^~~~~^^^^^^^^^^^^^^^^^^^^^^.........
128  ...P............F.##.CCCC##.|~###~|.##.##.##.##F...........P....
144  ..................A1#.*..##=====V#~|M##.##.##.##................
160  ====================##=##==M|~G##=====##==##.#X1================
176  ...P..............##.##.##..|~###~|.##.BBBI#.##............P....
192  ................F.##.##.##..|~~#~~|.##.##.##.##F................
208  ..........T================~~~~W~~~~===============T............
224  ..........T........^..^...M..~~~~~~..M...^..^......T............
240  .........------A3-----------..~~..-------------X3-------........
256  ......................##.....~~~~~....##.O......................
```

`~` ice · `|` quay · `G` gate tower · `V` neutral tank · `C` church · `*` market · `B` brewery · `I` its chimney · `S` sawmill (west) and hunting lodge (east) · `L` lookout · `W` barge · `-` railway · `O` water tower · `^` pines or drifts.

**Lanes.** *North, the forest (z 72-116):* pines so close that nobody sees far, two log bunkers facing each other over the river, trenches along its edge, boulders on the ice and a footbridge for one man at a time; infantry only. *Middle, the town (z 118-202):* two banks, each the other turned round, with an island between them. *South, the ice road (z 204-245):* tanks cross the open ice past a burst barge, between drifts that hide a hull; the railway bank and the fallen rail bridge give infantry a way beside them.

**The river.** It lies 3 m below the town, between quay walls with parapets, so it is a trench 56 m wide: fast to cross and deadly to stay in. The way up is a slip, a ladder or the shores of the island. The ice is as thick as any shell digs, so nobody falls through and tanks may use it.

**Two bridges that do not meet.** The western one reaches the island at z 148-156, the eastern one leaves it at z 164-172, and the gate tower and the customs houses stand in between. So no line runs from bank to bank along a street, and whoever crosses must turn on the island. Tanks fit on both.

**Landmarks.** Church tower in the west, brewery chimney in the east, gate tower in the middle, water tower and locomotive in the south-east. West houses are timber and plaster, east houses brick and stone. The fir with lamps on the Christmas market shows where the west's square is.

**Nests and vehicles.** One machine gun per side in a bunker, on a quay beside its bridge, and over the ice road. Each side has a medium, a heavy and a flak tank, a fighter and a dive bomber. **`V` is a heavy tank that the losers of the war left on the island.** It comes 75 s after the start and belongs to whoever climbs in first.

**Climbing and interiors.** The gate tower has stairs in both piers, a ladder on each side and a room over the arch that sees both bridges, and that both banks see. Lookouts over the forest with two ladders each. The barge has a hold to run through and a deck to climb. Church, brewery, station, goods shed, sawmill and all houses are open.

**Winter.** Snow lies on the top of whatever stands there and makes nothing higher, so cover stays as it was built. Light is cold and the haze grey-blue; lamps, braziers and lit windows are the only warm colours, and mark ways in. Snow falls around the eyes only, and not below a roof.

**As built.** In `maps/eisbruck`, with 711 mixed chunks; built in about 0.4 s. No spawn sees another. 22 matches of bots alone, each seed played with both teams on either side: 13-15 minutes, 13-16 s from start to first shot, kills at 16-21 m (medians). In the last 8, after the western spawns moved, the west scored 1168 to 1142 and won 5; 60% of the kills fell in the town, 21% in the south and 19% in the forest, just under the 20% of section 5. The neutral tank is taken 1-48 s after it comes, by either team. Bots walk over the ice instead of the bridges, as they know only the lowest floor. Not tested by people yet: how strong the gate tower is, and tank duels on the ice.

**The moment to remember.** The engine on the island starts, and both armies run out onto the ice.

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
- [ ] Budgets: at most 900 mixed chunks, 1.1 M triangles, 300 draw calls from 200 random views.

**Bots, 20 matches per map:**
- [ ] Median 7-10 minutes; neither side wins more than 13 of 20.
- [ ] Median time from spawn to first shot 10-20 s; under 10% of lives above 40 s.
- [ ] Heat maps of deaths, kills and walking: no lane below 20% of kills, no 10 x 10 m square above 8%.
- [ ] Median kill distance: Normandy 25-40 m, Foundry 12-25 m, Wadi 35-60 m.
- [ ] Deaths within 5 s of spawning below 2%. No bot stuck for more than 3 s.
- [ ] Server tick under 4 ms after 200 explosions.

**People:**
- [ ] Grey-box first: play with bare boxes before any detail. If it is dull then, detail will not help.
- [ ] A newcomer points to their own base after 60 s, and names three places after one match.
- [ ] Tanks: 25% of kills at most. Aircraft: 15% at most.
- [ ] Play it with 2 people and 22 bots too.

**Order of work:** size, raised ground and merged meshes; map object and spawn choice; Sainte-Aurore as a grey box; ladders and vault; its detail; then Foundry, then Wadi.

## 6. Decided on 2026-12-27

1. All maps are 512 x 320 m.
2. The third map is the desert. The Elbe follows as the fourth, in winter: ice needs neither water nor bots that know two levels. Water exists since Vauclair Mill: a block that carries people and slows them down.
3. Players choose infantry, tank or aircraft when they start.
4. Of the neutral prizes only the 88 mm gun stays. The T-34 and the third fighter went when players began to choose their vehicles before they come in.
5. Stalingrad has one dive bomber per side.
6. The tank brigade of three per team opens the battle in the desert. Normandy has two, the Foundry one.
7. Bots learn to drive tanks before the large maps ship.
8. Falls: nothing up to 3 m, half the health at 6 m, death from 9 m.
9. Landmarks keep a core; everything else breaks.
10. The maps take turns. Co-op reuses their pieces, each with one building that can be locked.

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
