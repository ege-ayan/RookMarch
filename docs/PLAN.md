# Rookmarch: Game and Technical Plan

An online 12v12 WW2 team shooter with a voxel, pixelated look that runs in the browser.
Last updated: 28 December 2026

## 1. Settled decisions

| Topic | Decision |
|---|---|
| Name | Rookmarch |
| Purpose | Like Krunker: open a link, play within seconds, unwind, leave |
| Match structure | 2 sides per match; the map decides which two |
| Factions | Axis, Allies, Comintern (all three in v1) |
| Modes | Team deathmatch and zone capture, 12v12. Night Shift for one to four: 100 waves of the dead, ten hours with a boss each ([ZOMBIES.md](ZOMBIES.md)) |
| Players | 12v12; bots fill empty slots |
| Entry | No accounts. The player types a name and joins |
| Progression | None. No levels, unlocks or lasting statistics; every match starts from zero |
| Destruction | Partial: explosives and tanks breach structures, bullets break nothing, deep ground and core structures never break |
| Feel | Battlefield 1942 / BF1: bullet drop, simple vehicles, regenerating health |
| Platform | Desktop browsers with keyboard and mouse. No mobile |
| Language | Everything is in English: the game, documentation, code and comments |

## 2. Game design

### 2.1 Match flow

1. The player types a name. Only their own browser remembers it.
2. They enter a room in one of three ways, and teams are balanced automatically:
   - **Quick play:** joins a public room with a free slot, or opens a new one.
   - **Room code:** 5 characters. Letters that look like a digit (O, I, L, Z, S, B) are never used.
   - **Invite link:** `/r/CODE`. Asks only for a name and goes straight into the room.
3. They pick a class (2.4). Then the map of the battlefield opens, and beside it everything they can go into battle in: on foot, or in any tank or aircraft that their team has ready. Each has a picture, its strengths, and how many there are or how long until the next. On foot, the class can still be changed there. A pointer chooses; the number keys do the same for the vehicles. "Go into battle" lets the player in at once, and else they come in with what is chosen after 12 seconds.
4. The first team to 150 points wins, or the leading team after 15 minutes. At 150 points each the fight goes on until one team leads; after 15 minutes equal points are a draw.
5. The result and the scoreboard show for 15 seconds, in which nobody can be hurt. Then the next match starts with everyone at their base; a room with several maps takes them in turns, and everyone loads the next one while the result shows.
6. When the last person leaves, the match starts over for whoever comes next.

**A room of one's own** has a host: whoever came first, and after them whoever came next. Everybody meets in the lobby of the room, which shows both sides, everyone's class and the player's own soldier in 3D. There

- the host picks the game, the map, friendly fire, and whether strangers may join by quick play once a match runs,
- the host adds bots one by one or fills a side, and gives each a class and a difficulty (4.6),
- everybody picks their class and changes sides as long as there is a place,
- for a night the host picks the hour at which it begins, from the first to the last of ten,
- the host starts the match, may end it and come back to the lobby, and may send people away.

The lobby is also what everyone sees during a match while their mouse is free, so classes, sides and bots can be changed at any time. The rules stay as they are during a match. Quick play has no host: it goes right into a match among regular bots, and strangers may only change to the smaller side.

Every weapon and vehicle of a battle is available to everyone from the start. The 29 weapons that only the Night Shift has are bought there with the points of that night. The **armoury** in the menu shows all of them, and the dead, in 3D with their numbers. Those are read from the game's own tables, so they cannot be wrong.

**On the screen:** the frame rate and the ping stand in a corner, and each can be switched off in the settings, like the shadows. Alt+Enter or the settings fill the whole screen.

**On the map:** a corner of the screen shows the surroundings, and M the whole map, with the land around the world drawn too, so that nothing is black; at the base M also changes the choice of vehicle. Friends always show. An enemy shows while the player or anyone on their side has them in sight: within the view of a living friend, with neither blocks nor smoke between them, and near enough: 130 m for a soldier, 260 m for a tank, 450 m for an aircraft. Out of sight they fade away within 3 seconds, where they were last seen. Tanks and aircraft show by their own icons.

**Kills** are reported at the top right: who, with what, whom. Every weapon and vehicle has its own icon, and so has every way to die: a head shot, a blade, the butt of a weapon, an explosion, fire, a crash, a fall, being run over. The icons are pixel art made in code (`packages/client/src/icons`).

**Medals:** whoever kills reads so in the middle of the screen, and below it for what they get a medal: one of 46, from "Double kill" to "Duck hunt" for an aircraft that falls to a rifle. Each has an icon, a colour by how rare it is, and a fanfare of its own. The server decides (`server/src/match/honours.ts`) and tells only the player concerned. Of one deed at most the four rarest show. A series breaks off after 5 seconds without a kill.

**Titles:** whoever keeps doing the same thing gets one of 15 for the rest of the match, such as Tank Hunter for two tanks destroyed on foot. It shows beside their name in the standings, and everybody is told. In matches between bots most people end without one, which is how it should be. Both are for the moment only, so nothing here is progression. All numbers are in `shared/src/honours.ts`.

**Score:** 1 point per kill. Destroying a crewed tank gives +3, a crewed aircraft +2, on top of the point for each person in it. Empty vehicles give nothing.

**Zone capture** is the same battle for three flags instead of kills (`shared/src/zones.ts`). The menu has a button of its own for it, which finds or opens a public room, and a host can choose it for a room.

- The zones A, B and C are circles 9 m in radius, on every battle map: one near each side and one in the middle, always where the bots fight anyway. The map, the edge of the screen and signs in the world show the way.
- Whoever stands in one on foot takes down the enemy's flag and then raises their own. Each way takes one person 6 seconds, and every other person makes it half as much quicker again, up to five people. While both teams are there, nothing moves. With nobody there, the flag goes back to how it was.
- The crews of tanks and aircraft count nowhere, so these help but cannot take a zone. Whoever mans a gun that stands in one does count.
- Each zone gives its team 1 point every 5 seconds, and nothing else gives a team points. 150 points win here too, which takes 6 to 9 minutes with 24 bots. For themselves, people still get their kills, and 3 points for each zone that they help to take.
- Bots choose a zone by how far it is, who holds it and how many friends are on their way. Tanks take posts from which they can fire into one. No more than 40 % of a team is busy with vehicles and guns, or nobody would be left to take anything.

