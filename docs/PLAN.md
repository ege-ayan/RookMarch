# Rookmarch: Game and Technical Plan

An online 12v12 WW2 team shooter with a voxel, pixelated look that runs in the browser.
Last updated: 2 January 2027

## 1. Settled decisions

| Topic | Decision |
|---|---|
| Name | Rookmarch. The repository is RookMarch, and its packages are `@rookmarch/*` |
| Licence | MIT |
| Purpose | Like Krunker: open a link, play within seconds, unwind, leave |
| Match structure | 2 sides per match; the map decides which two |
| Factions | Axis, Allies, Comintern (all three in v1) |
| Modes | Zone capture, which is what everybody plays who has not chosen, and team deathmatch, 12v12. Tank football, 5v5 (2.1). Several modes against the dead are being made, beginning with Last Stand for up to ten people ([ZOMBIES.md](ZOMBIES.md)). Nobody can choose those yet |
| Players | 12v12, 5v5 in tank football; bots fill empty slots |
| Entry | No accounts. The player types a name and joins |
| Progression | None. No levels, unlocks or lasting statistics; every match starts from zero |
| Destruction | Partial: explosives and tanks breach structures, bullets break nothing, deep ground and core structures never break |
| Feel | Battlefield 1942 / BF1: bullet drop, simple vehicles, regenerating health |
| Platform | Desktop browsers with keyboard and mouse, in a window of at least 1100 × 560 pixels. No mobile: phones, tablets and smaller windows get a notice instead (`packages/client/src/desktop`) |
| Language | Everything is in English: the game, documentation, code and comments |

## 2. Game design

### 2.1 Match flow

1. The player types a name. Only their own browser remembers it.
2. They enter a room in one of three ways, and teams are balanced automatically:
   - **Quick match:** joins a public room with a free slot, or opens a new one. Always zone capture. There is nothing to prepare, so it leads right to the map (3).
   - **Room code:** 5 characters. Letters that look like a digit (O, I, L, Z, S, B) are never used.
   - **Invite link:** `/r/CODE`. Asks only for a name and goes straight into the room.
3. The map of the battlefield opens, with the score above it. Beside it are two choices that are always made: who the player is, one of their five loadouts (2.4), and what they go in, on foot or in any tank or aircraft of their team. Each of those has a picture, what it is for, and how many there are or how long until the next. Below the map lies what goes with that: the strengths of the vehicle, and the four weapons of the loadout, which are changed right there, also for somebody in a vehicle, as they may have to get out of it. While a vehicle is chosen, only the base is open on the map. A pointer chooses; the number keys do the same for the vehicles. "Go into battle" says what has been chosen and lets the player in, and nothing else does.
4. The first team to 150 points wins, or the leading team after 15 minutes. A host may set 50 to 600 points and 5 to 45 minutes instead. With so many points each the fight goes on until one team leads; when the time is up, equal points are a draw.
5. The result, the scoreboard and a summary show for 15 seconds, in which nobody can be hurt. The summary names the player of the match, the place and the deeds of the player at this computer, and the rarest of their medals. Then the next match starts with everyone at their base; a room with several maps takes them in turns, and everyone loads the next one while the result shows.
6. When the last person leaves, the match starts over for whoever comes next.

**The menu** has four buttons: Quick match, Custom lobby, Armoury and Settings. Below them there is only the field for a room code, and above it how many people are playing now, in all rooms together. It says so only while there is somebody, and asks again every 30 seconds. It goes on where the loading screen ends (`packages/client/src/menu`): the same staff map by lamplight, on which the rook, once it is built, moves aside and grows. The lamp follows the pointer, and the bricks put themselves together to whatever the pointer is on, such as a flag for the custom lobby. All of it is drawn by code on a flat canvas, and the picture of the game rests meanwhile. For people whose system asks for less movement nothing moves by itself.

**A room of one's own** has a host: whoever came first, and after them whoever came next. Everybody meets in the lobby of the room, which has a side of the field on each side, the player's own soldier in 3D between them, and the rules below. A row of marks says how many of the places people and bots have. There

- the host picks the game, the map, the time of day, how long a match is, how many points win it, friendly fire, and whether strangers may join by quick match once it runs,
- the host says how many bots a side has and how good they are (4.6), for all of them at once. Each can also be set up on its own, with a kind of loadout too, and is then left as it is until the host says otherwise,
- everybody picks and fills their loadouts, and changes sides as long as there is a place,
- the host starts the match, may end it and come back to the lobby, and may send people away.

Only the host sees what only the host can change; everybody else reads the same rules as plain text.

**Esc during a match** opens a menu and not the lobby, as nobody there prepares anything. The battle goes on behind it, which the menu says. It leads back, to the weapons, to the players of both sides, to an invite link, to the settings and out of the room; the host can also end the match for everybody, which it asks twice about. Beside that stands how the match goes: the score, who holds what and what that is good for, what the player has done, and the loadout of their next life. Loadouts, sides and bots can be changed there at any time, and the rules stay as they are. Against the dead there is no other side and there are no bots, so neither the lobby nor the menu offers any. A quick match has no host: bots fill it, strangers may only change to the smaller side, and they vote about each other.

Every weapon and vehicle of a battle is available to everyone from the start. The **armoury** in the menu shows all of them in 3D with their numbers. Those are read from the game's own tables, so they cannot be wrong.

**Who stays away:** in a room that strangers can join, whoever touches neither mouse nor keyboard for 150 seconds is asked whether they are still there, and leaves the room 30 seconds later, so that a bot takes the place (`packages/client/src/room/absence.tsx`). A computer that sends nothing at all for 90 seconds is dismissed by the server. Nobody waits longer than 25 seconds at the start of a match for people to choose a vehicle before bots do.

**A lost connection** does not end the visit: the page says so, tries again by itself, and puts the player back into the same room, on the side they had if there is a place.

**Sending somebody away:** in a room with a host the host does it. In a quick match, which has none, everybody has one vote, in the list that shows while the mouse is free. Somebody leaves once more than half of the others want it, and at least two of them, and cannot come back to that room under the same name.

**Choosing from a list:** maps and weapons are chosen from a list of our own, with a picture of each and a few words about it (`packages/client/src/picker`). The browser's own lists look foreign and show no pictures. The pictures are drawn from the models of the game by the studio of the website.

**On the screen in battle:** what the player fights with stands on the lower right: the weapon in their hands, its rounds, and below them everything they carry, each with its key. On the lower left is what they live by: health, and above it the state and the dials of their vehicle. The score, the clock and the zones are at the top. These corners are darkened a little in place of boxes, so that the battle stays in sight behind them. What a key does is only said where it is of use, and the keys of an aircraft only for the first ten seconds in it.

**Around it:** the frame rate and the ping stand in a corner, and each can be switched off in the settings, like the shadows. The settings also hold the field of view, the key of every action, and the speed of the mouse, with one of its own for aiming. Alt+Enter or the settings fill the whole screen. The view follows the movement of the mouse itself, without the acceleration of the system: while the pointer is locked, browsers on Windows now and then report a jump of the pointer that nobody has made. Without it a mouse of 1600 dots or more turns several times as fast as the pointer of the system suggests. So the speed goes from 0.01 to 3 on a scale on which every step is the same share, and begins at 0.35 on Windows (`packages/client/src/settings/sensitivity.ts`).

**Loading:** at first a screen with a bar covers everything until the font, the pictures, the first map and the shaders are there (`packages/client/src/loading`). `index.html` shows the same screen before the script has arrived. A match whose map is not there yet waits behind the same screen, with the name of that map. The screen waits for the picture of the map on paper too, which the worker draws right after the map. In a lobby nobody has to wait: the map is built while people choose, so that the match begins at once.

**On the map:** a corner of the screen shows the surroundings, and M the whole map, with the land around the world drawn too, so that nothing is black; at the base M also changes the choice of vehicle. Friends always show. An enemy shows while the player or anyone on their side has them in sight: within the view of a living friend, with neither blocks nor smoke between them, and near enough: 130 m for a soldier, 260 m for a tank, 450 m for an aircraft. By night these are 40 % of that for whoever shows no light, and 130 % for whoever does (`CLARITY` in `shared/src/maps/hour.ts`, which bots go by too). Out of sight they fade away within 3 seconds, where they were last seen. Tanks and aircraft show by their own icons. So do the boxes of ammunition, the strongholds and the light vehicles that wait for somebody.

