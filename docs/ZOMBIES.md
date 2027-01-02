# The dead

Several modes against the dead instead of one. They share the same dead, the same darkness and the same battlefields, and differ in what people have to do. None of them tells a story, and none has a shop.

| Mode | People | What it is about | State |
|---|---|---|---|
| **Last Stand** | 1 to 10 | Build, hold and move on, from one position to the next, for as many nights as people dare | The first version can be played on the development server |
| **Supply Run** | 1 to 4 | Fetch three cans of fuel and get away. Noise draws the dead | Later |
| **Outbreak** | 6 to 24 | Whoever is killed gets up on the other side | Later |

Nobody can choose any of them yet: `OFFERED_MODES` in `packages/shared/src/rules.ts` leaves them out, and only the development server offers Last Stand. The Night Shift, which came before them, is gone ([PLAN.md](PLAN.md), 6.1).

## 1. Last Stand

The battle is over, and everybody who fell in it gets up again. Up to ten people go from one position to the next on one of the battle maps by night, with the loadouts that they have chosen for themselves. At each they build what they can, hold out against the dead, and leave it to them. There are no points and no shop. What people build with lies about, and belongs to all of them.

The first version had them in one place for ten minutes and five pushes, which was too long for one place. The second went from the market square to the chapel, with the same seven rushes every time, so whoever had played it once knew it. Now the way, the rushes and the conditions are drawn anew each time, and nobody has to stop after a night.

### The night

A night has three pushes, each at another position, and takes about eight minutes.

| Part | Seconds | What happens |
|---|---|---|
| Position | 30, and what was left of the way | Build. It is told from where the first rush comes |
| Push | 77, and 102 for the last of a night | Three rushes, and four in the last push |
| Crossroads | 25 at most | The position has held. Everybody takes a find, and only then is asked where to go |
| The way | 20, and 3 more for each 10 m | The dead give chase, and some lie in wait |

- **Crossroads.** Two roads are open, to positions where people have not been for the longest. Each tells how far it is, what is different there, and how many more boxes of parts lie on it. Each person has one vote, with the keys 4 to 6, and may change it. What most of them want happens as soon as all have said so, and chance decides between equals.
- **Dawn is a decision.** After the third push of a night people can also wait for the sun, which ends it and wins. That takes more than half of the votes, so that nobody who has had enough stops all others. Otherwise another night begins, and it is harder.
- **What counts** is how many nights and pushes have been held. A night in which people are overrun does not count.
- **Rushes.** Each has a name and comes from other sides than the one before, which is announced with a countdown and can be heard as it begins. In between only stragglers come, one by one and from everywhere, so nobody's back is ever safe.
- **The way.** Two of three squads come from behind and the others from ahead, always on the shortest way to somebody. Whoever of the dead is left behind by 80 m is forgotten. Supplies come down about half way: full ammunition, parts, and a flamethrower for every four people.
- **The clock waits for nobody.** Once all who can walk are at the next position, the way is over, and what was left of its time is added to the time to build.
- Whoever was killed is back, and whoever is down gets up, both when a push is over and when the way is.
- The clock decides and not a count, so nobody ever looks for the last one.

### What comes

Each push draws its rushes from those that are open by then. What has just been added comes more often. The very first rush of all is always the first one of this table, and the last of each night is always the last one.

| From push | Rush | Idea |
|---|---|---|
| 1 | They get up | Walkers only, from one side |
| 1 | The pack | Half of the squads run |
| 1 | The ox | One ox, from two sides |
| 1 | The column | More walkers than usual, all from one side |
| 2 | Voices on the radio | Two howlers, who call squads to where they stand |
| 2 | The hunt | Runners more than walkers |
| 2 | From all sides | Four sides at once |
| 3 | The stampede | Nothing but runners, and fewer of them |
| 3 | Two oxen | Two of them and a howler |
| 4 | The choir | Three howlers |
| 5 | The herd | Four oxen |
| Last of a night | Everybody | All of it, from three sides |

From one push to the next the dead take 12 more health, hit for 2 more, and are 6 % more. Health ends at 320, a blow at 36, and the crowd at the most that there can be.

### Conditions

Each road leads to a position where something is different, or nothing. What is harder brings more parts.