**After a death** the player first sees for 3 seconds who killed them, with what and from how far, while their head turns that way. Then the camera shows the killer for 3 seconds, live and not as a replay. Only then comes the map with the choice before the next life. Space skips to it. Whoever has only themselves to blame sees no killer. A night has none of this: there the dead wait for the end of the wave.

**Respawn:** after 5 seconds at the earliest, and never less than 3 seconds after the choice has come up, which is the same as at the start. The client holds back whoever comes back by themselves until then (`play/aftermath.ts`); the server only knows the 5 seconds. "Respawn automatically when ready" is on at first, and the browser remembers it. Whoever switches it off can study the map for as long as they like, before a first life too, and comes in with a button. The mouse stays locked meanwhile and the game draws the pointer itself (`controls/pointer.ts`), because browsers do not let a page lock it again right after it was free. Those on foot begin in the spawn area nearest to the battle. An area is closed while an enemy is within 45 m of it, or sees it from within 110 m.

### 2.2 Matchups and maps

| Map | Sides | Character |
|---|---|---|
| Stalingrad, winter 1942 | Axis v Comintern | Ruined streets between a hill and the frozen Volga, which carries tanks. Factory halls, a square with a fountain, a goods yard |
| El Guettar, Tunisia 1943 | Allies v Axis | A walled desert town between bare hills, an oasis, a fort, a Roman theatre |
| Berlin, April 1945 | Comintern v Axis | The parliament, the gate, the park with its column, courtyards and a flak tower |
| Mortain, Normandy 1944 | Allies v Axis | A town of granite on a slope, an abbey, hedgerows, and a wooded hill that sees all of it |
| Prokhorovka, July 1943 | Axis v Comintern | Ripe fields for tanks between a railway bank and a river, with a collective farm and villages |
| Trieste, 1946 | Allies v Comintern | Alternate history: a harbour town with a canal, a castle, ships and a wide white square |

These maps cover every pairing of the three factions, each twice. All six were built on 28 December 2026 in place of the first four (Sainte-Aurore, Red Foundry, Kasr el-Wadi, Eisbrück), which were too small and too plain. They are described in [MAPS.md](MAPS.md). **On every map each side has every kind of tank and aircraft that it owns:** two medium tanks, a heavy one and an anti-aircraft tank, two fighters, an interceptor and a dive bomber.

Another one, Crossroads, is the small village of M1: rooms without bots play there, as two or three people would never meet on a large map. Vauclair Mill, Hollenfels and Saltgrave are for the night of the dead alone: they have no sides to hold, so teams are never sent there. Later candidate: the Ardennes.

**Time of day.** Every battle can be fought by day or by night (`shared/src/maps/hour.ts`). A host picks "Time": day, night, or both in turns. Quick play has them in turns, in a row of five beside the row of six maps, so that every map comes by both. By night:

- The moon lights everything a little and throws shadows. Over Berlin the sky glows from the fires.
- Street lamps burn until something breaks them. Tanks with a driver have their lamps on. Every shot lights up what is around the muzzle.
- A star shell goes up every 24 seconds over one of the places that are fought for, and burns for 17 on its parachute. Everybody sees the same ones, as they follow from the time that is left.
- Bots see 60 % as far as by day. The haze is nearer for people, too.

### 2.3 Map size and aircraft

Even a kilometre is small for an aircraft: at 40 m/s it takes about 25 seconds to cross. So there are two layers:

- **Ground area:** 1024 x 640 m on every map, full voxels, destructible. The fight on foot takes place in the middle of it, over about 350 x 350 m. Those on foot start some 160-190 m from the middle, tanks 320 m and aircraft 430 m.
- **Air area:** 150 m beyond the ground area on every side and 140 m high. The land around the ground area is made of columns 4 m wide, drawn as far as the haze lets anyone see, and indestructible. Only aircraft get there: the ground area ends in an invisible wall, and an aircraft that flies too far turns back by itself.

Aircraft fly at 27-86 m/s and turn at about 60°/s, so dogfights fit. Whoever comes in one starts in the air above their base; v1 has no take-off or landing.

### 2.4 Classes

Every class is a fixed set that is balanced as a whole. Nobody puts together their own.

| Class | First weapon (1) | Second weapon (2) | Thrown (G) | Role |
|---|---|---|---|---|
| Rifleman | Semi-automatic rifle | Spade | 2 frag grenades | Medium range |
| Shock trooper | Submachine gun | Pistol | 2 smoke grenades | Indoors, close range |
| Shotgunner | Shotgun | Combat knife | 1 frag grenade | Storming rooms and trenches |
| Support | Machine gun | Pistol | Ammo box | Suppression, supplies, building cover |
| Anti-tank | Pistol | Rocket launcher with 5 rockets | - | Hunting vehicles |
| Sniper | Scoped rifle | None | - | Long range, at most 2 people per team |

- **Choosing:** beside the Play button, remembered by the browser. A change applies at once within 6 m of the start, and otherwise with the next life. A third sniper of a team goes as a rifleman. Everywhere a class shows by what it is chosen for, so the anti-tank class by its launcher.
- **No running and gunning:** nobody fires while sprinting or right after it. Walking and jumping spread the shots and open the crosshair. Standing still brings both back within about a second, not at once.
- **Machine guns** hit hard for whoever stands, and exactly for whoever aims and crouches.
- **Blades:** the spade kills with one blow, up to 3.6 m away and even two people at once. The knife is quicker, takes 80 of 100, and kills with one stab in the back. Neither needs ammunition.
- **Striking (V):** a blow with the butt of whatever is in the hands, or with the blade itself. A heavy rifle hits harder and takes longer: 78 damage in 0.8 s for a Garand, 56 in 0.6 s for an MP 40, 48 in 0.5 s for a Luger, 96 in 1.2 s for the PTRS-41. It reaches 3.1 m, lands a third of the way through, works on the run, and breaks off a reload. Bots strike whoever is within reach.
- **Reloading** shows a bar with the seconds left, and a ring that fills around the mark for the guns of tanks and aircraft. Every weapon is loaded the way it was: clips, loose rounds, magazines, drums, belts, shells, rockets.
- **Ammo box:** stands for 90 seconds and serves its team 10 times with rockets and grenades. Bullets never run out.
- **Sandbags (F):** Support puts up 2 walls per life, 1.5 m wide and 1 m high: whoever crouches behind one shoots over it. Explosions break them. Nobody builds where vehicles and soldiers start.
- **Smoke:** hides for 14 seconds, from bots too.
- **Marking:** an enemy near the cross hairs of a scope is marked for the sniper's whole team for 4 seconds.
- **Bots** play every class but the sniper.

