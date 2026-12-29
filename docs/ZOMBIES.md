# Night Shift: a co-op zombie mode, and missions from the same parts

The plan for the zombies and missions of M12 in [PLAN.md](PLAN.md). Numbers marked † were worked out or measured with small scripts. They are starting values for playtests, not truths.

**Section 0 is the mode as it stands. The sections after it are the plan that it grew from:** where they differ, section 0 and the code are right.

## 0. As it stands since 28 December 2026: a hundred waves

The owner asked for a much larger night: 100 waves, many more weapons, dead, minibosses and bosses, and maps that take part. All numbers are in `packages/shared/src/night/`, and [the website](https://rookmarch.party/night-shift/) reads them from there.

### The night

- **Ten hours of ten waves**, from 20:00 to 06:00 on the church clock. Each hour has a name, brings something new and ends with a boss. After wave 100 the sun rises, and the next night begins. A hundred waves in one sitting are hours of play, so two things keep them within reach:
  - whoever opens a room picks the hour at which the night begins (`nightHour`, 1 to 10). A later one gives points and tuning to match, and 45 s before the first wave to spend them;
  - when everybody is down, the next night begins with the first wave of the hour that was reached.
- **Growth.** Up to wave 10 as planned in section 3. After that the count grows with the square root of the wave, and health by 18 a wave, so that late waves are harder but not longer: 84 dead for one and 286 for four in wave 100, with 1,855 health each. The armourer's nine steps, up to 11 times the damage, follow the same curve at about one step an hour.
- **Rests** are 12 s before the first wave, 16 s between waves and 35 s after a boss.
- **Twisted waves** come from wave 9 on, every fifth: a stampede, fog, only crawlers, helmets for all, satchels for all, or no lamps.

### The dead: 38 kinds

| Group | Who | When |
|---|---|---|
| Common | Shambler, Jogger, Sprinter, Creeper, Trencher | From waves 1, 2, 4, 12, 18 |
| Special | Drowned, Howler, Leaper, Doorman, Conscript, Cinder, Courier, Digger, Sawbones, Drummer, Spitter, Frostbite, Wireman, Shade, Widow | One or more new ones in each of the first eight hours |
| Miniboss | Ox, Butcher, Undertaker, Stoker, Bellringer, Sapper, Matron, Hussar | A new one in each wave that ends in 7, a known one in each that ends in 3 from wave 23 on; two in wave 87, three in wave 97 |
| Boss | Old Iron, Organist, Millpond, Big Bertha, Baron, Boilerman, Saint Elmo, Colossus, General Winter, Miller | Every tenth wave; from the sixth hour on with a miniboss |

- What they can do is put together from ten **moves** (`server/src/night/tricks/moves.ts`): charge, shoot, pounce, quake, breathe, call, sink, mend, spit, drum. A new kind is a row in a table, a model and a story.
- A move begins only while its owner walks. One that began on a wall let go of it, and the wave never ended.
- Every heavy one has a **sore place** that takes three times the damage, and some wear plates that only explosives open.
- **Afflictions:** burning, chill and shock. Bosses shrug off some of them.

### What people have

- **To begin with,** everybody has a pistol, a combat knife and grenades, whatever is in their loadouts. All else is bought.
- **Coming back:** whoever fell can return when the wave is over, and does when they press the button.
- **29 weapons that no loadout has:** 17 real ones and 12 inventions, each with an effect of its own (chain lightning, frost, blades that go through a whole row). Molotovs and alarm clocks to throw. None of them appears in battles.
- **Ten stores:** ammunition, gun rack, rations, armourer, quartermaster, smithy, inventor, lucky crate, field telephone (barrage, blockbuster, supplies) and mason (repair, sandbags). Nine rations, and somebody can have all of them at once.
- **Ten machines** that people pay to start: generator, electric wires, floor saws, burner, bell, well, clockwork gunner, organ, cannon, cart. Wires, saws and organ need the generator, which is why one looks for it first.
- **Gifts** of the dead: full load, sure shot, double pay, quiet, good as new, iron skin, cold snap, payday.

### The places

Three, each with its own stores, machines and doors. A room without a chosen map begins on one of them. The open village of Crossroads was a fourth until 29 December 2026.

| Map | What it asks |
|---|---|
| **Vauclair Mill** | Section 5. Five quarters around a mill, six doors, one great loop |
| **Hollenfels** | A castle in the snow on three terraces. People start at the bottom and buy their way up through seven doors: kitchen or armoury, the great hall between them, then chapel garden or keep. The dead come over the walls of every ward. A chute leads back down |
| **Saltgrave** | A fishing port at low tide. Only the slipway leads up from the sea, so the first waves come from one side; every door opens another. A stranded freighter lies outside the walls, with a crate for whoever wades there |

- Rules for all of them, checked by `night-plans.test.ts` and `walled-maps.test.ts`: every store and machine can be reached, every trap lies across a way that has to be held, no store is within reach of another, and the dead reach every place that people can. The top of the lighthouse was safe until ladders of up to 30 m counted.

### Still open

Planks, building, the vote at dawn, flak and tank for the night, events such as the glider, a setting for blood. The balance was tried with simulated people at hours 1, 5, 7 and 9, not yet with friends.

## 1. Pillars and loop

**The pitch:** the dead of a buried front line get up again. One to four soldiers hold a village until dawn, buy better toys between waves, and slowly blow their own shelter to pieces.

1. **Every wave asks a new question.** More health is not a question. A new enemy, a new hole in the wall or a new toy is.
2. **Your house is the third health bar.** Explosives save you now and open a door for the dead later. No CoD or Left 4 Dead does this; it is our one real advantage.
3. **Weapons stay satisfying.** A rifle headshot kills any ordinary zombie in all 20 waves, if upgrades are bought on time†. In late Call of Duty rounds little but the wonder weapons still kills reliably [1].
4. **Nobody watches for long.** Down means crawling and shooting. Dead means back at the next wave.
5. **You can win.** Dawn came at wave 10 in this plan, and comes at wave 100 now. Each hour is a win of its own, and nobody has to play one twice.

**What we take, and what we leave**

| Source | Take | Leave |
|---|---|---|
| Left 4 Dead | Peaks and rests; each special solves one bad habit; adjusting pace, not difficulty [2][3] | Levels that are walked through |
| CoD Zombies | Points, doors, perks, a random box, a map that opens | Slow first rounds, health without end, keeping one crawler alive |
| MW3 (2011) Survival | Three stores: weapons, equipment, air support; hired squads and auto-turrets [4][5] | Buying gated by the player's level (search extract, [5b]): we have no progression |
| Killing Floor 2 | A short trading break; big enemies that rage when hurt but not killed [6] | One store that moves about |

Players complain when hordes get thinner ("only 10 zombies standing there, it's lame") [7], and also when high rounds have too many specials and too much speed. Treyarch answered that with slower zombies that hit harder and fewer specials [8]. So: **many commons, few specials, capped speed.**

**Minute by minute** (four players; solo is the same with fewer dead)

| Time | What happens |
|---|---|
| 0:00 | Spawn in the farmyard with the **full class kit**, 500 points and night fog. First groan at 0:10 |
| 0:15-4 | Waves 1-4, about 35 s each. Second weapon, first door. Some 55 kills for each player already |
| 4-7 | Waves 5-6: Howler, Leaper and Drowned. First upgrade. First "who left the wall open?" |
| 7-8 | Wave 7: the Ox comes *through* the wall |
| 8-12 | Waves 8-9: flak hill or workshop, mines, the first mortar call |
| 12-15 | Wave 10: Old Iron. The church bell rings and the sky turns grey |
| 15 | **Vote, 30 s:** *Leave on the truck* (win) or *Stay* (endless, next exit at wave 20, about 40 min†) |

It ends with a win at an exit, or when all are down at once. The result screen shows the wave, kills, revives, "walls you destroyed yourself" and one silly award each. Nothing is stored.

**Players:** 1-4. I would not allow more at first: readability, revives and income are tuned for four, and the kill feed becomes noise beyond that. The arithmetic holds for six, so keep the limit a constant and try 5-6 in private rooms later. Solo gets one free second wind; bots can fill the other places if the room wants.

**Tone:** pulp, not horror. No gas, camps, ovens, armbands or real units. The dead wear rags of every army and village clothes, so nobody's nation is "the zombies". Blood is dark, chunky voxels, with an option for turnips.

## 2. Enemies

All use separate rigid voxel parts, so pieces come off: helmets fly, arms drop, and legs lost make a crawler. `H` is the common health of the wave (section 3). Players walk at 4.5 m/s, sprint at 6.8, aim at 2.8 and crouch at 2.2, so walking away from a sprinter fails and sprinting away works, though nobody can fire then.

### Common dead

| Name | Looks and sound | Health, speed (m/s) | Behaviour | Answer | From |
|---|---|---|---|---|---|
| **Shambler** | Grey-green rags, hanging arms, dim yellow eyes; low groan | H, 1.8 | Swipes after a 0.5 s wind-up, 20 damage | Anything | 1 |
| **Jogger** | Same body, leaning forward, arms out; panting | H, 3.8 | Same swipe | Heads | 2 |
| **Sprinter** | Shirtsleeves, pale, orange eyes that leave a short streak; rising shriek | 0.7 H, 6.0 | Runs around the flank | SMG, shotgun | 4 |
| **Iron Head** | Steel helmet, any nation's shape; metallic *clonk* | H, as its tier | The helmet eats the first head hit and flies off | Chest, or two heads; bolt rifle goes through | 3 |
| **Crawler** | Whoever lost their legs; scraping | What is left, 1.5 | Under windows and wire, bites ankles | Spade | Any |
| **Digger** | Miner's lamp, pickaxe; *tock tock* on walls | 1.5 H, 2.6 | Prefers walls and breaks planks three times as fast | See the lamp, shoot it first | 5 |

Damage per swipe is 20 up to wave 5, then 25, then 30 from wave 15. At most **three** zombies attack one player at a time; the rest crowd. A hit slows the victim to 60% for 0.4 s, which keeps "even a single infected dangerous", as Booth puts it [3], but never freezes them.

### Specials

Booth's rule: each exists to break one habit. The Hunter punishes stragglers, the Smoker splits tight teams, the Boomer stops people from shooting everything that moves [3].

| Name | Breaks the habit of | Looks and sound | Health, speed | Attack | Answer | From |
|---|---|---|---|---|---|---|
| **Howler** | Ignoring priorities | Air-raid warden, red hand-crank siren on the back; heard across the map | 2 H, 2.5 | Stands off and cranks for 4 s, then calls 6-10 more dead and speeds up all within 20 m | Interrupt the crank. **Sniper**, bolt rifle | 5 |
| **Drowned** | Shooting at arm's length; sitting in one corner | Swollen, blue-green, weeds, glowing belly; gurgle | 3 H, 1.6 | Bursts within 3 m into a puddle that blinds, slows and hurts for 8 s; throws one up to 15 m | Kill it far away or lure it into its friends. **Rifleman** | 5 |
| **Leaper** | Walking alone; standing on roofs | Torn white parachute trailing from the shoulders; flapping cloth, then silence | 1.5 H, 5.5 | Leaps 12 m and pins one player: 10 damage/s. Does not come for someone who plays alone | Any friend's hit or shove. **Shock trooper**, **Shotgunner** | 6 |
| **Doorman** | Everyone firing the same way | Carries a farmhouse door; slow knocking | 2 H behind a 600-health door, 2.2 | The door stops bullets for the crowd behind it, then bashes | Flank, legs, explosives. **Anti-tank**, grenades | 8 |
| **Cinder** | Turtling behind planks | Burnt tank crewman, embers, red fuel can on the back; crackle | 2 H, 2.8 | Lobs fire 25 m: burns wood and denies ground for 6 s | Hit the can: 5 m blast that kills commons. **Sniper**, **Support** | 11 |

Living specials are capped at players + 1, never two of the same kind together before wave 11. Each announces itself by sound 2 s before it can act.

### Minibosses

Health is `base x M x H/190`, where M is the player factor of section 3. A thin bar shows at the top.

- **The Ox** (wave 7). A 2.6 m farmhand with a yoke and one huge arm. Heavy steps, bull snort. Base 2,000. Walks at 3, and charges at 8 m/s in a straight line after a 1 s stamp. The charge goes **through brick**, leaves a hole the size of a rocket's, and carries one player along. *Weak point:* the lantern grown into its back, x3. *Counter:* step aside; if it hits stone it is stunned for 3 s. A rocket mid-charge drops it. **Anti-tank**, **Shotgunner**.
- **The Limber** (wave 12). A gunner fused with a field gun, dragging its trail; iron squeal. Base 2,500, 1.2 m/s. From 40-60 m it fires a slow shell every 7 s, like a tank's (power 5). It is a siege: it takes your house apart until somebody goes out. *Weak point:* the open breech for 2 s after each shot. **Sniper** opens, **flak** or **tank** ends it.
- **The Widow** (an event, not a wave). Sits weeping in the graveyard. Leave her alone and nothing happens. A shot or a lamp near her sends her after *one* player at 6.5 m/s. She drops a free perk. She is our Witch: a danger you can hear and choose [3].

### Boss: Old Iron (wave 10; twice the health at 20)

A burnt-out tank worn like a shell by something large. Total 9,000 x M: about 90 s by my estimate, if a team on Tuned II hits it 40% of the time.

| Phase | Health | What it does | Weak point |
|---|---|---|---|
| **1. The hull** | 40% | Drives in and shells the houses (power 5). Commons keep coming at half rate | Engine deck at the rear (x3); the hatch while it reloads. Plates ignore bullets, rockets do 500 |
| **2. The legs** | 35% | The hull stands up on six arms. Stamps (knockback), rams walls, throws rubble | Red joints: two broken legs topple it for 6 s with the belly open (x3) |
| **3. The driver** | 25% | Hull off: a tall burning thing at 5.5 m/s that jumps between roofs | Everything. Finally, simply shoot it |

At wave 20 a second hull drives in during phase 2. A bomb on phase 1 is the best moment of the mode, so give it a camera shake and silence afterwards.

## 3. Waves and director

`w` is the wave, `p` the players. All worked out by script†.

- **Player factor** `M` = 1 / 1.8 / 2.6 / 3.4
- **Count** = round(8 + 3.2w + 0.1w²) x M, spawned over time
- **Alive at once** = min(cap, (10 + 2.5w)(0.7 + 0.3p)); cap = 28 / 40 / 52 / 64
- **Health** H = 100 + 15(w-1) up to wave 10, then x1.06 a wave. Players never change it
- **Sprinters** = min(45%, 5% x (w-3)); **joggers** = min(90% - sprinters, 12% x (w-1)); at least 10% shamble for ever
- **Specials** = (w-2)/3 x M from wave 5

For comparison, CoD starts at 150 health, adds 100 a round to round 9, then multiplies by 1.1 [9]. It allows 24 alive plus 6 for each further player [9] and, for two or more players from round 10 on, 24 + 0.18r²(p-1) in total [10]. Left 4 Dead 2 allows 30 commons by default [11]. We have **more bodies with less health**.

| Wave | H | Walk/jog/sprint % | Total for 1 / 2 / 3 / 4 | Alive 1 / 4 | Specials 1 / 2 / 3 / 4 | Mini or boss |
|---|---|---|---|---|---|---|
| 1 | 100 | 100/0/0 | 11 / 20 / 29 / 37 | 13 / 24 | 0 / 0 / 0 / 0 | - |
| 2 | 115 | 88/12/0 | 15 / 27 / 39 / 51 | 15 / 29 | 0 / 0 / 0 / 0 | - |
| 3 | 130 | 76/24/0 | 19 / 34 / 49 / 65 | 18 / 33 | 0 / 0 / 0 / 0 | - |
| 4 | 145 | 59/36/5 | 22 / 40 / 57 / 75 | 20 / 38 | 0 / 0 / 0 / 0 | - |
| 5 | 160 | 42/48/10 | 27 / 49 / 70 / 92 | 23 / 43 | 1 / 2 / 3 / 3 | - |
| 6 | 175 | 25/60/15 | 31 / 56 / 81 / 105 | 25 / 48 | 1 / 2 / 3 / 5 | - |
| 7 | 190 | 10/70/20 | 35 / 63 / 91 / 119 | 28 / 52 | 2 / 3 / 4 / 6 | Ox |
| 8 | 205 | 10/65/25 | 40 / 72 / 104 / 136 | 28 / 57 | 2 / 4 / 5 / 7 | - |
| 9 | 220 | 10/60/30 | 45 / 81 / 117 / 153 | 28 / 62 | 2 / 4 / 6 / 8 | - |
| 10 | 235 | 10/55/35 | 50 / 90 / 130 / 170 | 28 / 64 | 3 / 5 / 7 / 9 | Old Iron |
| 11 | 249 | 10/50/40 | 55 / 99 / 143 / 187 | 28 / 64 | 3 / 5 / 8 / 10 | - |
| 12 | 264 | 10/45/45 | 61 / 110 / 159 / 207 | 28 / 64 | 3 / 6 / 9 / 11 | Limber |
| 13 | 280 | 10/45/45 | 67 / 121 / 174 / 228 | 28 / 64 | 4 / 7 / 10 / 12 | - |
| 14 | 297 | 10/45/45 | 72 / 130 / 187 / 245 | 28 / 64 | 4 / 7 / 10 / 14 | - |
| 15 | 314 | 10/45/45 | 79 / 142 / 205 / 269 | 28 / 64 | 4 / 8 / 11 / 15 | Ox + Limber |
| 16 | 333 | 10/45/45 | 85 / 153 / 221 / 289 | 28 / 64 | 5 / 8 / 12 / 16 | - |
| 17 | 353 | 10/45/45 | 91 / 164 / 237 / 309 | 28 / 64 | 5 / 9 / 13 / 17 | - |
| 18 | 375 | 10/45/45 | 98 / 176 / 255 / 333 | 28 / 64 | 5 / 10 / 14 / 18 | 1, random |
| 19 | 397 | 10/45/45 | 105 / 189 / 273 / 357 | 28 / 64 | 6 / 10 / 15 / 19 | - |
| 20 | 421 | 10/45/45 | 112 / 202 / 291 / 381 | 28 / 64 | 6 / 11 / 16 / 20 | Old Iron |

**The breather** is 30 s, or shorter if everyone holds the ready key. Stores also work during a wave, at your own risk. The next wave starts 90 s after the last spawn whatever happens, and after 20 s the last three zombies turn into sprinters. So nobody can park one crawler and tidy the house.

### The director

Booth's loop is build up, sustain the peak for 3-5 s, let it fade, relax for 30-45 s; it changes *when* things come, never *how strong* they are, and leaves bosses alone [2]. Our waves are short, so the numbers shrink.

*Stress* per player, 0 to 1: + damage taken / 100; +0.5 when downed; +0.05 for a kill within 5 m (+0.02 within 12 m); -0.08 a second when nothing is within 8 m. The director uses the most stressed player.

| State | Spawning | Leaves when |
|---|---|---|
| **Build up** | Packs of 3-8 every 4 s up to the alive limit, specials allowed | Stress > 0.8 |
| **Peak** | Goes on | 4 s have passed |
| **Fade** | Stops | Stress < 0.5 |
| **Rest** | One shambler every 3 s, no specials | 8-15 s, chosen at random |

The total of a wave never shrinks. The dead that were held back come later, so playing badly buys air and not points.

**Where they come from.** A spawn must be 20-60 steps away by the flow field, out of everybody's sight (one ray to each living player) and at least 18 m off. 60% come from the side that is watched least, 25% from the front, 15% out of something: a grave, a cellar hatch, a hay cart. Who has been stuck for 10 s sinks away and returns elsewhere.

**Siege rule.** If all players have stayed within 10 m of each other for 60 s and stress stays below 0.4, the next special is one that opens positions: Digger pack, Cinder, Drowned or a Limber shell. It is an answer, not a punishment.

**Events** give each night its own story. Two are dealt out of the deck in waves 3-9, never the same twice: "Low probability + high drama = memorable" [3].

- **Dead glider.** A glider full of Leapers crosses the map. Shoot it down with the flak gun: 500 points each and no Leapers.
- **Thick fog.** Sight falls to 15 m, and only lamps and eyes show. Commons only.
- **The organ plays.** While the church organ plays, the dead walk there. Whoever stops it wins a crate, and gets their attention.
- **Supply drop.** A parachute crate lands in a closed area. 60 s to fetch it.
- **Stampede.** Forty dead sheep run straight through the village. Do not stand in the road.
- **The Widow.** See section 2.

## 4. Economy

**Income.** Each common zombie is a pot of 40 points alone and 45 in a team, each special one of 100 to 120. A miniboss pays every player 400 and Old Iron 1,500. A headshot kill adds 20 for the shooter. The end of a wave pays everyone 100 + 10w.

CoD pays 10 for each hit, 50 for a kill and a bonus of 50 for the head or 80 for melee [12]. That rewards emptying weak guns into bodies. We pay **per zombie**, so weapon and accuracy do not change the pot. **Half of each bounty goes by damage done, half to everyone who is not dead.** Whoever does a tenth of the damage in a team of four still gets 70% of the average bounty, and nobody shouts "my kill".

**Prices**

| Store | Item | Points |
|---|---|---|
| **Ammo crate** (every area) | Refill all | 300 |
| | 2 grenades / 5 rockets / plate mine | 200 / 600 / 250 |
| **Gun rack** | Pistol to semi-automatic, one more weapon of any class or nation | 500-900 |
| | Scoped rifle, machine gun, rocket launcher | 1,200-1,500 |
| **Armourer** (workshop) | Tuned I / II / III: damage x1.5 / x2.25 / x3 for all you carry, and a new look | 1,500 / 3,000 / 5,000 |
| **Builder's yard** | Nail planks over a hole (up to 12 blocks) / sandbag wall / 3 m barbed wire | 100 / 150 / 200 |
| | **Clockwork Gunner**, a wind-up MG with 400 rounds; rewind 500 | 2,000 |
| | Rebuild a wall as it was (3 x 3 m) | 600 |
| **Field telephone** | Mortar (8 shells, 6 s) / strafing run / one big bomb | 1,500 / 2,000 / 3,500 |
| | **Conscript**: a bot rifleman for 3 waves, one per player | 2,000 |
| **Mystery crate** | Anything, sometimes a chicken | 800 |
| **Shared**, price for four; fewer players pay a quarter each. Anyone adds 100 at a time | Doors | 750-1,500 |
| | Get the flak gun working | 1,000 |
| | **The tank**, from wave 8, fuel for 2 waves; a can 1,500 | 8,000 |

**Rations**, our perks. As many as somebody can pay for; death takes them, being revived does not.

| Name | Effect | Points |
|---|---|---|
| Iron Rations | 150 health | 2,000 |
| Strong Coffee | Reload and draw 35% faster | 1,500 |
| Dry Socks | Sprint 10% faster; hits do not slow you | 1,500 |
| Medic's Flask | Revive in 2 s; healing starts after 3 s | 1,500 |
| Deep Pockets | Half as much ammunition again, one more grenade | 1,500 |
| Smelling Salts | Get up by yourself once; one at a time | 1,500, +500 each time |
| Lucky Charm | Once a wave, a deadly hit leaves you 1 health | 3,000 |

**Does it fit?**† Income for each player, with 30% headshot kills:

| Wave | Income, 1 / 4 players | Sum since the start (500) | Refills of ammunition needed, in points |
|---|---|---|---|
| 1 | 616 / 582 | 1,116 / 1,082 | under 100 |
| 5 | 1,492 / 1,411 | 5,574 / 5,318 | 188 / 158 |
| 10 | 4,300 / 4,132 | 18,620 / 17,856 | 368 / 306 |
| 15 | 5,084 / 4,921 | 38,134 / 36,514 | 753 / 652 |
| 20 | 7,552 / 7,246 | 66,720 / 63,741 | 1,084 / 919 |

The script buys a plain plan, door shares and upkeep of 100-1,300 a wave included. The average player has the second weapon after wave 1, Tuned I after 4-5, Iron Rations after 6-7, Tuned II after 8-9, the tank share after 11 and Tuned III after 13. About 21,000 points stay free by wave 20 for call-ins, gunners and mistakes. A player with only 70% of that income buys everything at most two waves later than planned. The assumptions are 55% of bullets hitting and one refill holding 6,000 base damage. If playtests differ, turn the bounty and nothing else.

**Down, not out**

- At 0 health you go down: pistol, crawling at 1 m/s, 45 s to bleed out, then 30, then 15 in the same wave. A revive takes 4 s and pays the helper 100.
- **Alone**, one free second wind per night: kill a zombie from the ground within 15 s and stand up. MW3 previewed a similar self-revive [13].
- Dead players return when the wave ends, with class kit and tuning but without rations. All down at once ends the night.
- **Friendly fire** in the lobby: *off* (default), *a quarter*, *full*. Your own explosives always hurt you, as today. Whatever the setting, burning a friend's planks is allowed and funny.

**Classes keep their identity**, with one night-time talent each and no new numbers in PvP:

| Class | At night |
|---|---|
| Rifleman | Bullets go through one zombie more; both rifle types available |
| Shock trooper | Smoke makes the dead lose whoever is inside: the revive tool |
| Shotgunner | Point-blank shots throw commons back 2 m |
| Support | Ammo box refills bullets for free; builds at half price |
| Anti-tank | Five rockets, x1.5 on weak points |
| Sniper | Marks minibosses and specials: +25% damage from all for 4 s. Gets a pistol, which it lacks today |

**Ammunition is limited here**, unlike in a match, through the `spares` field that `FirearmState` already has. Each wave gives two magazines free and blades never run out, so nobody is ever helpless. It is what makes Support loved.

## 5. The map: Vauclair Mill

**Built**, in `packages/shared/src/maps/vauclair-mill/`. What came out different is at the end of this section.

A walled mill village of 96 x 96 m, set in the large world so that the rest can be dark fields. Night, lamps, fog from 25 to 70 m.

```
 fields    ~ ~ ~ ~ spawn: north wood ~ ~ ~ ~        N
 ~ +-----------------+   +------------------+ ~     ^
 ~ | D CHURCH        |   | E FLAK HILL      | ~
 ~ | tower, organ,   |=2=| orchard, flak    | ~   =1= door 750
 ~ | graveyard  [R]  |   | pit, telephone[C]| ~   =2= door 1,000
 ~ +---=2=---#-------+   +---------=2=------+ ~   =3= door 1,500
 ~     |     #  mill stream (slow)  |         ~   ### cellar tunnel,
 ~ +---+-----#-------+===bridge=====+-------+ ~       opened by any
 ~ | B STREET #      |   | C WORKSHOP       | ~       rocket or shell
 ~ | bakery [R], inn |=1=| armourer [T],    | ~   [G] guns  [R] rations
 ~ | two storeys     |   | tank shed, yard  | ~   [B] builder [C] call-ins
 ~ +---=1=---#-------+   +---=3=------------+ ~   [T] tuning
 ~     |     #               |                ~
 ~ +---+-----#---------------+--------------+ ~
 ~ | A FARMYARD (start) farmhouse, barn,    | ~
 ~ | well, stone wall   [G] [B]             | ~
 ~ +-----gate---------------------gap-------+ ~
   ~ ~ ~ ~ ~ spawn: road and sunken lane ~ ~ ~
```

**Rules for the builder**

1. **A loop in every area**, at least 25 m round. Leading a crowd in circles is a skill people love; Leapers and Cinders keep it from being the only one.
2. **Four good positions, each with a flaw.** *Farmhouse:* strong walls, two doors, three windows. *Inn, upper floor:* wonderful view, plaster walls, wooden floor that fire eats. *Church tower:* best for snipers, one ladder and Leapers. *Flak pit:* the gun sweeps the road and is open behind.
3. **No position with fewer than three ways in**, of which one may start as a breakable wall. Core material never closes a room, only a quarter.
4. **Whatever a player can reach, the dead can reach.** Today's `WalkGrid` knows one floor per square metre, so every upper floor would be a safe place. That is the first thing to fix (section 6). Where walking fails, commons climb on each other after 6 s.
5. **Doors are choices.** From A, B costs 750 and C 1,500, or 750 more through B: rations first, or straight to the armourer?
6. **Unopened areas breathe.** Dead come through them, and you hear them behind the door.

**What holes mean.** Planks (wood, resistance 1) fall to hands: one block each 1.5 s per zombie, at most three at a cell. Sandbags take them five times as long. Brick and stone yield only to the Ox, the Limber, Old Iron and **you**. A rocket opens a hole of 1 m radius in brick and a tank shell one of 2 m, so each panic shot indoors costs 100 points of planks or a permanent new door. Holes also help: a rocket through the inn wall makes a firing slit on the bridge, a mortar on the road makes a crater in which walkers slow down, and dropping the bridge closes one route until the dead fill the stream. Ladders and falling (milestone M9) fit: the dead that fall over 4 m become crawlers, and an Ox throws people off roofs.

**As it was built**

- *Walls.* They are 4.5 m high: too high for people even from an upper floor, and low enough for the dead, who climb 5 m. The walls between the quarters and around all but the farm have a heart of core, or the first rocket would save 1,500 points. The farm's own walls break.
- *Doors.* Six: Street gate 750, Mill gate 750 (street to workshop), Churchyard gate, Bridge gate and Orchard gate (church to hill) 1,000 each, Yard gate 1,500. The Orchard gate is not in the sketch: it closes the great loop through all five quarters. Prices are for four, and fewer pay a quarter each, rounded up to 10. Whoever stands before a door pays all that is missing or 100 of it, from either side. When somebody leaves, the price falls and the door may open by that alone. All doors are shut again in the next night.
- *On the wire* a door is a store with a number after the last store, so a purchase needs no message of its own. `NightState.doors` says what is missing for each.
- *The tunnel* runs along the western wall, from the farm under the street and the stream to the crypt. Brick walls close it at the farm and at the church; a stair in the bakery's alley leads down between them. Only explosives open them: an anti-tank soldier gets from quarter to quarter without paying.
- *The stream* slows the living and the dead to 60%.
- *Ways round for the daring.* From the belfry one can jump on to the nave, from there on to the outer wall, and so into any quarter. That needs the churchyard first, and the dead come after.
- *Stores.* Five ammunition crates and two gun racks, so that no quarter is without; rations in the street and the church; one armourer, in the forge. The telephone hut and the tank shed stand there, but nothing can be bought in them yet, and there is no builder's yard.
- *Props stand on `ground`*, which is the floor of the cellars where there are any. Never put one over the tunnel: it lands inside and blocks it.
- *Checked:* the dead reach every place that people can reach, jumps and ladders included. Simulated teams were put into the farmhouse, its loft, the inn, the belfry, the nave, the flak pit, the tank shed, the mill, the tunnel, the stream and on to the outer wall; the dead overran them everywhere, but for one team that saw the dawn in the tank shed, and none of the dead got stuck for long.

## 6. Technical plan

**The good news:** the parts that usually hurt already exist. Explosions are 13 bytes, the server owns everything, bots walk by distance fields, and four people cost far less than 24.

### Movement: one field for everybody

`Search` already spreads outward from a goal over the cells, and any number of walkers read the result for free. Supreme Commander 2 did the same for hundreds to thousands of units: a cost field, an integration field, then directions, rebuilt in time slices where walls change [14]. The changes:

- **All living players are goals of a single search**, so the field answers "which way to the nearest meat". A player who is chased by many starts with a handicap of a few steps, which spreads the crowd without any extra logic.
- **Up to three floors per cell**, for the 96 x 96 m only: 27,648 nodes against 65,536 today.
- **Breakable cells cost, they do not block:** plank 15 steps, sandbag 25, brick 40 (heavies only). So a zombie takes an open door within 15 steps and otherwise chews. Players of 7 Days to Die complain about dead that dig at walls instead of following the way in [15]; a visible, constant price avoids that. **Because every wall has a price, no corner is unbeatable.**
- Two fields: *hands* and *heavies*. Each is renewed four times a second.
- The last 4 m are walked straight if the way is clear. Neighbours push apart through a hash of 1 m cells.
- Zombies are **not** `Fighter`s: no command queue, no predicted soldier, no arsenal. A `Horde` keeps plain arrays: place, speed, health, kind, state, timers.

### Server time

Measured† with stand-alone code on an M4, not on Cloudflare:

| Work | Time |
|---|---|
| One whole field, 27,648 nodes | 1.6 ms median, 3.1 ms p99. In slices of 10,000 nodes: about 0.6 ms in 6 of 15 ticks |
| Moving 64 / 128 zombies | 0.02 / 0.03 ms a tick |
| One shotgun blast, 9 pellets rewound 15 ticks, 64 targets | 0.23 ms; **0.03 ms with a distance check first** |
| Writing 64 poses for 4 players | under 0.03 ms |

I budget **1.5 ms of the 4 ms** in PLAN 4.8, allowing for a slower processor. The trap is the third row: `Projectiles` tests all six boxes of each combatant in every rewound tick. That is harmless with 24 soldiers and not with four shotguns and 64 zombies. Add the distance check before anything else.

### Bandwidth

From the real encoders: a player pose is 13 bytes, your own state on foot 45, a whole snapshot without others 63, a shot 19, a burst 13, a block 6.

A zombie pose needs **9 bytes**: id 1, place 6 (`writePlace`), yaw 1, state 1. Its kind, looks and start go once in a `rise` message of about 10 bytes, its end in a `fall` message of 5. WebSocket delivers everything in order, so the server may skip or thin out poses without acknowledgements: 30 Hz within 30 m or in view, 10 Hz beyond, nothing for who stands still.

| Alive | Near | Horde | Snapshots of 4 players | Events, frames | **Total per player** |
|---|---|---|---|---|---|
| 64 | 64, all at 30 Hz | 17.5 | 3.1 | 1.1 | **21.7 KB/s** |
| 64 | 40 | 13.1 | 3.1 | 1.1 | **17.3 KB/s** |
| 96 | 40 | 16.0 | 3.1 | 1.1 | **20.2 KB/s** |

All below the limit of 25. As ordinary player poses, 64 zombies alone would take 25.0. Fiedler's deltas could halve this [16], but we do not need them.

**Living at most: 64.** Test with 96. Bandwidth and time would allow it; what 540 lines of picture can show is the real limit. The count in a wave is not limited.

### Client

- **Instancing** as in `SoldiersView`: one `InstancedMesh` per part. Three heads, three torsos, two helmets, arms, thighs and shins make about 12 draw calls for all commons, and tints vary them. With specials, boss, gibs and puddles about 50 of the 300 allowed, and about 32,000 triangles at 500 per body.
- **Corpses belong to the client**: up to 40, sinking after 8 s. The server forgets the dead at once.
- **Gibs and dust:** one mesh of 300 cubes.
- **Prediction:** zombies never block players, they slow them. The slowness goes into the predicted soldier; solid bodies seen 100 ms late would cause corrections all the time. A swipe has a wind-up of 0.5 s, long enough to be seen at 150 ms.
- **Sound:** the 6 nearest dead have voices, all others share one crowd murmur by count and direction. Every special has one sound nobody else has.

### Reused and new

| Reused as it is | Changed | New |
|---|---|---|
| Movement, weapons, grenades, smoke, ammo boxes, sandbags | `Battle`: split the arena (bodies, bullets, vehicles) from the rules (match, night, mission) | `Horde`, `Director`, `Wallet` and stores |
| `shatter`, chunk checks, late joining | `Projectiles`: distance check, targets other than people, friendly fire | Downed state and revive |
| Tanks, flak, their seats | `WalkGrid` and `Search`: floors, prices, several goals | `rise`, `horde`, `fall`, `wallet`, `buy` messages |
| Bots as Conscripts and companions | `Fighter`: highest health of its own, waiting for the wave's end | Zombie models, rig, sounds, HUD, map |
| Lobby and room codes | Room record: mode, friendly fire, difficulty | Old Iron |

**Risks**

| Risk | Response |
|---|---|
| 12 source files import the village directly, `shatter` and `WalkGrid` among them | Maps must become data first. This is a condition, not a detail |
| Three-floor field wrong after blasts | Tests with random holes: from every free cell the field must reach a player |
| Cloudflare slower than an M4 | Measure step 1 there with 64 zombies before building on it. Second lever: field twice a second |
| `Battle` split breaks the match | Do it alone, with the present tests and no new behaviour |
| Cloudflare advises at most 1,000 requests a second per object [18] | Four players send 240. A full match of 24 sends 1,440, so check whether socket messages count |
| Too dark at 540 lines | Eyes, lamps and rim colours glow through the fog; test each silhouette at 30 m |
| 30 new models eat the milestone | Commons share one body; each special is that body plus one large prop |
| Bandwidth peak with flames and four machine guns | Extend the load test with a fake horde |

## 7. Co-op missions

Ravenfield's special operations deal out objectives by match length (1-2 when short, 4-5 when long) [17]. We do the same with hand-made places and shuffled details. 12-15 minutes each, 1-4 people, bots on both sides, three lives shared by the team.

1. **The Bridge at Dusk.** Cross the village unseen or loudly, place two charges on the bridge, hold it for 4 minutes while two enemy tanks and a truck column come, then blow it *with them on it*. The demolition is ordinary destruction, so a stray rocket can do it early, and that is a legal win. Shuffled: patrols, where the charges lie, which bank the tanks use.
2. **Flak Alley.** Three flak guns close the sky. Take each one on foot, turn it round and shoot down the bombers with it. When all three are ours, a player may fly the fighter that lands on the road, and escorts the last wave. It teaches every vehicle in a quarter of an hour.
3. **The Last Tank Home.** One damaged tank, 400 m of village lanes, one driver and three on foot. It must not stop for longer than 20 s, houses may be driven through, and hidden rocket teams must be cleared first. Halfway through night falls, and the radio says that *the dead at the mill have stopped staying dead*. The last stretch uses the horde and leads into Night Shift.

They need objectives (reach, hold, destroy, escort), bot spawns by trigger, and friendly bots that follow. Bots that drive are not needed if enemy tanks follow fixed paths.

## 8. Build order

Each step can be played, and each ends with friends in a room.

**Where it stood before section 0:** steps 0 to 3 are built, and of the later ones the director, the floors, the Drowned, Howler, Leaper and Doorman, the Ox and Old Iron. These came before the new map, because they are what makes a wave worth remembering. The night takes place at Vauclair Mill, with doors that people open together; planks, digging and the builder's yard are still missing. Crossroads kept its night until it was taken out, without vehicles but with its fixed guns, for whoever asks for that map. There the stores were two ammunition crates, a gun rack, the rations stall and the armourer, which stood far enough apart that nobody holds out beside all of them. Lamps hang in its houses and stand beside its roads; they are blocks like any other and can be shot out. Dawn comes after wave 10, and then the next night begins: the vote, the truck and the endless night are still missing.

What turned out different from the plan above:

- The dead start their blow at 1.4 m and reach 1.8 m. They keep 0.95 m away from people, or else they stand inside the picture.
- Every zombie is sent 15 times a second, near or far, with 10 bytes. There is no message for its rise.
- The breather is 25 s, and the first one 12 s. There is no ready key yet.
- Blood and the turnips instead of it are not a setting yet.
- Packs grow with the people and the waves: 3 to 8 are too few for a team, which then never saw more than half of what may be up at once.
- Someone out in the fields for more than 5 s is hurt twice a second, because the dead cannot follow there.
- Whoever comes later gets 300 points for each wave missed. Every wave gives two magazines and what the class throws.
- All rations can be had at once, and salts work after 4 s, before a friend could help.
- Balance by script with simulated people who shop but do not think: alone they fall in waves 8 to 10, weak teams in 7 or 8, and good teams see the dawn after about 12 minutes. With the specials and minibosses, and people who step aside when one charges, those alone fall in waves 7 and 8, and about half of the teams of four see the dawn after about 14 minutes. The others fall to the Ox.
- At Vauclair Mill the same simulated people do as well as on Crossroads while they leave the doors shut. Those who open all of them fall one or two waves earlier, as they pay for room that they are too simple to use.
- The Drowned come from wave 4 on, so that every wave from there on brings something new. They burst beside people and throw nothing; the pool stays for 8 s. Shot from afar they burst among their own.
- A Howler calls 5 more, and 2 for each further person. It does not speed anybody up.
- Nobody pushes a Leaper off yet: any hit on it by a friend frees whoever lies under it, and otherwise it lets go after 8 s. It never holds the only one who is still up, and in a night of one person it does not come at all: nothing there may need a friend.
- Heavies take a multiple of the health of an ordinary one of their wave, times the player factor: the Ox 9.5, Old Iron 16. The Ox throws people aside instead of carrying one along.
- Old Iron is one body and not a hull with six arms: plates that bullets do not pass and a gun with the power of a tank's; without the plates it has lost the gun and only charges; below 30% of its health it runs. The furnace on its back takes three times the damage in every phase.

| Step | What | Fun test |
|---|---|---|
| **0** | Split `Battle`; maps as data; distance check in `Projectiles` | The match is unchanged |
| **1** | 64 Shamblers and Joggers on today's village, one field, new messages, waves by formula. No store | Is shooting a crowd good for five minutes? **If not, stop here** |
| **2** | Heads, helmets, legs and gibs come off; hit sounds; night | Do people laugh? |
| **3** | Downed and revive, points, gun rack, ammo, Tuned I, ending | Three full nights to wave 8 |
| **4** | Floors, planks, digging, Digger, Drowned, Howler, the director | "Who left the wall open?" is said |
| **5** | Vauclair Mill with doors, rations, builder's yard, Leaper, Doorman | Two teams choose different doors |
| **6** | The Ox, then Old Iron; dawn, vote, truck | Somebody wins and wants another |
| **7** | Telephone, Clockwork Gunner, flak, tank, Conscript, Cinder, Limber, events | Balance by script and playtest |
| **8** | Mission 1, then 2 and 3 | |

Step 1 is small on purpose: it answers fun and server time together.

**Decided on 2026-12-27**

1. The night is won at dawn after wave 10; staying on is an offer. *Changed on 2026-12-28: dawn comes after wave 100, and a night can begin with any of its ten hours.*
2. Everyone starts with the full kit of a class. *Changed on 2026-12-29: with a pistol, a combat knife and grenades.*
3. Ammunition is limited in this mode only. *Changed on 2026-12-29: everywhere.*
4. Four players at most.
5. Blood is on by default; a setting replaces it with turnips.
6. The dead wear rags of all nations. No gas.
7. Zombies come before the missions.
8. The tank stays in the night: short, expensive, glorious.

## Sources

1. TV Tropes, on burning as nearly the only ordinary way to kill in high rounds (read as a search extract): https://tvtropes.org/pmwiki/pmwiki.php/GameBreaker/CallOfDutyZombies
2. Booth, *The AI Systems of Left 4 Dead*: https://cdn.fastly.steamstatic.com/apps/valve/2009/ai_systems_of_l4d_mike_booth.pdf
3. Booth, *Replayable Cooperative Game Design: Left 4 Dead*, GDC 2009: https://cdn.fastly.steamstatic.com/apps/valve/2009/GDC2009_ReplayableCooperativeGameDesign_Left4Dead.pdf
4. Survival preview: https://www.gameinformer.com/games/call_of_duty_modern_warfare_3/b/pc/archive/2011/06/07/modern-warfare-3-spec-ops-survival.aspx
5. Survival strategy, with players' comments: https://flesheatingzipper.com/gaming/2011/11/modern-warfare-3-survival-mode-strategy/
5b. Levels in Survival (search extract): https://www.supercheats.com/guides/call-of-duty-modern-warfare-3/spec-ops-survival-mode
6. Killing Floor specimens (first game), and wave lengths of 4, 7 or 10 in the second (search extract): https://www.toptiertactics.com/2012/02/meet-the-specimens-killing-floor-beginners-guide-part-2/ and https://zap-hosting.com/en/help/articles/killing-floor-2-server-configuration
7. Players on thinned hordes: https://dexerto.com/call-of-duty/mw3-players-slam-boring-zombies-update-that-drastically-nerfs-hordes-2390402
8. Treyarch on speed and specials: https://www.notebookcheck.net/Call-of-Duty-Black-Ops-7-Beta-shakes-up-Zombies-in-higher-rounds-ahead-of-Battlefield-6-launch.1130762.0.html
9. Black Ops health and living zombies: http://www.gamingreality.com/2011/02/call-of-duty-black-ops-zombie-mode.html
10. Zombies per round: https://jackhanke.github.io/posts/zombies
11. `z_common_limit`: https://tweak.gg/l4d2/z-common-limit
12. Script values quoted by a modder: https://www.ugx-mods.com/forum/scripting/87/how-to-change-the-max-amount-of-zombies-that-spawn-per-round/13967/ ; perk, box and upgrade prices for comparison: https://segmentnext.com/call-of-duty-black-ops-3/mechanics
13. Self-revive in a hands-on preview (search extract): https://godisageek.com/2011/06/mw3-spec-ops-survival-mode-hands-on/ ; its importance: https://mp1st.com/2011/09/17/mw3-spec-ops-survival-and-the-importance-of-self-revive/
14. Emerson, *Crowd Pathfinding and Steering Using Flow Field Tiles*, Game AI Pro: https://www.gameaipro.com/GameAIPro/GameAIPro_Chapter23_Crowd_Pathfinding_and_Steering_Using_Flow_Field_Tiles.pdf
15. Players on digging (search extract): https://steamcommunity.com/app/251570/discussions/0/2969519680678228876
16. Fiedler, *Snapshot Compression*: https://gafferongames.com/post/snapshot_compression/
17. Ravenfield's Spec Ops (search extract): https://ravenfield.fandom.com/wiki/Spec_Ops
18. Durable Objects limits: https://developers.cloudflare.com/durable-objects/platform/limits/