| Condition | What is different | More boxes |
|---|---|---|
| None | | 0 |
| Fog | Nobody sees further than about 30 m | 3 |
| Blackout | No star shells go up | 2 |
| Radio silence | Nobody is told from where they come | 3 |
| Running dead | A third more of the squads run | 4 |
| Ox country | An ox more with every rush | 5 |
| Howling night | A howler more, all the time | 4 |

### What people build

Anything, anywhere. The keys 4 to 7 put a device into somebody's hands, with the tool for it: pliers, a wrench or a hammer. A green shape shows where it would stand, which is where they look, up to 5 m away. A click builds it, and R turns it by an eighth. It stays in the hand for the next one until they take up a weapon again, and they cannot shoot until then.

The shape is red where there is no room, where another device is nearer than 1.4 m, and once 24 stand. It may stand on sandbags, in a house or along the way: only the floor matters, and what loses its floor falls down. The first version had eight fixed spots around each position. Everybody's defences looked the same, so there was nothing to think about.

Everything is paid for with parts that all people share. They begin with five. Boxes with more lie around each position and along the way there, most of them in houses. What is left behind is gone, devices too.

| Device | Parts | What it does |
|---|---|---|
| **Barbed wire** | 1 | Slows down whoever walks through it, and hurts them. It wears out, and an ox tears it down |
| **Fuel barrel** | 2 | Any hit sets it off, also one by mistake. It burns, and hurts people too |
| **Bell** | 2 | Somebody rings it, and all of the dead go for it for 7 seconds. Then it rests for 30 |
| **Machine gun** | 3 | Somebody has to man it, and looks one way only |

Holding the key takes something down and gives half of its parts back, less if it is worn. So it is worth a thought what to take along before the push ends.

### On the screen

Everything has one place, and only what matters now is there.

- **At the top** stands which night and push it is, how long this part lasts, and where people are with what is different there. Below it are the sides that the dead come from, each with an arrow that turns with the player. The same sides light up at the edge of the small map.
- **Under the small map** is everybody who holds out. Whoever is down has a bar there that runs out.
- **At the bottom** are the parts and the four devices, with their keys and what they cost. During a push the tiles shrink to icon and price. Finds lie above the health as icons.
- **The crossroads** asks one thing at a time: first what to take, then where to go. A key pressed just after the first answer does not count as the second one, so that nobody votes by pressing twice.
- **Whoever is down** sees how long they have, and who is nearest and where. Friends see "Help", the name and the distance over them, also from behind a wall or at the edge of the screen.
- **At the end** stand the positions in the order of the way, which of them held, and what everybody has done and found.

### Finds

The dead get stronger from push to push, so people do too. Where a position has held, three things lie before each person. They take one of them, with the keys 4 to 6, and keep it until the stand is over, also when they die. Whoever does not choose in time gets one by chance. Everybody is offered other things, and nobody the same thing twice. There is still no shop: nothing is saved up for.

| Find | What it does |
|---|---|
| Steel vest | 175 health instead of 100 |
| Good boots | Sprints faster, is not slowed down by blows, and carries one more thing to throw |
| Hot coffee | Loads and draws in two thirds of the time |
| Steel cores | Each hit does a quarter more |
| Hip flask | Each kill gives back 5 health |
| Bandolier | All ammunition is back after each push and each march, and not only two magazines |
| Good pliers | Wire that they lay lasts twice as long |
| Toolbox | All parts come back from what they take down |
| Crowbar | One more part from every box that they find |
| Bandages | Helps others up in half the time. Nobody who is alone is offered them |

The first three are part of the state of a soldier (`finds`), as a player's own computer has to predict them.

### How they move

The first version sent all of them one by one along the same shortest way, and they arrived in single file. So now:

- They get up in squads of three to six, in streets, in gardens and inside of houses.
- **Each side has its own way** to the position, which avoids the streets of the others. Some of a squad go around by the next side.
- Each keeps to a lane of its own and leaves room for others while it walks.
- From 13 m on they walk straight at somebody, spread out so that they close in from both sides, and walkers lunge over the last metres.
- They share people among them instead of all going for the nearest. Noise draws them.

### Positions