**Pointing out a place:** T or the middle mouse button marks what the player looks at, or the place under the pointer on the open map (`shared/src/beacons.ts`). Their team sees it in the world and on the map for 14 seconds, one place for each person. Bots listen, but not too much: up to three who have nothing better to do and are within 170 m go there, each with a chance of 60 %, and a zone that somebody has pointed out counts as 70 m nearer when they choose one.

**People among bots:** real players are marked as such in the standings. Those of the player's own side are green on the map, and their names and distances stay on the screen wherever they are, at its edge when they are behind. Enemies who are people look like any other enemy, or the map would give them away.

**Kills** are reported at the top right: who, with what, whom. Every weapon and vehicle has its own icon, and so has every way to die: a head shot, a blade, an explosion, fire, a crash, a fall, being run over. The icons are pixel art made in code (`packages/client/src/icons`).

**Medals:** whoever kills reads so in the middle of the screen, and below it for what they get a medal: one of 46, from "Double kill" to "Duck hunt" for an aircraft that falls to a rifle. Each has an icon, a colour by how rare it is, and a sound that is heavier the rarer it is. The server decides (`server/src/match/honours.ts`) and tells only the player concerned. Of one deed only the most important one shows, and never two at a time: the next waits until the last is gone. What came while the page was hidden or the mouse was free is dropped, as it would all come at once. A series breaks off after 5 seconds without a kill.

**Titles:** whoever keeps doing the same thing gets one of 15 for the rest of the match, such as Tank Hunter for two tanks destroyed on foot. It shows beside their name in the standings, and everybody is told. In matches between bots most people end without one, which is how it should be. Both are for the moment only, so nothing here is progression. All numbers are in `shared/src/honours.ts`.

**Score:** in a team deathmatch a kill gives a team 1 point. Destroying a crewed tank or aircraft gives 1 more, on top of the point for each person in it. It used to be 3 and 2, which made hunting vehicles the point of the game. Empty vehicles give nothing.

**Zone capture** is the usual game: a battle for three flags instead of kills (`shared/src/zones.ts`). A host may choose a team deathmatch for a room instead.

- The zones A, B and C are circles 9 m in radius, on every battle map: one near each side and one in the middle, always where the bots fight anyway. The map, the edge of the screen and signs in the world show the way.
- Whoever stands in one on foot takes down the enemy's flag and then raises their own. Each way takes one person 6 seconds, and every other person makes it half as much quicker again, up to five people. While both teams are there, nothing moves. With nobody there, the flag goes back to how it was.
- The crews of tanks and aircraft count nowhere, so these help but cannot take a zone. Whoever mans a gun that stands in one does count.
- Each zone gives its team 1 point every 5 seconds, and nothing else gives a team points. 150 points win here too unless the host says otherwise, which takes 6 to 9 minutes with 24 bots. For themselves, people still get their kills, and 5 points for each zone that they help to take, 4 for a stronghold.
- Bots choose a zone by how far it is, who holds it and how many friends are on their way. Tanks take posts from which they can fire into one. No more than 40 % of a team is busy with vehicles and guns, or nobody would be left to take anything.

- A zone or a stronghold that changes hands is announced to everybody with a badge in the middle of the screen, what it means, and one sound for whoever gained it and another for whoever lost it.

**Tank football** is a game of its own, for a room with a host: a giant aircraft bomb that never went off is pushed into the goal of the other side (`shared/src/football`, `server/src/match/football.ts`).

- Five on each side, each in the medium tank of theirs, which nobody can leave. There are no loadouts, vehicles to choose, zones or medals. Their engines are not their own: in football both drive, turn and aim alike, at up to 43 km/h (`shared/src/vehicles/engine.ts`). As they were built they were too slow for it, and the Sherman won by being quicker. In 24 matches between bots the sides now score 97 and 82 goals. The lobby shows that tank and how the game is played where the soldier and their weapons stand otherwise, and the menu behind Esc leads to no weapons.
- It is played on a map of its own, Dud Park: a walled pitch of 96 × 60 m with goals 18 m wide and cut corners, in which nothing can get stuck. By night its floodlights make it far brighter than any other map.
- The bomb rolls like a ball 1.6 m in radius, however it looks. It knows only the pitch and the tanks, not the blocks, so craters never change how it rolls, and server and browser always agree.
- It takes up to 100 strain. Ramming it, a shell beside it, squeezing it and hard bounces off a wall add to that, and after 1.5 seconds without any of these it loses 5 a second. Of several knocks at one moment only the hardest counts, or a bomb between two tanks would go off at once. The longer a match lasts, the more the bomb takes: at the end a knock does less than half of what it does at the beginning, so that goals decide. A tank that pushes it gently does no harm. A glow, a ticking that gets faster, smoke and a bar at the top show how it is.
- At 100 it goes off and destroys every tank within about 11 m. That is no goal, and another one falls onto the middle after 4 seconds.
- Shells kick the bomb, away from a hit at up to 16 m/s, and do nothing to tanks. So they are long passes and a last defence, paid for with strain.
- It is a goal when all of the bomb is over the line. It then goes off in the goal, and after 4 seconds everybody lines up again. The goal belongs to whoever of the scoring side touched it within the last 6 seconds, or else to whoever touched it last. If that is somebody of the other side, it is an own goal. Any other goal is worth 3 points to whoever scored it.
- Strangers cannot join, as no quick match leads to football. So its lobby does not offer that.
- Five goals win, or the lead after 10 minutes. A host may set 1, 3, 5, 7 or 10.
- Whoever loses their tank gets the next one after 4 seconds, without the camera on the killer.

**After a death** the player first sees for 3 seconds who killed them, with what and from how far, while their head turns that way. Then the camera shows the killer for 3 seconds, live and not as a replay. Only then comes the map with the choice before the next life. Nothing skips this. Whoever has only themselves to blame sees no killer.

**Strongholds** lie on the outskirts of every battle map, two of them, and only one on El Guettar (`shared/src/strongholds.ts`). No two maps have the same ones, which is part of what tells them apart (2.2). They are taken like zones, in every game, and give no points to a team. What they give is an advantage to everybody on the side that holds them, for as long as it does:

| Stronghold | What it gives |
|---|---|
| Hospital | 120 health instead of 100 |
| Armoury | 50 armour with every life |
| Arms dealer | More ammunition, and one more of whatever is on G |
| Radio mast | Shows every enemy on the map for a moment, every 15 seconds |

**Respawn:** whoever has died comes back when they press the button, 8 seconds after their death at the earliest, which the button itself counts down, and nobody comes into a match before they ask for it either. There is no setting for it. Only bots come back by themselves. So everybody can study the map for as long as they like. The mouse stays locked meanwhile and the game draws the pointer itself (`controls/pointer.ts`), because browsers do not let a page lock it again right after it was free. Those on foot begin in the spawn area nearest to the battle. An area is closed while an enemy is within 45 m of it, or sees it from within 110 m.

**Spawn points:** whoever goes in on foot may also begin at any zone or stronghold that their side holds (`shared/src/spawn-points.ts`), chosen on the map. They come in on a ring 13 to 25 m around the flag, on open ground and out of sight of enemies if there is such a place. The point is closed while an enemy stands in it or its flag is on the way down. Vehicles always come from the base. Bots use these points for about half of their lives, as vehicles need crews.

**The front** is one more such point, 70 m before the nearest zone that the team does not hold, on the way from its base. Only a side that holds no more zones than the other may begin there, so it shortens the way for whoever is behind and for both while it is even, and never for whoever leads. It is closed while an enemy would see everybody who comes in there; then they start at the base. Where the zone is less than 110 m from the base there is none.

### 2.2 Matchups and maps

| Map | Sides | Strongholds | Character |
|---|---|---|---|
| Stalingrad, winter 1942 | Axis v Comintern | Hospital, armoury | Ruined streets between a hill and the frozen Volga, which carries tanks. Factory halls, a square with a fountain, a goods yard |
| El Guettar, Tunisia 1943 | Allies v Axis | Arms dealer | A walled desert town between bare hills, an oasis, a fort, a Roman theatre |
| Berlin, April 1945 | Comintern v Axis | Radio mast, armoury | The parliament, the gate, the park with its column, courtyards and a flak tower |
| Mortain, Normandy 1944 | Allies v Axis | Radio mast, hospital | A town of granite on a slope, an abbey, hedgerows, and a wooded hill that sees all of it |
| Prokhorovka, July 1943 | Axis v Comintern | Hospital, arms dealer | Ripe fields for tanks between a railway bank and a river, with a collective farm and villages |
| Trieste, 1946 | Allies v Comintern | Radio mast, arms dealer | Alternate history: a harbour town with a canal, a castle, ships and a wide white square |

