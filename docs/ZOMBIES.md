# The dead

Several modes against the dead instead of one. They share the same dead, the same darkness and the same battlefields, and differ in what people have to do. None of them tells a story, and none has a shop.

| Mode | People | What it is about | State |
|---|---|---|---|
| **Last Stand** | 1 to 10 | Build, hold and move on, from one position to the next, for as many nights as people dare | The first version can be played on the development server |
| **Supply Run** | 1 to 4 | Fetch three cans of fuel and get away. Noise draws the dead | Later |
| **Outbreak** | 6 to 24 | Whoever is killed gets up on the other side | Later |

Nobody can choose any of them yet: `OFFERED_MODES` in `packages/shared/src/rules.ts` leaves them out, and only the development server offers Last Stand. The Night Shift in the hotel was closed on 31 December 2026. Part B describes it, and its code goes once Last Stand has proved itself.

# Part A: the new modes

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

The first three do the same as three drinks of the Night Shift (`Drink`), as a player's own computer has to predict them. That code stays when the hotel goes.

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
4. The hotel, its film and its shop go.
5. Supply Run, and then Outbreak.

# Part B: Night Shift, closed

The co-op night of the dead for one to four people, as it was when it was closed, and the plan for missions made of the same parts. All numbers live in `packages/shared/src/night/`; this part says what they are for.

## 1. What went wrong before

The first Night Shift had a hundred waves on three maps. It was long and seldom frightening:

- a whole pack came up in one place and arrived in single file,
- people spent minutes looking for the last of the dead,
- most waves were like the one before,
- upgrades worked, but nobody could see that they did.

So the rules are now:

1. **They come to you.** From the first seconds of a wave the dead break in on every side at once, and they run.
2. **No wave is filler.** There are twelve. Each has a name, an idea of its own, and something nobody expects.
3. **Fear needs quiet.** Dark rooms, sounds without a source and one wave of near silence make the loud ones louder.
4. **Strength shows.** Numbers fly off what is hit, weapons change their name and their glow, and a streak of kills is worth more than careful shooting.
5. **It ends.** A night takes about half an hour, and can be won.

## 2. The story

**New Year's Eve 1944, Grand Hotel Morgenruh, somewhere in the Alps.** While the war goes on outside, four commanders meet in the card room once a year and play for it: an American general, a British brigadier, a Soviet marshal and a German field marshal. All of them are invented.

The field marshal loses Belgium, has had enough, and rings the front desk: a wake-up call for six o'clock, please. *For everybody.*

Below the hotel lies the **Office of Night Work**. When Germany ran out of soldiers, a clerk there found the answer in the small print of every contract: *service does not end with death*. The wake-up line of the hotel has been connected to its cellar ever since. The night porter does as he is told. The telephones ring, the drawers open, and the dead queue up to clock in.

The commanders leave through the window. Their four drivers had only come in to get warm. They are the players.

**Tone:** the film is dry comedy, played straight. The night itself is meant to frighten. The dead wear field grey, hotel livery and evening dress. As everywhere (PLAN 2.7): no swastikas, no SS insignia, no real leaders. No camps, gas or ovens either.

## 3. The night

Midnight to six, half an hour on the clock for each wave. Three waves are an act, and each act ends with a boss. When everybody is down, the next try begins with the act that was reached. A host can begin with any act that they have reached before.

**Nobody is told how many waves there are.** The game shows the number of the wave and never the last one, names no act as the last, and offers no act that somebody has not seen yet. People should take the night for endless until the sun rises.

| Wave | Name | Idea |
|---|---|---|
| 1 | Wake-Up Call | Every telephone rings. They come through all the windows at once |
| 2 | Lights Out | The fuse blows in the middle of it. Someone has to start the generator |
| 3 | **The Concierge** | Boss |
| 4 | Room Service | They come up inside, out of floors and lifts, and bring trunks and satchels |
| 5 | Do Not Disturb | Hardly a sound, and hardly anybody. Some guests only move while nobody looks |
| 6 | **The Soprano** | Boss |
| 7 | Kitchen Fire | Burning cooks and the Butcher |
| 8 | Checking Out | It ends early: the sun rises, and the night seems won. Then the clock runs back |
| 9 | **The Foreman** | Boss |
| 10 | Familiar Faces | Some of those who lie there and call for help are not your friends |
| 11 | Full House | Everybody, from everywhere |
| 12 | **The Field Marshal** | Boss, and then the sun rises in earnest |

### How they arrive

- A map lists its **breaches**: windows, graves, vents, lift shafts, holes in ceilings and floors.
- The director divides the surroundings of the people into sectors and lets each newcomer use another breach in another sector, near enough to arrive within seconds.
- They come one by one and all the time. There is no phase in which nobody comes, except where a wave is about that.
- All ordinary dead run. Someone who sprints still gets away, but cannot shoot.

### Alone

The night is made for one person as much as for four. Nothing may need a friend:

- Leapers, whose victims can only wait for help, never come for somebody alone.
- A blow slows nobody who plays alone, so that a crowd cannot hold them until they are dead.
- The crowd is smaller, bosses take less, and doors cost a quarter.
- The Corpse Reviver gets somebody up without help.

### Bosses

A fight against a boss is meant to last about a minute for people who have kept up with what the bar and the polisher sell. The health in `ZOMBIE_TRAITS` was worked out from that, and from what the weapons of that hour can do.