### 2.5 Weapons

| Role | Allies (USA) | Axis (Germany) | Comintern (USSR) |
|---|---|---|---|
| Submachine gun | Thompson M1A1 | MP 40 | PPSh-41 |
| Semi-automatic | M1 Garand | Gewehr 43 | SVT-40 |
| Machine gun | BAR M1918A2 | MG 42 | DP-27 |
| Anti-tank | Bazooka | Panzerschreck | PTRS-41 |
| Scoped | M1903A4 | Kar98k ZF | Mosin PU |
| Shotgun | M1897 Trench Gun | M30 Drilling | TOZ-B |
| Pistol | M1911 | Luger P08 | TT-33 |
| Blade | Trench knife, spade | Combat knife, spade | Combat knife, spade |
| Grenade | Mk 2 | Stielhandgranate | F-1 |

**Starting balance.** Players have 100 health. Multipliers: head x2, chest x1, stomach x0.9, limbs x0.75. TTK is the time from the first hit to the kill (close range, chest).

| Weapon | Damage | Rounds/min | Magazine | Shots to kill | TTK |
|---|---|---|---|---|---|
| Thompson | 26 | 720 | 30 | 4 | 250 ms |
| MP 40 | 34 | 514 | 32 | 3 | 233 ms |
| PPSh-41 | 22 | 900 | 71 | 5 | 267 ms |
| BAR | 44 | 600 | 20 | 3 | 200 ms |
| MG 42 | 28 | 1200 | 50 | 4 | 150 ms |
| DP-27 | 46 | 514 | 47 | 3 | 233 ms |
| M1 Garand | 50 | 240 | 8 | 2 | 250 ms |
| Gewehr 43, SVT-40 | 50 | 225 | 10 | 2 | 267 ms |
| Scoped rifles | 130 | 51 | 5 | 1 | - |
| Trench Gun | 24 x 28 | 75 | 6 | 1 | - |
| M30 Drilling, TOZ-B | 24 x 28 | 225 | 2 | 1 | - |

TTKs stay close to each other. Weapons differ in recoil, magazine, muzzle velocity and damage falloff. The MG 42 and the DP-27 are at their best when deployed. All of this is data, tuned without code changes.

**Shotguns** kill with one aimed shot within 15 m, with two of three at 20 m, and seldom at 30 m, where the pellets spread over more than 3 m and hit whoever stands beside.

**Through people:** a strong bullet goes on into whoever stands behind, and loses a fifth of its force each time. Machine guns go through one person, scoped rifles and aircraft guns through two, the PTRS-41 through four. Blocks stop every bullet.

The PTRS-41 is a rifle, not a launcher: five rounds before each reload, each worth a quarter of a rocket against armour, fired from one knee.

**Explosions** are what everybody has to respect. The damage falls evenly from the middle to the edge, and blocks in between shield from it.

| Explosive | Damage | Reaches | Kills within |
|---|---|---|---|
| Grenade | 220 | 9 m | 5 m |
| Rocket | 240 | 7 m | 4 m |
| Shell of a medium tank | 230 to 265 | 7.5 to 8.5 m | 5 m |
| Shell of a Tiger or a Pershing | 285 | 9 m | 6 m |
| Shell of an IS-2 | 400 | 13 m | 10 m |
| Bomb of a fighter | 320 to 430 | 13 to 18 m | 9 to 14 m |
| Bomb of a dive bomber | 560 to 650 | 22 to 25 m | 18 to 21 m |

They are heard before anything else: the sound of one bypasses the limiter, everything else becomes quieter for a moment, one close by deafens, and the camera shakes by how large and how near it was. How large it looks follows from its power too.

**Health:** starts regenerating after 5 seconds without damage.

### 2.6 Vehicles

Every kind has a use and a counter, and every nation builds it in its own way.

- **American** tanks aim and load quickly, and there is soon another one. Aircraft are fast and stay up the longest.
- **German** tanks have the best guns and the thickest plates, but crawl, turn their turrets slowly and are missed for long. Aircraft strike hard, but have to go home soon.
- **Soviet** tanks are fast and well sloped, but their guns hardly look down and load slowly. Aircraft turn the tightest and are made for a fight low over the ground.

| Tank | Health | Rocket from the front | Speed | Turret | Reload | Shell: front, side, rear | Back after |
|---|---|---|---|---|---|---|---|
| Sherman | 1000 | 430 | 8.8 m/s | 92°/s | 3.2 s | 290, 410, 580 | 55 s |
| Panzer IV | 960 | 366 | 8 m/s | 52°/s | 4.2 s | 350, 480, 670 | 90 s |
| T-34 | 980 | 387 | 10.6 m/s | 63°/s | 4.7 s | 340, 460, 650 | 60 s |
| Pershing | 1450 | 378 | 7.4 m/s | 57°/s | 5 s | 450, 620, 900 | 110 s |
| Tiger | 1600 | 310 | 5.6 m/s | 29°/s | 6 s | 510, 700, 1030 | 170 s |
| IS-2 | 1500 | 318 | 6.8 m/s | 38°/s | 9.5 s | 660, 900, 1200 | 140 s |
| Skink, 4 x 20 mm | 820 | 430 | 8.8 m/s | 120°/s | 4 s | 120 rounds, 10 a second | 75 s |
| Wirbelwind, 4 x 20 mm | 680 | 387 | 8 m/s | 97°/s | 4.5 s | 80 rounds, 15 a second | 90 s |
| ZSU-37 | 540 | 430 | 10.2 m/s | 103°/s | 3 s | 30 heavy rounds, 3 a second | 60 s |

Medium tanks can do everything, heavy ones hold a place against tanks, and flak tanks are for aircraft and people. Rockets from behind and dive bombers beat them all.