These maps cover every pairing of the three factions, each twice. All six were built on 28 December 2026 in place of the first four (Sainte-Aurore, Red Foundry, Kasr el-Wadi, Eisbrück), which were too small and too plain. They are described in [MAPS.md](MAPS.md). **On every map each side has every kind of tank and aircraft that it owns:** two medium tanks, a heavy one and an anti-aircraft tank, two fighters, an interceptor and a dive bomber.

Crossroads, the small village of M1, is gone since 29 December 2026: it never became a map as good as the others. Only the tests still use it. Dud Park, a stadium, is for tank football alone ([2.1](#21-match-flow)) and not among the maps that take turns. Later candidate: the Ardennes.

**Time of day.** Every battle can be fought by day or by night (`shared/src/maps/hour.ts`). A host picks "Time": day, night, or both in turns. Quick matches have them in turns, in a row of five beside the row of six maps, so that every map comes by both. By night:

- It is very dark. The moon leaves little more than outlines and their shadows. Over Berlin the sky glows from the fires.
- The towns are blacked out: no street lamp burns. That is a trial. Light comes from what people carry: headlamps, a landing light or a torch, each a cone that stops at walls. For whoever looks into it a lamp is a bright point hardly larger than its glass: it gives its bearer away and never hides them. L switches it, and at first only vehicles have theirs on. Every shot lights up what is around the muzzle.
- A torch is clamped under the barrel of a weapon, or held in the left fist beside a blade, and is seen there. Whoever has one lit keeps their weapon up, also in a run.
- Each aircraft has one landing light, in the front edge of its left wing, except for the Mustang, which has it at the well of its left wheel as the P-51D had. Its wing tips carry a red light on the left and a green one on the right, and its tail a white one. That is a rule for all of them (`lights` in the models of the aircraft). Real pilots put them out over the enemy; here L does that.
- A light shows the way and gives its bearer away. Bots and the map notice whoever shows none from 40 % as far as by day, and whoever shows one from 130 %.
- Bots drive with lamps. On foot only a few use a torch, and nobody does in a fight.
- A star shell goes up every 80 seconds over one of the places that are fought for, and burns for 15 on its parachute. Everybody sees the same ones, as they follow from the time that is left.

### 2.3 Map size and aircraft

Even a kilometre is small for an aircraft: at 40 m/s it takes about 25 seconds to cross. So there are two layers:

- **Ground area:** 1024 x 640 m on every map, full voxels, destructible. The fight on foot takes place in the middle of it, over about 350 x 350 m. Those on foot start some 160-190 m from the middle, tanks 320 m and aircraft 430 m.
- **Air area:** 150 m beyond the ground area on every side and 140 m high. The land around the ground area is made of columns 4 m wide, drawn as far as the haze lets anyone see, and indestructible. Only aircraft get there: the ground area ends in an invisible wall, and an aircraft that flies too far turns back by itself.

Aircraft fly at 27-86 m/s and turn at about 60°/s, so dogfights fit. Whoever comes in one starts in the air above their base; v1 has no take-off or landing.

### 2.4 Loadouts

There are no classes. Everybody has five slots, each with a name of up to 18 letters, and fills them as they like. A slot holds four things for each of the three factions, as a room may go on to a map with another side:

| Part | Key | What there is |
|---|---|---|
| Primary | 1 | Rifles, submachine guns, shotguns, machine guns, scoped rifles, rocket launchers |
| Secondary | 2 | Pistols, a sawn-off shotgun, and for the Axis a grenade pistol and a Panzerfaust |
| Melee | 3, or V from any weapon | Knife, spade, axe, sabre, sledgehammer |
| Utility | G, always | One of those below |

| Utility | For | How many |
|---|---|---|
| Frag or smoke grenades | Everyone | 2 |
| Sandbags | Everyone | 3 walls |
| Repair kit | Everyone | 10 turns of the spanner |
| Ammo box, medicine box | Everyone | 1 |
| Molotov | Comintern | 2 |
| Bouncing mine | Axis | 2 |
| Signal smoke, which calls an air strike | Allies | 1 |

- **Choosing:** in the lobby, before each life and in the menu behind Esc, from a list that shows all weapons at once with what they can do. The browser remembers the slots. They get their names in the armoury. A change applies at once near the start, and otherwise with the next life. The first five are filled already: rifleman, assault, machine gunner, tank hunter, marksman.
- **What somebody fights as** follows from the primary weapon (`tradeOf`): lists of players show it, and so do the bots. These have loadouts of their own (`PRESETS`) and never carry a scoped rifle unless a host wants it so.
- **Ammunition is limited** to a few magazines, by weapon: six clips for a Garand, two drums for a PPSh-41, three rockets for a bazooka. Boxes stand on every map and serve everybody without end, every 12 seconds. They show on the map and, when one is near, as a sign on the screen. An ammo box that somebody sets down stands for 90 seconds and serves its team 10 times. No box gives back boxes or signal smoke, or there would be no end to them.
- **Weapons of the fallen:** what somebody had in their hands when they fell lies there for 30 seconds, with the rounds that were left. F takes it, whichever side it is from, and leaves the player's own primary or secondary in its place. The loadout has its say again with the next life. Bots leave them where they are (`shared/src/combat/dropped-weapons.ts`).
- **No running and gunning:** nobody fires while sprinting or right after it. Walking and jumping spread the shots and open the crosshair. Standing still brings both back within about a second, not at once.
- **Machine guns** hit hard for whoever stands, and exactly for whoever aims and crouches or lies.
- **Blades:** the spade kills with one blow, up to 3.6 m away and even two people at once. The knife is quicker, takes 80 of 100, and kills with one stab in the back. Nobody strikes with the butt any more. Bots strike whoever is within reach.
- **Reloading** shows a bar with the seconds left, and a ring that fills around the mark for the guns of tanks and aircraft. Every weapon is loaded the way it was: clips, loose rounds, magazines, drums, belts, shells, rockets.
- **Sandbags:** a wall is 1.5 m wide and 1 m high: whoever crouches behind one shoots over it. Everybody within about 2 m of one spreads their shots half as much, also at those that belong to the map. Explosions break them. Nobody builds where vehicles and soldiers start. Four walls of one soldier stand at a time.
- **Repair kit:** gives health back to tanks, cars and fixed guns, and nothing else does (2.6).
- **Medicine box:** heals everybody of its team within 4 m, until 500 health are gone.
- **Smoke:** hides for 14 seconds, from bots too.
- **Marking:** an enemy near the cross hairs of a scope is marked for the whole team of whoever looks through it, for 4 seconds.

### 2.5 Weapons

| Role | Allies | Axis | Comintern |
|---|---|---|---|
| Rifle | M1 Garand, M1 carbine | Gewehr 43, Volkssturmgewehr | SVT-40, AVS-36 |
| Submachine gun, assault rifle | Thompson, M3, Sten, Owen | MP 40, Beretta 38, StG 44 | PPSh-41, PPS-43, Fedorov |
| Shotgun | Trench Gun, Auto-5 | M30 Drilling | TOZ-B |
| Machine gun | BAR, Bren, Browning M1919 | FG 42, MG 34, MG 42 | DP-27, Maxim-Tokarev |
| Scoped rifle | M1903A4 | Kar98k ZF | Mosin PU |
| Against tanks | Bazooka, PIAT | Panzerschreck, Panzerfaust (secondary) | PTRS-41 |
| Secondary | M1911, Webley, Welrod, sawn-off | Luger, P38, C96, grenade pistol | TT-33, Nagant, Obrez, sawn-off |
| Melee | Knife, spade, axe, sledgehammer | Knife, spade, axe, sabre | Knife, spade, sabre, sledgehammer |

**Balance.** Players have 100 health. Multipliers: head x2, chest x1, stomach x0.9, limbs x0.75. TTK is the time from the first hit to the kill (close range, chest). The website lists every weapon with its numbers, read from the game (`combat/*-arms.ts`). These are the ones that the others are measured by:

| Weapon | Damage | Rounds/min | Magazine | Spares | Shots to kill | TTK |
|---|---|---|---|---|---|---|
| Thompson | 26 | 720 | 30 | 3 | 4 | 250 ms |
| MP 40 | 34 | 514 | 32 | 3 | 3 | 233 ms |
| PPSh-41 | 22 | 900 | 71 | 2 | 5 | 267 ms |
| StG 44 | 42 | 514 | 30 | 2 | 3 | 233 ms |
| BAR | 44 | 600 | 20 | 6 | 3 | 200 ms |
| MG 42 | 28 | 1200 | 50 | 4 | 4 | 150 ms |
| DP-27 | 46 | 514 | 47 | 3 | 3 | 233 ms |
| M1 Garand | 50 | 240 | 8 | 6 | 2 | 250 ms |
| Gewehr 43, SVT-40 | 50 | 225 | 10 | 5 | 2 | 267 ms |
| Scoped rifles | 130 | 51 | 5 | 3 | 1 | - |
| Trench Gun | 24 x 28 | 75 | 6 | 4 | 1 | - |
| M30 Drilling, TOZ-B | 24 x 28 | 225 | 2 | 10 | 1 | - |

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

| Aircraft | Health | Full speed | Turning | Full roll | Fuel | Guns: damage to aircraft each second | Bombs | Back after |
|---|---|---|---|---|---|---|---|---|
| Mustang | 390 | 66 m/s | 1 | 1.6 s | 440 s | 240 | 2 x 500 lb | 55 s |
| Messerschmitt | 360 | 63 m/s | 1.08 | 1.8 s | 210 s | 253 | 1 x 250 kg | 60 s |
| Yak-9 | 330 | 60 m/s | 1.24 | 1.5 s | 260 s | 228 | 2 x 100 kg | 50 s |
| Lightning | 480 | 72 m/s | 0.92 | 2.2 s | 520 s | 285 | - | 65 s |
| Focke-Wulf | 410 | 71 m/s | 1 | 1.3 s | 300 s | 360 | - | 65 s |
| La-5 | 370 | 68 m/s | 1.16 | 1.5 s | 240 s | 291 | - | 55 s |
| Dauntless | 480 | 52 m/s | 1.04 | 2.4 s | 380 s | 168 | 1 x 1000 lb | 60 s |
| Stuka | 440 | 47 m/s | 0.98 | 2.7 s | 240 s | 120 | 1 x 500 kg, breaks any tank | 65 s |
| Il-2 | 780 | 50 m/s | 0.84 | 2.9 s | 240 s | 257 | 4 x 100 kg | 60 s |

Fighters strafe and bomb, interceptors hunt aircraft, and dive bombers break tanks from above. The numbers are in `vehicles/tank-traits.ts`, `vehicles/plane-traits.ts` and the arms beside them.

**No tank or aircraft stands about.** A map says what each team has and where it arrives, and it is there once somebody comes in it. A lost one can be chosen again after the time in the table.

**Repairs.** Nothing gives health back to a tank, a car or a fixed gun but a repair kit, whoever holds it. Nothing mends an aircraft.

**Light vehicles** do stand about the maps, for whoever comes by, and nobody can choose one before a life. One person drives and one fires, or one alone does both by turns. Whoever drives sits and has both hands on the wheel or the handlebar, and whoever fires has hold of the gun (`scene/tanks/crew-holds.ts`). The jeep and the lorry have a windscreen. It is only for the eyes: it stops no bullet. Vehicle, crew and gun hang on the same springs, so nobody floats while it shakes.

| Light vehicle | Side | Health | Speed | Gun |
|---|---|---|---|---|
| Jeep | Allies | 320 | 17.5 m/s | One machine gun |
| Motorcycle with a sidecar | Axis | 240 | 19 m/s | One machine gun |
| Lorry | Comintern | 420 | 13.5 m/s | Four Maxim guns |

They have no armour: bullets hurt them, and whoever sits in them. They crush nobody below 7 m/s and break no walls. One that was lost or left behind stands in its place again after a while.

**Tanks**
- **Seats:** seat 1 drives and fires the main gun, seat 2 uses the machine gun on top. Playable alone: F gets in and out, 1 and 2 change seats.
- **Whose it is:** a tank belongs to whoever is in it. One that is left behind can be taken by the first to get in, enemies too. After 60 seconds alone it is gone, and its team can choose it again.
- **Blowing it up:** holding F on the way out sets a charge that goes off 5 seconds later.
- **Driving:** the driver sees the tank from behind and looks through the gun sight with the right mouse button. The turret follows the view at its own pace, and a round mark shows where the shell would land. Tanks climb one block, push through leaves and crush enemies.
- **Through walls:** a tank breaks whatever is too high to climb, as long as it is no harder than brick or stone: houses, garden walls, sandbags, trees, wagons. Concrete, steel and the ground itself stop it, and what it takes the support from comes down. Every block costs it some speed, a heavy tank less than a light one. The rule is in `vehicles/footprint.ts`.
- **Against people:** the driver is safe inside, and the whole crew dies when the tank is destroyed. The gunner looks out of the hatch and can be shot, but explosions do not reach them there.
- **Armour:** a rocket does 430 from the front, 620 from the side and 880 from the rear, before the plates of the tank take their share. What comes in at less than about 16° to a plate glances off and does 15 % of that. Ordinary bullets do nothing. Flak tanks are open at the top: what comes from above does 2.6 times the damage, and the bullets of aircraft and rifles get in there too.
- **Inside:** whatever gets through goes on as a shell and a cone of splinters, and what these reach is broken for a while: tracks (stands still, 6 s), engine (crawls, 12 s), gun (cannot fire, 5 s), turret ring (hardly turns, 10 s), crew (loads slowly, 10 s). A hit on the ammunition does 1.6 times the damage. The crew mends all of it by itself, though none of the health, and a repair kit mends both at once. Signs above the health say what is broken (`vehicles/tank-insides.ts`, `tank-faults.ts`).
- **The picture of a hit:** whoever hits a tank sees it at the edge of the screen with its insides, the way of the shell, the splinters, what is broken, and what the tank has left. The server sends where and how, and the client works out the splinters with the same rule.
- **X-ray:** a button in the armoury and on the website lets the skin of a tank, a car, an aircraft or a firearm turn to glass from one end to the other. Behind it lies what the real one had: engine and gearbox, breech and racks of shells, the crew at their work, spars, fuel tanks and cables, bolt, spring and the rounds in the magazine. Labels name the parts, and pointing at one tells what it does. Tanks and cars also show how thick each plate is. The picture of a hit uses the same insides, and all of the crew that can be seen there can be hit (`packages/client/src/scene/insides`). Blades have none.
- **Tracers:** every second round of a flak tank is neon green. The guns of aircraft fire tracers too.
- **Explosions:** spare friends, but not whoever caused them. A team cannot damage its own tanks.
- **Wrecks:** burn for 20 seconds.
- **The opening:** both teams' tanks roll out together as the match starts. Bots drive all but one, which waits for a person.
- **People choose first:** as a match begins, bots take no vehicle until everybody who was asked has chosen, or a minute has passed (`bots/first-pick.ts`).

**Aircraft**
- **Flying:** the pilot sees the aircraft from behind. They look where they want to go with the mouse, and the aircraft turns there and leans into the turn by itself. W and S are the throttle. A and D roll it. A round mark shows where the guns point and a square one where a bomb would fall.
- **Rolling:** an aircraft rolls to the left or right for as long as A or D is held, while the mouse goes on steering. Every type rolls at a pace of its own, which has nothing to do with how tightly it turns: a Focke-Wulf is round in half the time of a Stuka. It takes a quarter of a second to get going, and once the key is let go the wings level out the short way round. A roll changes where the wings are, and so what can be hit, but not the way that the aircraft flies.
- **Dropping bombs:** the rack pushes a bomb away from the belly, wherever that points. Let go upside down it is tossed up and flies further, and from a steep lean it goes off to the side. The square mark shows all of that.
- **Cockpit:** V changes between that view and the seat of the pilot. Each of the nine aircraft has its own cockpit after the original, with a canopy, a gun sight and instruments that work: speed, height, horizon, compass, climb, throttle and fuel (`client/src/scene/cockpits`). From outside, dials in the corner of the screen show speed, height, fuel and bombs. In the cockpit they are gone, as the panel shows all of it. Tanks have dials for speed and for where the turret points, cars one for speed. The mouse still says where to fly, and the head turns that way, back over the shoulder too. The head is pressed down in a tight turn and shaken by the guns.
- **Nothing keeps an aircraft from the ground.** Strafing, diving and ramming are up to the pilot, who is told "Pull up!" when it gets close. A dive gains speed and a climb costs it.
- **Ramming:** an aircraft whose body hits something goes off like a bomb. That destroys any tank but a heavy one, and the pilot dies with it.
- **Clipping a wing:** a wing that hits a wall, the ground or a vehicle comes off, and the aircraft goes on without it, slower and thrown over to that side. It strikes along its whole length, which is that of the model (`wingMetres`, `shared/vehicles/wing-strikes.ts`), so that it never reaches into a wall. Its root counts as part of the body. Without its second wing the aircraft is lost, but its pilot can still jump.
- **Collisions:** aircraft whose wings touch lose those. When more than that meets, they are in pieces.
- **Fuel:** what an aircraft comes with has to last, and without it, it can only glide. There is no landing, and flying over the base brings neither fuel nor repairs: pilots circled there instead of fighting.
- **Bailing out:** F leaves the aircraft, but only over the ground area. The parachute opens with Space, or by itself 26 m above the ground. The aircraft crashes.
- **Parts:** wings, engine and tail take damage of their own besides that of the whole aircraft, and break after a quarter to a third of its health (`shared/vehicles/plane-faults.ts`). Nobody mends them in the air.
  - Without a wing it leans and turns to that side, can be held against it with half of its turning, and sinks whatever the pilot does. Without both it is lost at once.
  - An engine that has been hit loses its oil, and its power bit by bit within 20 seconds. After that the aircraft glides as it does without fuel. The Lightning keeps half of its power, as only one of its engines is ever hit.
  - Without a tail it turns at two fifths of its pace.
  - Everybody sees and hears what breaks, and it throws the head of the pilot about. An engine without oil coughs more and more until it is silent (`client/src/play/failing-engines.ts`), and an aircraft that was shot down burns loudly enough to be heard from the ground. A lost wing leaves a stub (`STUB_METRES`) that fuel runs from, and takes its lights and its guns' flashes with it. Bullets fly through where it was. An engine that has been hit smokes, and blows its oil over the glass in front of the pilot, more of it the longer it runs, but never over all that they aim at. The engines of the Lightning lie aside, so its glass stays clean.
  - Signs above the pilot's health say what is broken and how long the engine lasts. Bots jump once a wing or all power is gone.
- **The pilot can be hit:** a bullet that comes in through the canopy or the side of the cockpit hurts them as well as the aircraft, with four fifths of what it does to somebody on foot (`reachesPilot`). The engine stops what comes from ahead, the tail what comes from behind, and the floor what comes from below, so it takes a shot from the side or from above. They go on flying while they are hurt, and heal as everybody does. Once they are dead the aircraft falls, however whole it is, and whoever shot them gets the points for both. Flak shells burst outside and do not reach them.
- **Shot down:** an aircraft without health left does not take its pilot with it at once. It obeys nobody any more, its guns fall silent and it goes down, more slowly than one without a pilot, until it hits the ground. The pilot is told so, and can bail out until then: from level flight that is some 3 seconds at the height that it comes in at and about 5 from higher up, and less in a dive. Bots jump too, after a moment of shock. A single hit of 300 or more that ends an aircraft, such as a rocket or a tank shell, tears it apart together with its pilot.
- **Who gets it:** whoever shot an aircraft down gets its point at once, and the one for the pilot only if that one goes down with it. If somebody shoots the pilot on the way down, that point is theirs. Whoever hit an aircraft in the last 8 seconds before it crashes has shot it down, too, and so has whoever hit one that its pilot then jumps out of. Whoever broke a part of it is never forgotten, and gets it if nobody has hit it in those 8 seconds. Small arms do a little.

**Fixed guns**
- **Flak gun:** turns all the way around. Its shells burst within 1.5 m of an aircraft and do 60.
- **Whoever points a gun at the ground** stands up behind it and sees over its shield (`gunnerEyes`).
- **Machine-gun nest:** rules a street, 54° to each side. It cannot be raised at aircraft.
- Whoever steps up to one can fire it, whichever side set it up. The gunner stands in the open.
- **They can be destroyed** by explosions, not by bullets: a direct rocket ends a machine-gun nest (130 health), a flak gun (260) takes two and a heavy gun (340) three. What is left of one is of use to nobody until somebody has repaired it.

**Thrown and carried**
- **Grenades:** G readies one and letting go throws it, whatever is in the hands. It bounces, rolls, and goes off 3.5 seconds after the throw. It kills within about 5 m and hurts up to 9 m away.
- **PTRS-41:** weaker than a rocket, but faster and more accurate.

After v1: half-tracks, Italy and Japan.

### 2.7 Symbols

No swastikas, SS insignia or images of leaders. The Balkenkreuz for Germany, the red star for the USSR and the white star for the USA are recognisable enough. Each side wears its own everywhere: in the lobby, on the map, in the standings and on its vehicles. The swastika is a legal risk in Germany and a problem on game platforms. The server refuses foul names and asks for another one: long words are found anywhere in a name, short ones only as words of their own, so that Scunthorpe and Sikorsky may play. The list is in `packages/server/src/match/bad-words.ts` and covers English and Turkish well, German and Russian barely. There is no chat.

### 2.8 Moving about

- **Ladders** hang on walls. Walking towards the wall climbs, walking away from it goes down, also for whoever steps off the edge above. A jump lets go. A ladder has no blocks: it lasts as long as its wall.
- **Vaulting:** a jump clears 1 m. In front of something up to 1.5 m high, or a tank, the same key jumps higher. So a wall of 3 blocks means "over here", and one of 4 means "not here".
- **Climbing:** Shift and Space pull the player onto or over whatever is up to 2.6 m high, with both hands, on foot or at the end of a jump. The weapon is down meanwhile.
- **Leaning:** Q and E lean to the left and right, past the corner of a wall. The head can be hit where it shows. Nobody leans while sprinting or in the air.
- **Lying down:** Z lies down, and Z, a jump, crouching or sprinting gets up again. Whoever lies is 0.7 m high, crawls at 1.1 m/s, neither jumps nor climbs ladders, and spreads their shots half as much, as if behind sandbags. Going down or getting up takes half a second in which nobody fires, so nobody throws themselves to the ground in the middle of a duel. They show on the map from 80 m instead of 130.
- **Falling** costs nothing up to 3.2 m. From there the damage follows a logarithm: 25 at 5 m, 49 at 8 m, 64 at 11 m. Up to 12 m a fall leaves even the weakest with 1 health; beyond that nobody survives. Ladders, parachutes and deep water break a fall.
- **Swimming:** water deeper than a person carries them (`movement/swimming.ts`). They swim at 2.3 m/s and with Shift at 3.3, and C dives for up to 10 seconds of air. Space climbs out where the bank is low. Both hands are busy: nobody fires, reloads or throws there. Bots swim where the way around is three times as long, and do not fight meanwhile.
- **Tanks** can be stood on, and carry whoever does. The player at a computer sees the tank under them where it is for them, a little ahead of what others see.
- **The dead** lie still. Nothing pushes them.
- **Friendly fire** is off unless whoever creates the room turns it on. It never gives points. Bots then hold their fire while a friend is in the way.

## 3. Visual style

- **Low resolution:** the scene renders at 720 pixels high and is scaled up with `nearest` filtering. Options: 360, 540, 720, 1080. The HUD always stays at full resolution.
- **Why 720:** a player 100 m away is about 13 pixels tall at 720p, 10 at 540p and 7 at 360p. 540 was the default until soldiers got faces and tanks got links, which it cannot show. On a 4K screen each of its pixels was a block of 16.
- **Colour:** a limited palette per map, light dithering, 16x16 block textures.
- **Light:** one directional sun with shadows, ambient occlusion baked into block corners, distance fog, and a sky with a sun, or with stars at night. Each climate has its own colours for all of it.
- **Shadows** come from two maps (`packages/client/src/scene/sun`): a large one of the land, drawn again only when blocks change, and a small one around the player for all that moves, drawn every frame. The settings can switch them off. By night the moon throws them, and so does one lamp, that of the player or else the nearest one, from a map of its own (`scene/night/lamp-shadow.ts`).
- **Voxel sizes:** world 0.5 m, vehicles 0.1 m, characters 0.06 m, held weapons 0.02 m.
- **Animation:** no skeletons. Head, torso, arms and legs are separate rigid parts moved by code, with elbows, hips and feet. Soldiers step the way they go, kneel, brace themselves on landing, flinch and fall in one of three ways. All of it is worked out from what the server sends anyway, so it costs no traffic. Weapons have parts of their own, such as a magazine and a bolt.
- **Hands:** a movement is a list of places, each with its share of the time. Both arms reach from the shoulder to wherever the hands are, with a bend at the elbow, so an arm never comes loose from the body.
- **Springs** (`scene/spring.ts`) give things weight: the weapon in the hands, the head of the player, the hull of a tank. They swing alike at any frame rate.
- **Tanks** roll on wheels that turn and tracks whose links move, each side for itself. The hull rests on springs above them: it lifts when the tank drives off, dips when it stops and rocks from its gun. Links are drawn only for tanks nearby. None of this moves the tank that is hit or stood on.
- **Telling teams apart:** uniform colour and silhouette: olive jackets and round helmets for the Americans, field grey for the Germans, long tan coats and grey fur hats for the Soviets.
- **Telling vehicles apart:** each one is built after its original and known at first glance by its outline: the tall round Sherman, the flat box of the Tiger, the sloped T-34, the twin booms of the Lightning, the bent wings of the Stuka.
- **Names** show above friendly players.
- **Health** shows on the picture itself: below 75 blood closes in from its edges, and below 30 the player hears their own heart, faster the less is left.
- **Muzzles:** every shot starts at the end of its barrel, which is found in the model of the weapon (`scene/solid/muzzle-tips.ts`) and not set by hand.
- **Reloading** shows as a ring that closes around the crosshair.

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
| Tests | Vitest, Playwright | CI fails when unit tests reach less of the code than each `vitest.config.ts` asks for. They ask for what each part needs, not for what it has: 95% of the lines of the server, the shared rules and the website, and 90% of what the client works out. What only draws, sounds or listens is left to the browser tests and does not count, as its `vitest.config.ts` lists. CI does not run again on `main`: a pull request has to be up to date with it |
| Linting | Biome, Oxlint (type-aware rules) | Details in 4.10 |

**Why no physics engine:** client prediction replays past inputs on every correction. In a general-purpose engine that means simulating the whole world again, and every explosion would rebuild a collision mesh. AABB and ray tests on a voxel grid are both simpler and very fast.

**Why WebTransport comes later:** every major browser has it since Safari 26.4, but Node has no built-in support, and using it might force us onto a VPS. The weakness of WebSocket is short stalls on packet loss. We measure that with real players and change the transport if needed.

### 4.2 Repository layout

```
packages/
  shared/    simulation, voxel world, protocol, weapon and vehicle data (no DOM, no Node)
  client/    rendering, input, audio, HUD, menus, prediction
  server/    match core (platform-independent), bots, lag compensation, lobby, Cloudflare adapter
  tools/     map compiler, model builder, load test, cutting of recordings
  site/      the website on rookmarch.party
content/
  maps/      height maps, building placement, spawn areas
  models/    voxel models defined in code
docs/
```

Rule: `shared` imports only itself and Zod. Game rules live there and nowhere else.

### 4.3 Voxel world

- 2048 x 128 x 1280 blocks. At 1 byte each that would be 335 MB, so chunks are packed (`packed-chunk.ts`): a chunk or a layer of one material is a single number, and where at most 16 materials meet, two blocks share a byte. The maps take 10-24 MB. A chunk is unpacked when something in it breaks.
- Maps are built from code on both sides, within 1-1.5 s, so nothing of them is downloaded. The browser does it in a worker (`play/building-site.ts`), so that nothing stands still meanwhile, and what the server says about the match waits until the map is there. Several matches may share the 128 MB limit of Durable Objects, and rooms on the same map share it until something breaks.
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

7. **The bomb of tank football** is sent before each snapshot and taken in together with it. Near the player's own tank the client rolls it on to the present with the same code as the server, among the tanks as they will be by then, or it would move before it is touched. Further away it is shown in the past like the tanks that push it, and in between something of both (`client/src/play/ball-in-play.ts`).

**Why complete snapshots:** with 24 players who shoot, 6 tanks, 6 aircraft and 6 fixed guns, everything together takes about 22 KB/s per player, still below the target. Deltas would add acknowledgements and history for nothing.

**Trying a bad network:** `?lag=150&loss=2` in the address adds 150 ms to the round trip and loses 2% of the packets. `pnpm --filter @rookmarch/tools load-test` fills a room with 24 fake players and checks the limits below and in 4.9.

### 4.6 Bots

Bots run on the server and give the same commands as players, so no rule is different for them. They fight as infantry, drive tanks, ride along in them, fly, and man the fixed guns.

- **Next match:** where the next map belongs to other countries, everybody changes to the one on their own side of the map. Friends stay together, and bots get new names.
- **Filling up:** while at least one person is there, bots bring both teams to 12. One leaves for each person who joins and comes back when they leave. Teams are balanced by people alone. Quick matches always have regular bots. In a room with a host there are only those the host has added, and they give way to people in the same manner.
- **What they carry:** what is preloaded for their side (2.4). They fetch ammunition from the boxes when they run out.
- **Difficulty:** recruit, regular, veteran and ace. They differ in how steadily and quickly a bot aims, how far it sees, how soon it notices and how long it hesitates, never in what its weapons do. In matches of 12 against 12, regulars get a third to almost half of the points against veterans.
- **Finding the way:** a grid of square metres holds the lowest floor of the map, so bots do not go upstairs. For each of the 17 to 19 places worth holding and each flak gun, one search finds the distance of every cell, and any number of bots follow it for free. The first ways come with the map, as section 5 says under Maps; once something has been blown up, a goal is searched for again. A search is spread over several ticks.
- **What changes:** a blast updates the cells it touched, and cells under vehicles are closed. The ways are found again at most every 2 seconds.
- **Fighting:** they see what is in front of them and not behind walls, and hear shots within 40 m. They need time to react, their hands sway, more so at first, and they fire in bursts. Each has a skill of its own. They fire rockets at crewed tanks and throw grenades after enemies who hide and at several who stand together. Badly hurt or with an empty magazine they get behind cover, and they go after whoever gets out of sight. Teams spread out over the places worth holding, most of them around **the front**: one of the three zones, another one every 70 seconds. Without it 24 people hardly ever meet on maps of this size.
- **Lying down:** with an enemy further away than 28 m, bots with a machine gun or the like fire from the ground, and so does every third one with any weapon, if they can see the enemy from there. They notice whoever lies from 65 % of the usual distance.
- **Driving:** tanks have a grid of their own, of ground wide and flat enough for them. A driver goes from one post to the next, stops to fire for at most 7 seconds, and backs out of wherever it gets stuck. It passes others on the right, and keeps clear for a while of the place where it got stuck (`bots/traffic.ts`). Where zones count, it uses only the three posts nearest to each. After five attempts in a row the crew gets out. Flak tanks look for aircraft first and leave other tanks alone.
- **Riding along:** a bot at the base gets into the hatch of each tank that has just come. If there are other people in the team, that seat is left to them.
- **Fixed guns:** someone near is sent to a flak gun when enemy aircraft are up, to a machine gun when enemies come in front of it, and to a heavy gun when it can reach a tank. They leave after a while without a target.
- **On foot:** no more than half of a team is busy with vehicles and guns, and 40 % where zones count. Before that rule two thirds were, as there is so much to drive, and hardly anybody died of a bullet.
- **Flying:** each team keeps the aircraft it has in the air, but leaves the fighter to people. A pilot with bombs looks for tanks first, then for people on foot; one without goes after other aircraft. They weave, pull up before the ground, get out of each other's way, and fight on until they are shot down. Out of fuel, they jump out over the battle and go on with it on foot. Two to four aircraft are up at a time, each for a minute or more among regular bots.
- **At the sky** bots fire in salvos with long pauses, at every difficulty. Otherwise nobody stays up for longer than 20 seconds, and there are no dogfights.
- **Football:** bots of a kind of their own (`bots/football-squad.ts`). In each team the nearest goes for the bomb, one comes behind, one keeps the goal once there are three, and the others stand ready on the wings. They drive around the bomb until it lies between them and the goal of the others, ram it less hard the better they are, and leave a worn one alone. Among themselves they score seven or eight goals in ten minutes, and about three bombs go off, most of them early.
- **Cost:** 24 bots take about 1 ms per tick, 1.4 ms in the first two seconds of a match, and about 3 ms or less in 99% of the ticks. A large bomb takes about 15 ms once, most of it for finding out what has lost its support.
- **Pace:** bots alone get about 40 points a side in the first four minutes, so a match takes 12 to 15 minutes. They kill at 25-40 m and need about 20-30 s from their start to the first shot (medians, all six maps).

### 4.7 Cheat prevention

- Movement, ammunition, fire rate and damage are computed on the server. That rules out speed, infinite ammo and teleport cheats.
- The position of a distant enemy behind walls is not sent, which makes wallhacks less useful.
- Aimbots cannot be fully prevented in a browser. People can vote somebody out of a quick match (2.1). Statistical flags are not built yet.

### 4.8 Performance budget

Reference devices: an M1 MacBook Air and a laptop with Iris Xe graphics.

| Measure | Target |
|---|---|
| Frame rate | 60 fps at 720p, or at 540p on the slower of the two |
| Draw calls on the ground | Under 300 |
| Triangles on the ground | Under 1 million |
| Explosion to updated mesh | Under 50 ms |
| First download | Under 15 MB |
| Server tick | Under 4 ms with 24 players (of 16.6 ms available) |

Measured on 29 December 2026 on the owner's Mac by day with 24 soldiers, at 60 fps: 265-285 draw calls and 550,000-680,000 triangles on the ground in Stalingrad, Berlin and Mortain. The worst single frame has 373 calls and 694,000 triangles; before the land was drawn as below it had 707 and 2.4 million. Low over the woods of Mortain a pilot sees 1.1-1.4 million, and less than a million nearly everywhere else. A frame takes about 2 ms of script (2.8 ms in the slowest twentieth, by night). A tick of the server with 23 bots takes 1.1-1.2 ms on the same machine, and 2.5 ms in the slowest twentieth. Cloudflare needs several times as long. More than half of it used to go into finding ways for bots, so whoever changes that measures it there too: a server that falls behind drops commands, and players are pulled back. These rules keep it there:

- The mesh of the map is built again only where blocks have changed.
- The map of the land's shadows repeats over the world like a wallpaper. What stays in sight stays where it is in it, so only the strip that comes into sight and the parts where blocks have changed are drawn (`scene/sun/land-shadow.ts`).
- The faces of a tile are sorted by where they look. Those that look away from the eyes are left out, and only those that look away from the sun cast shadows (`scene/chunks/runs.ts`).
- What the haze hides is not drawn at all.
- Only the parts of buffers in use are sent to the graphics card, and models that nobody shows cost no draw call.

### 4.9 Hosting

**Decision: Cloudflare first, a VPS if that fails.** We expect about 10 hours of play per month in total at the start.

- **Addresses:** `play.rookmarch.party` is the game, with the lobby and the rooms on the same address. `rookmarch.party` and `www.rookmarch.party` show the website. That is a Worker of its own (`packages/site`), so that changing it never disconnects a match. All it does is leave one address for every page: `www` and a missing slash at the end lead there for good. An invite link typed without `play.` is sent on to the game.
- **Website:** a static page for every weapon, loadout, piece of equipment, vehicle and battle map, and a field manual. The build writes them from the armoury and the tables of the game, so a new weapon or a changed number gets there by itself. Only a new map needs a text of its own (`map-stories.ts`). The models can be turned with the armoury's own code, which loads when one comes into view. Without a script there is a picture. Former addresses lead to the nearest page (`public/_redirects`). The bar at the top has all parts of the site and a play button. In a narrow window the parts wait behind a menu button, which works without a script too. Phones and tablets get no play button anywhere, as the game does not run on them.
- **Being found:** every page has a title and a description of its own (built in `src/discovery`, with the real name of a thing, as people search for "Bf 109" and not for "Messerschmitt"), structured data, a share card and a Markdown version for language models, listed in `/llms.txt`. Weapons and machines also have the history of the real one, and the manual has guides, because a page with nothing but our numbers is not worth finding. A release compares what each page says with what is online, dates the changed ones in the sitemap and reports them to IndexNow. Invitations (`/r/…`) are not indexed.
- **Headers:** `_headers` of both lets a page run and load only what comes from its own address and Cloudflare's visitor counter, and nobody may put it into a frame. A game portal that wants to embed the game needs an exception there (`frame-ancestors`, `X-Frame-Options`).
- **Account:** everything runs in an account of its own on the Workers Paid plan. Wrangler signs in to it with a profile named `rookmarch` that is bound to this folder.
- **Client:** a static build on Cloudflare.
- **Lobby:** a Worker written with Hono. It opens rooms, finds one for a quick match and passes the WebSocket on to the right room. Hono also runs on Node, so it survives a move to a VPS.
- **Match:** one Durable Object per room, with a European location hint. No framework: plain WebSockets and our own loop. The loop stops when the room is empty.
- **Cost:** 10 hours of a full 24-player match at 60 input messages per second is about 2.6 million requests, roughly $0.25 on top of the $5 Workers plan. A VPS would cost a fixed €8 or so per month for the same use.
- **Versions:** client and server carry the same protocol version. An outdated client is told to refresh the page.
- **While a release spreads** over Cloudflare, for a minute or two, some places hand out the former page and some do not have the new files yet. So a release takes the files of the last three along (`packages/tools/src/hosting`, listed in `releases.json`), a missing file is answered with a 404 that nobody keeps, and a page that misses a part of the game says so and loads itself again (`packages/client/public/start.js`).
- **Releases:** a tag such as `v1.0.7` on `main` puts the game and the website online and makes a release on GitHub (`.github/workflows/release.yml`). All of CI runs first. Its browser tests run on macOS, as of GitHub's free computers only those have a graphics card: without one a frame takes over a second. Waiting for one takes longer than the tests. So only three are asked for, another computer builds the game for them, and one match serves for many things that are tried in it. GitHub sometimes finds no such computer within 15 minutes and calls that a failure. Then "Re-run failed jobs" asks again.
- **Known drawback:** deploying a new version disconnects running matches, so we tag a release when nobody is playing.
- **Database:** none. Without accounts or progression there is nothing to store.
- **Counting visits:** when somebody leaves a room, one row goes to Cloudflare's Analytics Engine (`rookmarch_visits`): quick match or own room, how long they stayed, how long until they were in the battle, how many matches they saw the end of, and how many people were there. No name, no address, and nothing that leads from one visit to another. It answers whether newcomers find their way into the first match, and whether they stay for a second.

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
- **Maps:** built in code in `packages/shared/src/maps`, from a height function, lists of places and the pieces in `kit`. Client and server build the same world in 1 to 1.5 seconds, so no player ever downloads a map. A server at Cloudflare took 5 to 16 seconds for it, with what bots must know of the ground. So the release script works all maps out beforehand and puts them online as files of 1 to 4 MB (`cloudflare/arenas.ts`), which a room opens in about 20 ms. They also hold the ways to every goal of bots over untouched ground, compressed one by one (`bots/ways.ts`). Otherwise a server searches for all of them within the first seconds of a match, which is when it fell behind. Their path has a mark of what is in them, so that a room never opens the maps of another release while one spreads. Without these files, as in development, it builds them itself. `packages/server/test/maps` holds every map to the rules of [MAPS.md](MAPS.md).
- **Audio:** guns, blasts, engines, steps and hits are cut from CC0 recordings. `packages/tools/src/recordings` says which part of which recording makes which sound, and writes the files with their origins beside them (`packages/client/src/audio/recordings/SOURCES.md`). Each has several takes, so that none is heard twice in a row. A shot is dry and sharp from near and only a low roll from afar, arrives as late as sound does, and is muffled behind walls. Bullets that pass crack. Under all of it lies wind and, during a battle, one far away. Loud moments are levelled as a whole, a blast lets everything else sink for a moment, and beyond 40 sounds at once the quiet ones are left out: too many at a time crackled. The browser still synthesises what nobody has recorded.
- **Music:** none. It covered what a player has to hear: steps, shots and engines.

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
| **M8 Classes** | Classes and their weapons for the Allies and the Axis, equipment, no running and gunning. Loadouts took their place later (6.2) | Every class has its place in a match among bots |
| **M9 Movement and feel** | Part A of 6.1 | A round on foot feels right to the owner |
| **M10 Vehicles** | Part B of 6.1 | Every vehicle type has a use and a counter |
| **M11 Maps and factions** | Part C of 6.1, the Comintern, 3 maps, recorded audio | The v1 list in section 2 is complete |
| **M12 Co-op** | Part D of 6.1 | Friends finish a mission together |
| **M13 Release** | Lobby polish, balance, settings, tutorial hints, monitoring | A closed test with 24 real players runs without problems |

Vehicles come before destruction and full matches because they are what sets the game apart. Shooting comes before them because tank guns, aircraft guns and rockets all build on bullets, damage and respawning.

After M3 we stop and play for a few minutes. Bad gunplay is fixed before vehicles build on it.

### 6.1 The owner's notes after playing M7

Taken down on 2026-12-27. Each part is planned when its milestone starts.

**A. Movement and feel (M9): done.** The rules are in 2.8.

**B. Vehicles (M10): done.** The rules are in 2.6. Separate places for tanks and aircraft come with the maps.

**C. Maps (M11)**
- Much larger and much more detailed maps. Research, measurements, layouts and decisions are in [MAPS.md](MAPS.md). Done: a world of 1024 x 640 m, and six maps that fill it. The large maps take turns in every room, from a random one on; whoever creates a room may choose one map instead.
- Separate places where tanks and aircraft start, from which they come into the battle.

**D. Co-op (M12)**
- Campaign missions against bots, in the manner of Ravenfield.
- Zombies: tried and taken out. The Night Shift went through waves with a store on three maps and then one night in a hotel, and neither was good enough. Its code is gone since 2 January 2027; the history of the repository has it up to v1.5.0. Several modes without a story or a shop are made in its place, on the battle maps and with the game's own soldiers as the dead. Last Stand comes first ([ZOMBIES.md](ZOMBIES.md)).

### 6.2 The great rework: loadouts, light vehicles and strongholds

Decided and built on 29 December 2026 after the owner's notes. The rules are in the sections above:

| What | Where |
|---|---|
| Loadouts instead of classes, one utility on G, limited ammunition, 29 more weapons to choose from | 2.4, 2.5 |
| Light vehicles, repairs, fixed guns that can be destroyed, open flak tanks, X-ray, tracers of aircraft | 2.6 |
| Leaning, climbing, falls along a logarithm | 2.8 |
| Strongholds, length and points of a match, people among bots, five buttons in the menu, one medal at a time, coming back only when asked | 2.1 |
| Crossroads gone | 2.2 |

### 6.3 The owner's notes of 30 December 2026

Built on the same day, before anything else. The rules are in the sections above:

| What | Where |
|---|---|
| Zone capture is the usual game, fewer points for vehicles, spawn points, pointing out places, captures announced, nothing skips the camera after a death | 2.1 |
| Dark nights without street lamps, lights that show the way and give away | 2.2 |
| Cockpits, crews that shake with their vehicle | 2.6 |
| Swimming | 2.8 |
| Blood and heartbeat, shots from the very muzzle, a ring for reloading | 3 |

### 6.4 The owner's notes of 31 December 2026

Built by 1 January 2027. The rules are in the sections above:

| What | Where |
|---|---|
| A slower mouse on Windows, field of view, keys of one's own | 2.1 |
| A summary of the match, how many people play, votes, absent players, lost connections | 2.1 |
| The front | 2.1 |
| Lying down | 2.8, 4.6 |
| Counting visits | 4.9 |

Zones moved on three maps, as one side had a shorter way from its own zone to the middle: A in Stalingrad, A and C in Berlin, C in Mortain. Measured with 36 matches of 24 bots each, six on every map, before and after all of this:

| Measure | Before | After |
|---|---|---|
| Points, west and east | 139 and 127 | 140 and 136 |
| Points between winner and loser, median | 41 | 19 |
| From the start of a life to the first shot | 25.6 s | 21.8 s |
| Time on foot with an enemy within 60 m | 29 % | 33 % |
| Length of a match | 8.2 min | 8.5 min |
| Wins of the west | 22 of 36 | 23 of 36 |

Berlin still leans to the west, which won 17 of 26 matches with the new zones (16 of 18 with the old ones). In Stalingrad it was 9 of 16, in Mortain 8 of 16.

### 6.5 Playing alone without a server

Planned on 30 December 2026, not built yet.

**What it is.** The match of somebody who plays alone, against bots, runs in their own browser instead of in a Durable Object. It is the same match by the same rules, not a second game mode.

**Why**
- No way to a server and back: the round trip is gone, and a bad network no longer matters.
- A match can be paused, which a shared one never can.
- A release disconnects none of these matches, and they go on while the server cannot be reached.
- It is the ground for rooms that a friend hosts, should we want those later.

Money is not the reason. An hour alone on the server costs about $0.007, and an hour of a room with 24 people about $0.045 once the plan's allowance is used up. Nearly all of the latter is what people send, 60 packets a second each. Sending them in pairs would save more, at the cost of up to 17 ms.

**What the player sees**
- The menu keeps its buttons. Custom lobby opens a room in the browser at once, with no code and no address of its own.
- "Copy invite link" moves the room to the server first and then copies the link. Letting strangers in does the same. The settings, the bots, the side and the loadouts move along. During a match the button says that inviting somebody ends it, as everybody then meets in the lobby.
- While the mouse is free or the page is hidden, the match stands still.
- Loading the page again loses the room. A room on the server waits two minutes for its people; this one has nowhere to wait.
- Quick match stays on the server, also when nobody else is there yet: somebody may come at any moment.

**How it is built**

| Part | Today | Then |
|---|---|---|
| Match, bots | In `packages/server`, already without anything of Cloudflare | A package of its own, `packages/match`, which knows neither the DOM nor Node, like `shared`. Server and client both use it |
| Clock | `RoomObject` calls `Room.step` by a `TickSchedule` | A worker of the client does the same (`play/match-worker.ts`), and stops the clock for a pause |
| Line | `RoomConnection` opens a `WebSocket` | It is given a line: a socket, or the port of the worker. The packets stay the same bytes, so nothing after it knows the difference, and `?lag=150` still works |
| Maps | The server opens arenas that a release has saved | The worker builds the map, so nobody downloads one. The saved ways of bots stay a matter of the server; without them bots search for their ways |
| Gzip | `node:zlib` in `arena.ts` and `routes.ts` | Whoever has saved ways hands in what opens them. This is the only thing of Node in there |
| Foul names | `Room` asks `decent-name.ts` itself | The server hands the check in. Alone anybody may be called anything, and the server checks the name when the room moves |

**Measured** on an M4 under Node, one minute of a match with a map built on the spot and no saved ways:

| | Berlin, 24 bots | Stalingrad, 24 bots |
|---|---|---|
| Building the map | 1.0 s | 1.3 s |
| Grids for bots | 0.8 s | 0.7 s |
| Tick in the first 5 seconds, median / p99 | 2.1 / 7.4 ms | 2.1 / 7.1 ms |
| Tick after that, median / p99 | 1.0 / 3.1 ms | 1.0 / 3.0 ms |

A tick may take 16.6 ms, so there is room for a computer that is half as fast. The worker is 0.9 MB of script, 0.27 MB compressed, and loads only with the first room.

**Steps.** Each one can go online by itself.

1. **Measure on the reference devices (4.8)** in a real browser: the tick, the frame rate beside it and the memory. *Done when* the p99 of the tick stays under 12 ms and the frame rate keeps to its target. Otherwise the server keeps the matches, and the plan ends here.
2. **`packages/match`:** move the files and their tests, and hand in gzip and the check of names. *Done when* the server does what it did, and the package compiles without the types of Node, the DOM and Cloudflare.
3. **The line:** `RoomConnection` takes one instead of an address. *Done when* all tests pass without a change to what they expect.
4. **The worker:** a room in the browser, at first only with `?alone` in the address. *Done when* a browser test plays a battle while every request to `/api` is refused.
5. **The lobby starts in the browser,** and inviting moves it. *Done when* a friend who follows the link finds the same map, rules and bots, and browser tests cover both ways to play.
6. **The pause.** *Done when* a match goes on after ten minutes exactly where it stood.

**Risks**

| Risk | Response |
|---|---|
| Drawing, meshing and the match share the processor of a weak laptop | Step 1 comes first and decides |
| Memory: the world exists twice, for drawing and for the match | Measured in step 1. The two cannot share it, as the match breaks blocks before they are shown |
| Moving a room loses something | The move sends the same orders as the host's own clicks (`RoomOrder`), so whatever a host can set can be moved |
| The browser tests no longer reach the server | Those with a friend invite somebody and so run on it. Those that are about the server open a room by quick match |

**Later, and not decided:** rooms that a friend hosts. They would need a direct line between browsers, a server that brings them together and passes on what cannot get through, and an answer to what happens when the host leaves. The host could also cheat. So they suit friends, and never quick matches.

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
