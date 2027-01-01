# The dead

Several modes against the dead instead of one. They share the same dead, the same darkness and the same battlefields, and differ in what people have to do. None of them tells a story, and none has a shop.

| Mode | People | What it is about | State |
|---|---|---|---|
| **Last Stand** | 1 to 10 | Hold a position until dawn against a horde | The first version can be played on the development server |
| **Supply Run** | 1 to 4 | Fetch three cans of fuel and get away. Noise draws the dead | Later |
| **Outbreak** | 6 to 24 | Whoever is killed gets up on the other side | Later |

Nobody can choose any of them yet: `OFFERED_MODES` in `packages/shared/src/rules.ts` leaves them out, and only the development server offers Last Stand. The Night Shift in the hotel was closed on 31 December 2026. Part B describes it, and its code goes once Last Stand has proved itself.

# Part A: the new modes

## 1. Last Stand

The battle is over, and everybody who fell in it gets up again. Up to ten people hold a position on one of the battle maps by night, with the loadouts that they have chosen for themselves. There is nothing to buy and nothing to earn but the morning.

### The night

- **30 seconds to prepare.** Everybody is at the position, next to a box of ammunition.
- **Five pushes** of a minute and a half. Each has a name and an idea of its own.
- **Rushes.** A push has three of them, and the last one four. Each comes from another side, which is announced with a countdown and can be heard as it begins. In between only stragglers come, one by one and from everywhere, so nobody's back is ever safe.
- **A breather of 25 seconds** after each push. Whoever was killed comes back, whoever is down gets up, and everybody gets some ammunition.
- **Supplies** come down in each breather, 24 to 36 m outside of the position. The noise draws a few of the dead. Whoever gets there opens the box for all: full ammunition, the sandbags stand again, and a heavy weapon for every four people lies there. What nobody has fetched by the next box is gone.
- **Dawn** comes after about ten minutes, whatever is still standing. Whoever holds a position by then has won.

The clock decides and not a count, so nobody ever looks for the last one.

| Push | Name | Idea | In the box after it |
|---|---|---|---|
| 1 | They get up | Walkers only, from one side at a time | MG 42 |
| 2 | The pack | Packs of runners, which come around by the flanks | Flamethrower |
| 3 | The ox | Two oxen and the first howler, from two sides | Bren |
| 4 | Voices on the radio | Three howlers, who call squads to where they stand | Flamethrower |
| 5 | Everybody | All of it, from three sides | |

### How they move

The first version sent all of them one by one along the same shortest way, and they arrived in single file. So now:

- They get up in squads of three to six, in streets, in gardens and inside of houses.
- **Each side has its own way** to the position, which avoids the streets of the others. Some of a squad go around by the next side.
- Each keeps to a lane of its own and leaves room for others while it walks.
- From 13 m on they walk straight at somebody, spread out so that they close in from both sides, and walkers lunge over the last metres.
- They share people among them instead of all going for the nearest. Noise draws them.

### Positions

- A position is a place that people can see and walk around, and no fortress. Walls that are broken stay broken for the whole night.
- **It falls when it is overrun:** when nobody has been in it for 20 seconds. Somebody who is down there still counts. Whoever comes back wins that time back at half the speed.
- Three of them lie near each other. When one falls, people fall back to the next, and with the third the night is lost. The first version has one.
- The night is also lost as soon as nobody is standing any more.

### People

- Nobody dies at once. They go down, can crawl and fire a pistol, and a friend can help them up within 45 seconds.
- Whoever bleeds to death is back with the next breather.
- Somebody alone gets up by killing one of the dead within 15 seconds, once in each push.
- Nothing may need a friend, so what pins people down never comes for somebody alone.

### How many

| People | Dead at the same time |
|---|---|
| 1 | 15 |
| 4 | 43 |
| 10 | 100 |

A rush of the first push brings up to six tenths of that, and one of the last all of it. Between rushes it is about four tenths of a rush. Howlers and supplies bring some on top, but never more than 120 are up. These numbers are where we start, and playing decides.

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

- **They need no map of their own.** The ways of the dead are worked out in 150 x 150 m around the position, on any battle map, within a tenth of a second.
- **They get up out of sight:** 20 to 55 m from the position, never within 15 m of anybody, and where nobody can see them or as far away as possible.
- Ten people and a full horde cost the server about 0.7 ms of the 16.6 ms of a tick on a fast computer. Cloudflare is several times slower and has not been measured.
- A hundred of them in sight take about 2 ms of a frame on a fast computer (Apple M5, 1080p, shadows on), which is then drawn in 5 ms. Slow computers have not been measured.
- A hundred take 16 KB/s for each player. All traffic together should stay below 25 KB/s.
- The rules are in `packages/shared/src/last-stand` and `packages/server/src/last-stand`. Ways, blows and tricks of the dead are those of `packages/server/src/night`.

## 4. Order of work

1. Last Stand with one position and four kinds.
2. Three positions.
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