| Aircraft | Health | Full speed | Turning | Fuel | Guns: damage to aircraft each second | Bombs | Back after |
|---|---|---|---|---|---|---|---|
| Mustang | 390 | 66 m/s | 1 | 220 s | 240 | 2 x 500 lb | 55 s |
| Messerschmitt | 360 | 63 m/s | 1.08 | 105 s | 253 | 1 x 250 kg | 60 s |
| Yak-9 | 330 | 60 m/s | 1.24 | 130 s | 228 | 2 x 100 kg | 50 s |
| Lightning | 480 | 72 m/s | 0.92 | 260 s | 285 | - | 65 s |
| Focke-Wulf | 410 | 71 m/s | 1 | 150 s | 360 | - | 65 s |
| La-5 | 370 | 68 m/s | 1.16 | 120 s | 291 | - | 55 s |
| Dauntless | 480 | 52 m/s | 1.04 | 190 s | 168 | 1 x 1000 lb | 60 s |
| Stuka | 440 | 47 m/s | 0.98 | 120 s | 120 | 1 x 500 kg, breaks any tank | 65 s |
| Il-2 | 780 | 50 m/s | 0.84 | 120 s | 257 | 4 x 100 kg | 60 s |

Fighters strafe and bomb, interceptors hunt aircraft, and dive bombers break tanks from above. The numbers are in `vehicles/tank-traits.ts`, `vehicles/plane-traits.ts` and the arms beside them.

**No vehicle stands about.** A map says what each team has and where it arrives, and it is there once somebody comes in it. A lost one can be chosen again after the time in the table.

**Tanks**
- **Seats:** seat 1 drives and fires the main gun, seat 2 uses the machine gun on top. Playable alone: E gets in and out, 1 and 2 change seats.
- **Whose it is:** a tank belongs to whoever is in it. One that is left behind can be taken by the first to get in, enemies too. After 60 seconds alone it is gone, and its team can choose it again.
- **Blowing it up:** holding E on the way out sets a charge that goes off 5 seconds later.
- **Driving:** the driver sees the tank from behind and looks through the gun sight with the right mouse button. The turret follows the view at its own pace, and a round mark shows where the shell would land. Tanks climb one block, push through leaves and crush enemies.
- **Through walls:** a tank breaks whatever is too high to climb, as long as it is no harder than brick or stone: houses, garden walls, sandbags, trees, wagons. Concrete, steel and the ground itself stop it, and what it takes the support from comes down. Every block costs it some speed, a heavy tank less than a light one. The rule is in `vehicles/footprint.ts`.
- **Against people:** the driver is safe inside, and the whole crew dies when the tank is destroyed. The gunner looks out of the hatch and can be shot, but explosions do not reach them there.
- **Armour:** a rocket does 430 from the front, 620 from the side and 880 from the rear, before the plates of the tank take their share. What comes in at less than about 16° to a plate glances off and does 15 % of that. Ordinary bullets do nothing.
- **Inside:** whatever gets through goes on as a shell and a cone of splinters, and what these reach is broken for a while: tracks (stands still, 6 s), engine (crawls, 12 s), gun (cannot fire, 5 s), turret ring (hardly turns, 10 s), crew (loads slowly, 10 s). A hit on the ammunition does 1.6 times the damage. The crew mends all of it by itself, and signs above the health say what is broken (`vehicles/tank-insides.ts`, `tank-faults.ts`).
- **The picture of a hit:** whoever hits a tank sees it at the edge of the screen with its insides, the way of the shell, the splinters, what is broken, and what the tank has left. The server sends where and how, and the client works out the splinters with the same rule.
- **Tracers:** every second round of a flak tank is neon green.
- **Explosions:** spare friends, but not whoever caused them. A team cannot damage its own tanks.
- **Wrecks:** burn for 20 seconds.
- **The opening:** both teams' tanks roll out together as the match starts. Bots drive all but one, which waits for a person.

**Aircraft**
- **Flying:** the pilot sees the aircraft from behind. They look where they want to go with the mouse, and the aircraft turns there and leans into the turn by itself. W and S are the throttle, A and D turn the view. A round mark shows where the guns point and a square one where a bomb would fall.
- **Nothing keeps an aircraft from the ground.** Strafing, diving and ramming are up to the pilot, who is told "Pull up!" when it gets close. A dive gains speed and a climb costs it.
- **Ramming:** an aircraft that hits something goes off like a bomb. That destroys any tank but a heavy one, and the pilot dies with it.
- **Collisions:** aircraft that touch each other are both lost.
- **Fuel:** an aircraft without it can only glide.
- **Service:** flying low over their own base fills the tanks within 4 seconds and mends the aircraft within 12. There is no landing.
- **Bailing out:** E leaves the aircraft, but only over the ground area. The parachute opens with Space, or by itself 26 m above the ground. The aircraft crashes.
- **Shot down:** whoever hit an aircraft in the last 8 seconds before it crashes has shot it down. Small arms do a little and a tank shell destroys it.

**Fixed guns**
- **Flak gun:** turns all the way around. Its shells burst within 1.5 m of an aircraft and do 60.
- **Whoever points a gun at the ground** stands up behind it and sees over its shield (`gunnerEyes`).
- **Machine-gun nest:** rules a street, 54° to each side. It cannot be raised at aircraft.
- Whoever steps up to one can fire it, whichever side set it up. The gunner stands in the open. The guns themselves cannot be destroyed, so that no team loses its defence against aircraft for good.

**Thrown and carried**
- **Grenades:** G readies one and letting go throws it, whatever is in the hands. It bounces, rolls, and goes off 3.5 seconds after the throw. It kills within about 5 m and hurts up to 9 m away.
- **PTRS-41:** weaker than a rocket, but faster and more accurate. The RPG-43 makes up for it at close range.

After v1: jeeps, half-tracks, the United Kingdom, Italy and Japan.

### 2.7 Symbols

No swastikas, SS insignia or images of leaders. The Balkenkreuz for Germany, the red star for the USSR and the white star for the USA are recognisable enough. Each side wears its own everywhere: in the lobby, on the map, in the standings and on its vehicles. The swastika is a legal risk in Germany and a problem on game platforms. The server refuses foul names and asks for another one: long words are found anywhere in a name, short ones only as words of their own, so that Scunthorpe and Sikorsky may play. The list is in `packages/server/src/match/bad-words.ts` and covers English and Turkish well, German and Russian barely. There is no chat.

### 2.8 Moving about

- **Ladders** hang on walls. Walking towards the wall climbs, walking away from it goes down, also for whoever steps off the edge above. A jump lets go. A ladder has no blocks: it lasts as long as its wall.
- **Vaulting:** a jump clears 1 m. In front of something up to 1.5 m high, or a tank, the same key jumps higher. So a wall of 3 blocks means "over here", and one of 4 means "not here".
- **Falling** costs nothing up to 3 m, half the health at 6 m, and kills from 9 m. Ladders and parachutes break a fall.
- **Tanks** can be stood on, and carry whoever does. The player at a computer sees the tank under them where it is for them, a little ahead of what others see.
- **The dead** lie still. Nothing pushes them.
- **Friendly fire** is off unless whoever creates the room turns it on. It never gives points. Bots then hold their fire while a friend is in the way.