- A position is a place that people can see and walk around, and no fortress. Walls that are broken stay broken for the whole night.
- **The night is lost when it is overrun:** when nobody has been in it for 20 seconds of a push. Somebody who is down there still counts. Whoever comes back wins that time back at half the speed.
- They lie so far apart that somebody runs from one to the next in about half a minute. There are six of them on Mortain: the market square, the chapel, the hill farm, the south crossroads, the bridge and the abbey gate. Each time begins at another one.
- The night is also lost as soon as nobody is standing any more, and nobody can still get up alone.

### People

- Nobody dies at once. They go down, can crawl and fire a pistol, and a friend can help them up within 45 seconds.
- Whoever bleeds to death is back when the push or the way is over.
- Somebody alone gets up by killing one of the dead within 15 seconds, once in each push.
- Nothing may need a friend, so what pins people down never comes for somebody alone.

### How many

| People | Dead at the same time |
|---|---|
| 1 | 15 |
| 4 | 43 |
| 10 | 100 |

The first rush brings about half of that, and the last ones all of it. Between rushes it is about four tenths of a rush. Howlers and supplies bring some on top, but never more than 120 are up.

The strength of the dead depends on the number of people too. What a push has is meant for about four. Somebody alone has nobody to cover them, and a crowd shoots at the same ones.

| | 1 | 4 | 10 |
|---|---|---|---|
| Health of an ordinary one in the first push | 85 | 100 | 130 |
| What its blow takes | 12 | 15 | 20 |
| Oxen and howlers where the table says two | 1 | 2 | 4 |

An ox takes 45 % more for each person besides the first, on top of that. These numbers are where we start, and playing decides.

## 2. The dead

**They are the fallen of the same battle.** Each is one of the game's own soldiers, in the uniform of one of the three armies, grey in the face, torn and muddy. What makes a kind dangerous is always something that a soldier could have carried, and can be seen from afar in the dark.

| Kind | What it does | What helps | How it looks |
|---|---|---|---|
| **Walker** | Walks slowly, and never alone | Anything | Infantry in what is left of the uniform |
| **Runner** | Runs, and comes from another side than the rest | Shooting it first | No jacket and no helmet: shirt and braces |
| **Howler** | Calls more of them by radio | Killing it before it has finished | A radio on its back with an aerial and an amber lamp, and headphones |
| **Ox** | Charges straight on, through walls too | Stepping aside, and the drum of fuel on its back | A giant in tank tracks and steel plates |
| Creeper | Runs on all fours | Aiming low | A torn shirt |
| Ironclad | Its breastplate stops bullets | The head and the legs | A Soviet steel plate and a helmet |
| Sapper | Runs at the position with a charge | Shooting it from afar | A satchel charge on its chest |
| Burner | Burns, and leaves a fire where it falls | Killing it before it is there | A burnt man with the tanks of a flamethrower |
| Jumper | Leaps at people and pins them down | A friend who hits it | A paratrooper who drags his silk |

The first version has the first four. The others follow one by one, each once the ones before it are fun.

As everywhere (PLAN 2.7): no swastikas, no SS insignia, no real leaders, no camps, gas or ovens.

## 3. Technical facts

- **They need no map of their own.** The ways of the dead are worked out in everything around and between the positions, about 330 x 350 m on Mortain, on any battle map, within a fifth of a second.
- **They get up out of sight:** 20 to 55 m from the position, never within 15 m of anybody, and where nobody can see them or as far away as possible.
- Ten people and a full horde cost the server about 0.7 ms of the 16.6 ms of a tick on a fast computer. Cloudflare is several times slower and has not been measured.
- A hundred of them in sight take about 2 ms of a frame on a fast computer (Apple M5, 1080p, shadows on), which is then drawn in 5 ms. Slow computers have not been measured.
- A hundred take 16 KB/s for each player. All traffic together should stay below 25 KB/s.
- The rules are in `packages/shared/src/last-stand` and `packages/server/src/last-stand`. Ways, blows and tricks of the dead are those of `packages/server/src/night`.

## 4. Order of work

1. Last Stand with six positions, four devices, ten finds and four kinds, and nights that are never the same.
2. Sandbags, mines and floodlights to build.
3. The other five kinds, one by one.
4. Supply Run, and then Outbreak.