| Boss | What people have to understand |
|---|---|
| **The Concierge** | He strikes the desk bell, the lamps go out, and he stands behind somebody. The keys on his back are his sore place |
| **The Soprano** | She is blind and goes for whoever is loudest: shots, then sprinting, then steps. Who crouches and holds fire is not there for her. Her high note bursts the lamps and bares her throat |
| **The Foreman** | While his time clock runs, whoever is killed near him clocks in again. Stop the clock on his chest first |
| **The Field Marshal** | Plays his hand, one suit at a time. Spades dig up the dead, clubs shake the floor, hearts heal him, diamonds armour him. The card is shown before it counts |

### Special dead

Each breaks one habit. New ones: the **Patient Guest** stands still while anybody looks at it, the **Porter** carries a trunk with company in it, and the **Impostor** lies on the floor under the name of a friend.

## 4. Strength

- **Heat.** Kills in quick succession raise it, and it multiplies all damage, up to three times. It is gone a few seconds after the last kill.
- **The polisher** improves the weapon in hand, three times. Each step has a new name, a glow and more damage, and the second adds an effect.
- **Numbers** show what each hit does.
- **Drinks** from the hotel bar replace the old rations. Nobody can hold more than four, so they are a choice. All are real cocktails of the time.

| Drink | Effect |
|---|---|
| Stone Fence | More health |
| Irish Coffee | Loads and draws faster |
| Moscow Mule | Sprints faster, blows do not slow, more ammunition |
| Corpse Reviver | Gets up alone once, gets others up in half the time |
| Last Word | Whoever goes down takes everything near along, and hits harder from the floor |
| Bloody Mary | Kills heal |
| White Lady | Sees in the dark, hits to the head do more |
| Black Velvet | With the torch off, every hit does more |
| Blue Blazer | Loading an empty weapon sets fire to those around |

New weapons: the **Typewriter**, whose letters add up to a dismissal, after which the dead turn on each other; the **Champagne**, whose corks leap from one to the next; and the **Snow Globe**, which is thrown and draws everything near into its blizzard.

## 5. The map: Hotel Morgenruh

One map, done properly; Vauclair Mill, Hollenfels and Saltgrave are gone. Lobby, bar, card room, ballroom with a stage and a chandelier that can be dropped, kitchen, winter garden, guest rooms upstairs, and the boiler room and the Office below. People begin in the lobby and buy their way through. Every room has at least two ways out and breaches on at least two sides.

Nobody has a map, neither in the corner nor on M. The rooms look different enough from each other to find the way by, and the dead come to the people anyway.

## 6. The film

It lasts about three and a half minutes and is played by the game's own engine in the hotel itself, so that it always looks like the game. It runs before the first night that somebody starts from the menu, can be skipped at any time, and can be watched again with "Watch the film" in the menu.

1. **The cards.** "The following is a true story. Nobody in it has confirmed this." Four generals play for Belgium, the Ardennes, Romania and two goats. Everybody is introduced with one line that does them no honour. The field marshal bets Berlin on four kings, and loses.
2. **The wake-up call.** He telephones the front desk: six o'clock, for everybody. The night porter asks once more, looks at his switchboard, and plugs in every line that there is, the one to Room 0 included. In the cellar a drawer rings.
3. **Room service.** They toast to 1945. Somebody knocks, and the brigadier takes the waiter for the ice. The generals leave through the window, and remember their drivers in the snow. The drivers sit in the lobby. A telephone rings: "Your generals have checked out." "Did they pay?" "It has been put on your room."

It is a list of shots with cameras, actors, lights, subtitles and sounds on one timeline (`packages/client/src/film/screenplay.ts`). Whoever changes it only writes down what is to be seen at which second: breath, blinking, eyes and lips come by themselves. Voices are mumbled by the synthesiser, each general with a throat of his own, and the subtitles say what they mean. The generals and all else in it are invented, and no joke is about victims.

## 7. Technical facts that hold

- One distance field leads all the dead to the nearest person. It is renewed four times a second and knows three floors per square metre.
- At most 64 are up at once. That is what bandwidth (25 KB/s for each player) and a picture 540 lines high can carry.
- The dead are not `Fighter`s. A horde keeps place, speed, health, kind and timers.
- A blow has a wind-up of half a second, so that it can be seen in spite of the delay. At most three strike at the same person.
- Corpses and pieces belong to the client.

## 8. Order of work

1. Director, breaches and the twelve waves.
2. The hotel.
3. Bosses, new special dead and twists.
4. Heat, polisher, drinks and weapons.
5. Sound.
6. The film.
7. Armoury, website and balance with real people.

## 9. Co-op missions

Ravenfield's special operations deal out objectives by match length (1-2 when short, 4-5 when long) [17]. We do the same with hand-made places and shuffled details. 12-15 minutes each, 1-4 people, bots on both sides, three lives shared by the team.

1. **The Bridge at Dusk.** Cross the village unseen or loudly, place two charges on the bridge, hold it for 4 minutes while two enemy tanks and a truck column come, then blow it *with them on it*. The demolition is ordinary destruction, so a stray rocket can do it early, and that is a legal win. Shuffled: patrols, where the charges lie, which bank the tanks use.
2. **Flak Alley.** Three flak guns close the sky. Take each one on foot, turn it round and shoot down the bombers with it. When all three are ours, a player may fly the fighter that lands on the road, and escorts the last wave. It teaches every vehicle in a quarter of an hour.
3. **The Last Tank Home.** One damaged tank, 400 m of village lanes, one driver and three on foot. It must not stop for longer than 20 s, houses may be driven through, and hidden rocket teams must be cleared first. Halfway through night falls, and the radio says that *the dead at the mill have stopped staying dead*. The last stretch uses the horde and leads into Night Shift.

They need objectives (reach, hold, destroy, escort), bot spawns by trigger, and friendly bots that follow. Bots that drive are not needed if enemy tanks follow fixed paths.