## 3. Visual style

- **Low resolution:** the scene renders at 720 pixels high and is scaled up with `nearest` filtering. Options: 360, 540, 720, 1080. The HUD always stays at full resolution.
- **Why 720:** a player 100 m away is about 13 pixels tall at 720p, 10 at 540p and 7 at 360p. 540 was the default until soldiers got faces and tanks got links, which it cannot show. On a 4K screen each of its pixels was a block of 16.
- **Colour:** a limited palette per map, light dithering, 16x16 block textures.
- **Light:** one directional sun with shadows, ambient occlusion baked into block corners, distance fog, and a sky with a sun, or with stars at night. Each climate has its own colours for all of it.
- **Shadows** come from two maps (`packages/client/src/scene/sun`): a large one of the land, drawn again only when blocks change, and a small one around the player for all that moves, drawn every frame. The settings can switch them off. Nights have none, as their light comes from lamps.
- **Voxel sizes:** world 0.5 m, vehicles 0.1 m, characters 0.06 m, held weapons 0.02 m.
- **Animation:** no skeletons. Head, torso, arms and legs are separate rigid parts moved by code, with elbows, hips and feet. Soldiers step the way they go, kneel, brace themselves on landing, flinch and fall in one of three ways. All of it is worked out from what the server sends anyway, so it costs no traffic. Weapons have parts of their own, such as a magazine and a bolt.
- **Hands:** a movement is a list of places, each with its share of the time. Both arms reach from the shoulder to wherever the hands are, with a bend at the elbow, so an arm never comes loose from the body.
- **Springs** (`scene/spring.ts`) give things weight: the weapon in the hands, the head of the player, the hull of a tank. They swing alike at any frame rate.
- **Tanks** roll on wheels that turn and tracks whose links move, each side for itself. The hull rests on springs above them: it lifts when the tank drives off, dips when it stops and rocks from its gun. Links are drawn only for tanks nearby. None of this moves the tank that is hit or stood on.
- **Telling teams apart:** uniform colour and silhouette: olive jackets and round helmets for the Americans, field grey for the Germans, long tan coats and grey fur hats for the Soviets.
- **Telling vehicles apart:** each one is built after its original and known at first glance by its outline: the tall round Sherman, the flat box of the Tiger, the sloped T-34, the twin booms of the Lightning, the bent wings of the Stuka.
- **Names** show above friendly players.

## 4. Technical architecture

### 4.1 Technology choices

| Layer | Choice | Reason |
|---|---|---|
| Language | TypeScript 7 | Client and server run the same simulation code |
| Rendering | three.js 0.188, `WebGLRenderer` | WebGPU has no proven advantage for our scene, and slowdowns are reported in scenes with many meshes |
| Client build | Vite 8 | Fast development, worker support |
| Server | Cloudflare Durable Objects, one per room. Fallback: Node 24 on a VPS | No maintenance, close to free when idle. Details in 4.9 |
| Network | WebSocket, binary protocol | Works everywhere. The transport sits behind an interface |
| Physics | Our own code | See below |
| Lobby API | Hono, Zod | Small, typed, runs on both Workers and Node |
| Menus | Preact. The HUD is plain DOM | Lightweight |
| Audio | Web Audio | Positional audio is built in |
| Tests | Vitest, Playwright | |
| Linting | Biome, Oxlint (type-aware rules) | Details in 4.10 |

**Why no physics engine:** client prediction replays past inputs on every correction. In a general-purpose engine that means simulating the whole world again, and every explosion would rebuild a collision mesh. AABB and ray tests on a voxel grid are both simpler and very fast.

**Why WebTransport comes later:** every major browser has it since Safari 26.4, but Node has no built-in support, and using it might force us onto a VPS. The weakness of WebSocket is short stalls on packet loss. We measure that with real players and change the transport if needed.

### 4.2 Repository layout

```
packages/
  shared/    simulation, voxel world, protocol, weapon and vehicle data (no DOM, no Node)
  client/    rendering, input, audio, HUD, menus, prediction
  server/    match core (platform-independent), bots, lag compensation, lobby, Cloudflare adapter
  tools/     map compiler, model builder, load test, music
  site/      the website on rookmarch.party
content/
  maps/      height maps, building placement, spawn areas
  models/    voxel models defined in code
docs/
```

Rule: `shared` imports only itself and Zod. Game rules live there and nowhere else.

### 4.3 Voxel world

- 2048 x 128 x 1280 blocks. At 1 byte each that would be 335 MB, so chunks are packed (`packed-chunk.ts`): a chunk or a layer of one material is a single number, and where at most 16 materials meet, two blocks share a byte. The maps take 10-24 MB. A chunk is unpacked when something in it breaks.
- Maps are built from code on both sides, within 1-1.5 s, so nothing of them is downloaded. Several matches may share the 128 MB limit of Durable Objects, and rooms on the same map share it until something breaks.
- 1024 chunks of 32³ blocks. Empty and fully buried ones are not drawn.
- Meshing (greedy meshing + ambient occlusion) runs in a Web Worker.
- Bullets and line of sight use a DDA ray through the grid.

### 4.4 Destruction

Every explosion has a power and every material a resistance. Power drops by 0.5 per block. A block breaks when the remaining power exceeds its resistance.

| Material | Resistance | | Explosive | Power |
|---|---|---|---|---|
| Foliage | 0.5 | | Grenade | 2.5 |
| Wood | 1 | | Rocket | 5 |
| Roof tile | 1.5 | | Tank shell | 6 to 9 |
| Snow | 2 | | Aircraft bomb | 8 to 13.5 |
| Plaster | 2.5 | | | |
| Brick, stone, sandbags | 3 | | | |
| Soil, grass, gravel, ice | 3.5 | | | |
| Concrete | 5 | | | |
| Core | Unbreakable | | | |

Example: in a brick wall a rocket opens a hole of 2 m radius and the shell of a Tiger one of 4 m. A grenade does nothing to brick and breaks 1.5 m of wood. Steel resists with 4.5. The edges of holes are ragged by up to half a block, by a rule and not by chance.

- **Synchronisation:** the server sends the explosion itself, not a list of blocks (tick, shooter, weapon, position: 13 bytes). The client runs the same integer arithmetic and reaches the same result.
- **What a tank breaks** cannot be worked out by the others, who see it only now and then, so the server names the blocks (5 bytes each, in the tick in which they break). What falls after them everybody works out. The driver's own client breaks them at once by the same rule, or it would predict a tank that stops at every wall. When the server's news comes, it puts back what it has broken by itself, applies the news, and breaks again what the server has not answered yet (`client/src/play/ruins.ts`).
- **When it shows:** the client breaks its blocks as soon as it hears of an explosion, because movement depends on them. It draws that only once the rocket or shell is seen to arrive, as the server is ahead of what is shown.
- **Verification:** four times a second the server sends the checksum of one damaged chunk, each in its turn. A client whose chunk differs asks for it and gets it again.
- **Late joiners:** receive only what the damaged chunks have lost. After 400 explosions that is about 30 KB.
- **Floating pieces:** after an explosion a search runs from the blocks around the hole. Pieces no longer connected to the ground are removed, and their rubble falls as a visual effect that hurts nobody.
- **Craters:** at most 1.5 m deep, so the map stays playable, and they slope by one block every two blocks, so that tanks and people get out again in any direction.
- **What stands on broken ground:** flak guns sink with it. Tanks and people fall by themselves.
- **Repair:** nothing is repaired during a match. A new match starts with a whole map: the server repairs its world and tells the clients to do the same.

### 4.5 Network model

The server is the only authority. The client sends nothing but input.

| Parameter | Value |
|---|---|
| Simulation | 60 Hz, fixed step |
| Snapshots | 30 Hz, complete each time |
| Interpolation delay | 100 ms, up to 250 ms when packets are held up |
| Lag compensation limit | 250 ms |
| Download target | At most 25 KB/s per player |

1. **Prediction:** the client moves its own character and the tank or aircraft it steers immediately, with the same code as the server. If the server's result differs, it corrects and replays the pending inputs.
2. **Interpolation:** other players are drawn smoothly, a little in the past. The delay follows the network: a lost packet holds up everything behind it for about 200 ms.
3. **Lag compensation:** for people, tanks and aircraft alike, every packet of commands says which tick of the others its player was seeing. The server starts a shot at that moment, at most 250 ms ago, and moves the bullet from there to the present at once. After that it flies in real time.
4. **Bullets:** travel with real velocity and drop. The client shows the tracer at once; only the server confirms a hit. Shots stray at random, but by a rule that client and server share, so both see the same bullet.
5. **Quantisation:** 16 bits per position axis, about 1.2 cm of precision over 768 m. A player's own state is sent exactly (32-bit floats), so that prediction and server agree to the bit.
6. **Late commands:** the server plays a player's commands in order, one per tick, and up to 250 ms of held-up ones at double speed. Nobody gets more ticks than the match has. If the server itself stalls, the match catches up to 250 ms; what a player sent beyond that is dropped at once, so that nobody stays behind. After 250 ms of silence the body stops.

**Why complete snapshots:** with 24 players who shoot, 6 tanks, 6 aircraft and 6 fixed guns, everything together takes about 22 KB/s per player, still below the target. Deltas would add acknowledgements and history for nothing.

**Trying a bad network:** `?lag=150&loss=2` in the address adds 150 ms to the round trip and loses 2% of the packets. `pnpm --filter @rookmarch/tools load-test` fills a room with 24 fake players and checks the limits below and in 4.9.

### 4.6 Bots

Bots run on the server and give the same commands as players, so no rule is different for them. They fight as infantry, drive tanks, ride along in them, fly, and man the fixed guns.

- **Next match:** where the next map belongs to other countries, everybody changes to the one on their own side of the map. Friends stay together, and bots get new names.
- **Filling up:** while at least one person is there, bots bring both teams to 12. One leaves for each person who joins and comes back when they leave. Teams are balanced by people alone. Quick play always has regular bots. In a room with a host there are only those the host has added, and they give way to people in the same manner.
- **Difficulty:** recruit, regular, veteran and ace. They differ in how steadily and quickly a bot aims, how far it sees, how soon it notices and how long it hesitates, never in what its weapons do. In matches of 12 against 12, regulars get a third to almost half of the points against veterans.
- **Finding the way:** a grid of square metres holds the lowest floor of the map, so bots do not go upstairs. For each of the 17 to 19 places worth holding and each flak gun, one search finds the distance of every cell, and any number of bots follow it for free. A search is spread over several ticks.
- **What changes:** a blast updates the cells it touched, and cells under vehicles are closed. The ways are found again at most every 2 seconds.
- **Fighting:** they see what is in front of them and not behind walls, and hear shots within 40 m. They need time to react, their hands sway, more so at first, and they fire in bursts. Each has a skill of its own. They fire rockets at crewed tanks and throw grenades after enemies who hide and at several who stand together. Badly hurt or with an empty magazine they get behind cover, and they go after whoever gets out of sight. Teams spread out over the places worth holding, most of them around **the front**: one of the three zones, another one every 70 seconds. Without it 24 people hardly ever meet on maps of this size.
- **Driving:** tanks have a grid of their own, of ground wide and flat enough for them. A driver goes from one post to the next, stops to fire for at most 7 seconds, and backs out of wherever it gets stuck. After five attempts in a row the crew gets out. Flak tanks look for aircraft first and leave other tanks alone.
- **Riding along:** a bot at the base gets into the hatch of each tank that has just come. If there are other people in the team, that seat is left to them.
- **Fixed guns:** someone near is sent to a flak gun when enemy aircraft are up, to a machine gun when enemies come in front of it, and to a heavy gun when it can reach a tank. They leave after a while without a target.
- **On foot:** no more than half of a team is busy with vehicles and guns, and 40 % where zones count. Before that rule two thirds were, as there is so much to drive, and hardly anybody died of a bullet.
- **Flying:** each team keeps the aircraft it has in the air, but leaves the fighter to people. A pilot with bombs looks for tanks first, then for people on foot; one without goes after other aircraft. They weave, pull up before the ground, get out of each other's way, and go home for fuel and repairs. Two to four aircraft are up at a time, each for a minute or more among regular bots.
- **At the sky** bots fire in salvos with long pauses, at every difficulty. Otherwise nobody stays up for longer than 20 seconds, and there are no dogfights.
- **Cost:** 24 bots take about 1 ms per tick, and under 3 ms in 99% of the ticks. A large bomb takes about 15 ms once, most of it for finding out what has lost its support.
- **Pace:** bots alone get about 40 points a side in the first four minutes, so a match takes 12 to 15 minutes. They kill at 25-40 m and need about 20-30 s from their start to the first shot (medians, all six maps).

### 4.7 Cheat prevention

- Movement, ammunition, fire rate and damage are computed on the server. That rules out speed, infinite ammo and teleport cheats.
- The position of a distant enemy behind walls is not sent, which makes wallhacks less useful.
- Aimbots cannot be fully prevented in a browser. We use statistical flags and vote-kick.

### 4.8 Performance budget

Reference devices: an M1 MacBook Air and a laptop with Iris Xe graphics.

| Measure | Target |
|---|---|
| Frame rate | 60 fps at 720p, or at 540p on the slower of the two |
| Draw calls | Under 300 |
| Triangles | Under 1 million |
| Explosion to updated mesh | Under 50 ms |
| First download | Under 15 MB |
| Server tick | Under 4 ms with 24 players (of 16.6 ms available) |

Measured on 28 December 2026 on the owner's Mac with 24 soldiers, by night, when lamps, flares and the moon are drawn too: 60 fps in Berlin and in Mortain, about 2 ms of script a frame (2.8 ms in the slowest twentieth), 230-240 draw calls, 530,000-610,000 triangles. A tick of the server with 24 bots takes 1.3-1.6 ms on the same machine. Three rules keep it there: the map and the shadows of the land are drawn again only where blocks have changed, only the parts of buffers in use are sent to the graphics card, and models that nobody shows cost no draw call.

### 4.9 Hosting

**Decision: Cloudflare first, a VPS if that fails.** We expect about 10 hours of play per month in total at the start.

- **Addresses:** `play.rookmarch.party` is the game, with the lobby and the rooms on the same address. `rookmarch.party` and `www.rookmarch.party` show the website. That is a Worker of its own (`packages/site`), so that changing it never disconnects a match. All it does is leave one address for every page: `www` and a missing slash at the end lead there for good. An invite link typed without `play.` is sent on to the game.
- **Website:** a static page for every weapon, class, vehicle, map and kind of dead, and a field manual. The build writes them from the armoury and the tables of the game, so a new weapon or a changed number gets there by itself. Only a new map needs a text of its own (`map-stories.ts`). The models can be turned with the armoury's own code, which loads when one comes into view. Without a script there is a picture. All that belongs to the Night Shift (its own pages, its maps, guides and weapons) is shown in other colours, with stars and a torch that follows the mouse: a page says so itself with `isAtNight`.
- **Being found:** every page has a title and a description of its own (built in `src/discovery`, with the real name of a thing, as people search for "Bf 109" and not for "Messerschmitt"), structured data, a share card and a Markdown version for language models, listed in `/llms.txt`. Weapons and machines also have the history of the real one, and the manual has guides, because a page with nothing but our numbers is not worth finding. A release compares what each page says with what is online, dates the changed ones in the sitemap and reports them to IndexNow. Invitations (`/r/…`) are not indexed.
- **Headers:** `_headers` of both lets a page run and load only what comes from its own address and Cloudflare's visitor counter, and nobody may put it into a frame. A game portal that wants to embed the game needs an exception there (`frame-ancestors`, `X-Frame-Options`).
- **Account:** everything runs in an account of its own on the Workers Paid plan. Wrangler signs in to it with a profile named `rookmarch` that is bound to this folder.
- **Client:** a static build on Cloudflare.
- **Lobby:** a Worker written with Hono. It opens rooms, finds one for quick play and passes the WebSocket on to the right room. Hono also runs on Node, so it survives a move to a VPS.
- **Match:** one Durable Object per room, with a European location hint. No framework: plain WebSockets and our own loop. The loop stops when the room is empty.
- **Cost:** 10 hours of a full 24-player match at 60 input messages per second is about 2.6 million requests, roughly $0.25 on top of the $5 Workers plan. A VPS would cost a fixed €8 or so per month for the same use.
- **Versions:** client and server carry the same protocol version. An outdated client is told to refresh the page.
- **While a release spreads** over Cloudflare, for a minute or two, some places hand out the former page and some do not have the new files yet. So a release takes the files of the last three along (`packages/tools/src/hosting`, listed in `releases.json`), a missing file is answered with a 404 that nobody keeps, and a page that misses a part of the game says so and loads itself again (`packages/client/public/start.js`).
- **Known drawback:** deploying a new version disconnects running matches, so we deploy when nobody is playing.
- **Database:** none. Without accounts or progression there is nothing to store.

**Measured on Cloudflare itself** on 27 December 2026, with 24 fake players for 30 seconds on play.rookmarch.party. Cloudflare stays. Should one of these fail later, we move to a Hetzner VPS with Cloudflare in front:

| Measure | Limit | Measured |
|---|---|---|
| Tick stability | 99% of ticks within 8 ms of their scheduled time | 0.7 ms |
| Round trip from Türkiye | Median under 80 ms | 67 ms, 99% within 104 ms |
| Download per player | At most 25 KB/s | 21.8 KB/s |
| Memory per match | Under 40 MB | Not measured there yet |

The match core knows nothing about the platform. The clock, connections and logging are passed in, so a move replaces only the adapter.

### 4.10 Code rules

A strict rule set, carried over from an earlier project and set up in M0:

- `tsconfig.base.json`, Biome and Oxlint settings, custom rules against string comparisons and swallowed rejections, and `no-suppressions.sh`.
- `CODING_STANDARDS.md`: fixes, comments, types and failures.

Additions for the game:

- `shared` cannot use three.js, the DOM or Node.
- `Math.random` and `Date.now` are banned in `shared`. Randomness comes from a seeded generator and time from the tick count.
- Destruction uses integer arithmetic only; `Math.sin` and the like are banned there.
- Voxel arrays are read through a single access module.
- Game packets are validated by a hand-written, bounds-checked reader. Zod is for the lobby and map files.

## 5. Content production

- **Models are defined in code.** Weapons, vehicles and buildings are assembled from boxes and layers in TypeScript files. They are tracked in Git and need no external tool. MagicaVoxel (`.vox`) files can be imported too.
- **Model viewer:** a development page that shows any model on a turntable.
- **Maps:** built in code in `packages/shared/src/maps`, from a height function, lists of places and the pieces in `kit`. Client and server build the same world in 1 to 1.5 seconds, so no player ever downloads a map. A server at Cloudflare took 5 to 16 seconds for it, with what bots must know of the ground. So the release script works all maps out beforehand and puts them online as files of 1 to 2 MB (`cloudflare/arenas.ts`), which a room opens in about 20 ms. Without these files, as in development, it builds them itself. `packages/server/test/maps` holds every map to the rules of [MAPS.md](MAPS.md).
- **Audio:** until M11 the browser synthesises the sounds. Loud moments are levelled as a whole, and beyond 40 sounds at once the quiet ones are left out: too many at a time crackled. Then CC0 recordings. The source and licence of every file are kept in `content/audio/LICENSES.md`.
- **Music:** all of it is our own. The scores are written as code in `packages/tools/src/music`, where a synthesiser plays them into MP3 files. No real anthem, march or song is quoted: several from that time are banned in Germany, and the rest would need a licence. Every faction has an anthem. It is heard in the lobby, at the start of a match, every few minutes during it, and without a break near its end. The winner's anthem is heard with the result. A night has one piece for the waves, one for the bosses and one for the rest between the waves, and the menu has a theme. A file is loaded only when it is needed, and not at all while the music is turned off. Effects and music each have a volume of their own.

## 6. Roadmap

Ordered by risk: first the parts that could sink the game (networking, destruction), then content. Every milestone ends in something that runs.

| Milestone | Contents | Done when |
|---|---|---|
| **M0 Skeleton** | Monorepo, lint and type rules, build, tests, CI, an empty scene, joining a room by quick play, code or link | One command starts client and server, and CI is green |
| **M1 World and movement** | Chunks, meshing, pixelated rendering, walking, sprinting, jumping, crouching | A test map can be explored at 60 fps on the reference devices |
| **M2 Network core** | Authoritative server, prediction, interpolation, a simulated-latency tool | Your own movement stays smooth at 150 ms latency and 2% loss. The hosting (4.9) was settled by a trial on Cloudflare later |
| **M3 Shooting** | 2 teams, one rifle, bullets, lag compensation, health, death and respawn, a basic HUD | Hits feel right at 150 ms latency, and shooting is fun for a few minutes |
| **M4 Tanks** | Driving, turret, main gun, armour, seats, a rocket launcher against them | Driving stays smooth at 150 ms latency |
| **M5 Air** | Flight model, machine guns, bombs, outer terrain, anti-air guns | A new player flies without crashing on the first try |
| **M6 Destruction** | Explosions that breach blocks, grenades, chunk synchronisation, late joining | Every client has the same checksums after 200 explosions |
| **M7 Full match** | Score, scoreboard, match flow, bots, submachine gun and machine gun | **First full match** with friends |
| **M8 Classes** | Classes and their weapons for the Allies and the Axis, equipment, no running and gunning | Every class of 2.4 has its place in a match among bots |
| **M9 Movement and feel** | Part A of 6.1 | A round on foot feels right to the owner |
| **M10 Vehicles** | Part B of 6.1 | Every vehicle type has a use and a counter |
| **M11 Maps and factions** | Part C of 6.1, the Comintern, 3 maps, recorded audio | The v1 list in section 2 is complete |
| **M12 Co-op** | Part D of 6.1 | Friends finish a mission and a night of zombies together |
| **M13 Release** | Lobby polish, balance, settings, tutorial hints, monitoring | A closed test with 24 real players runs without problems |

Vehicles come before destruction and full matches because they are what sets the game apart. Shooting comes before them because tank guns, aircraft guns and rockets all build on bullets, damage and respawning.

After M3 we stop and play for a few minutes. Bad gunplay is fixed before vehicles build on it.

### 6.1 The owner's notes after playing M7

Taken down on 2026-12-27. Each part is planned when its milestone starts.

**A. Movement and feel (M9): done.** The rules are in 2.8.

**B. Vehicles (M10): done.** The rules are in 2.6. Separate places for tanks and aircraft come with the maps.

**C. Maps (M11)**
- Much larger and much more detailed maps. Research, measurements, layouts and decisions are in [MAPS.md](MAPS.md). Done: a world of 1024 x 640 m, and six maps that fill it. The large maps take turns in every room, from a random one on; whoever creates a room may choose one map instead, also Crossroads, which suits a few people without bots.
- Separate places where tanks and aircraft start, from which they come into the battle.

**D. Co-op (M12)**
- Campaign missions against bots, in the manner of Ravenfield.
- Zombies, alone or together: waves, points spent in a store between them (MW3 Survival, Black Ops Zombies), and mini bosses in the manner of Left 4 Dead 2. Designed in [ZOMBIES.md](ZOMBIES.md), which also says how far it is built. The menu calls it Night Shift. Since 28 December 2026 it has 100 waves, 38 kinds of dead, 29 weapons of its own, and three walled maps whose quarters people open with their points; section 0 there describes it.

## 7. Risks

| Risk | Response |
|---|---|
| Few players, empty matches | Bots from M7 on. Few open matches at a time, so players are not spread thin |
| Vehicles crushing infantry | Few vehicles, anti-tank weapons on every team, kill data per vehicle |
| Clients diverging after destruction | Integer arithmetic, hash checks, automated determinism tests |
| WebSocket stalls | A replaceable transport, measured on real networks before the first match with friends |
| Low frame rates on weak laptops | A performance scene measured at every milestone from M1 on |
| Durable Objects failing to hold 60 Hz | Measured on Cloudflare before the first match with friends, with the VPS as the fallback |
| Growing scope | The v1 list is section 2. New ideas go under "after v1" |

## 8. Out of scope for v1

A three-sided mode, mobile, gamepads, voice chat, cosmetics sales, naval vehicles, a map editor.

Accounts, levels and progression are not postponed; they are left out on purpose.

## 9. Sources

- [three.js WebGPURenderer manual](https://threejs.org/manual/en/webgpurenderer.html)
- [WebGPURenderer slowdown in scenes with many meshes](https://discourse.threejs.org/t/webgpurenderer-2x-slower-cpu-and-5-10x-slower-first-frame-than-webglrenderer-on-many-mesh-scenes-r183-same-on-both-backends/91904)
- [Durable Objects pricing](https://developers.cloudflare.com/durable-objects/platform/pricing/)
- [Hetzner Cloud review and prices](https://betterstack.com/community/guides/web-servers/hetzner-cloud-review/)
- [WebTransport browser support](https://caniuse.com/webtransport)
- [WebTransport reaching Baseline](https://webrtc.ventures/2026/04/webtransport-is-now-baseline-what-it-means-for-real-time-media/)
