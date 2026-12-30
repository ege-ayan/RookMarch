<div align="center">

<a href="https://rookmarch.party">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/brand/logo-dark.svg">
    <img src="docs/brand/logo-light.svg" alt="Rookmarch" width="440">
  </picture>
</a>

**A free WW2 shooter made of blocks, in your browser.**<br>
Twelve against twelve with tanks, planes and walls that break. No download, no account.

[![CI](https://github.com/ege-ayan/RookMarch/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/ege-ayan/RookMarch/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/ege-ayan/RookMarch?color=595f3c&label=release)](https://github.com/ege-ayan/RookMarch/releases/latest)
[![Licence](https://img.shields.io/github/license/ege-ayan/RookMarch?color=595f3c&label=licence)](LICENSE)

[**Play now**](https://play.rookmarch.party) · [Website](https://rookmarch.party) · [Field manual](https://rookmarch.party/manual/) · [Contribute](CONTRIBUTING.md)

<a href="https://play.rookmarch.party"><img src="packages/site/src/pictures/scenes/hero.webp" alt="Allied soldiers and a Sherman cross a town square under fire, with two aircraft above them." width="100%"></a>

</div>

## The game

Open the page, type a name, and you are in a battle. Everybody has everything from the first minute: there are no levels, no unlocks and nothing to buy.

- **Fight your own way.** Go in on foot, in a tank or in an aircraft, and choose again before every life. There are 65 weapons, 12 tanks and cars and 9 aircraft, and each handles like itself.
- **Take the walls down.** Shells open houses, bombs flatten them and tanks drive right through. Every player sees the same hole.
- **Play for ground or for kills.** Zone capture and team deathmatch, on six battle maps a kilometre long, by day and by night.
- **Survive the Night Shift.** New Year's Eve 1944, a snowed-in hotel, and a wake-up call for everybody, the dead included. One to four players try to see the morning.
- **Bring friends, or nobody.** A link takes them straight into your room. Bots fill the empty places, from recruits to aces.

<table>
  <tr>
    <td width="50%"><img src="packages/site/src/pictures/scenes/dogfight.webp" alt="A Lightning chases a Messerschmitt over a desert town."></td>
    <td width="50%"><img src="packages/site/src/pictures/scenes/column.webp" alt="A Soviet tank rolls towards a collective farm while an aircraft crosses above it."></td>
  </tr>
  <tr>
    <td><img src="packages/site/src/pictures/scenes/choice.webp" alt="The choice before a battle: the map, five loadouts, and cards of tanks and aircraft."></td>
    <td><img src="packages/site/src/pictures/scenes/night-bosses.webp" alt="Four giants among the dead in the dark ballroom of a hotel."></td>
  </tr>
</table>

It runs in Chrome, Edge, Firefox and Safari on a desktop with a keyboard and a mouse.

<details>
<summary><strong>Controls</strong></summary>
<br>

| Key | On foot | In a tank | In a plane |
|---|---|---|---|
| W A S D | Walk, climb a ladder | Drive and turn | Faster, slower, turn the view |
| Mouse, left button | Aim, fire | Aim, fire | Fly there, fire |
| Right button | Look along the sights | Gun sight | Look closer |
| 1, 2, 3 | Primary, secondary, blade; what to buy at an open store | Driver's seat, machine gun | |
| F | Get into a vehicle, or man a gun; take the weapon of somebody who has fallen; open a store or hold to help someone up at night | Get out; hold to blow it up | Bail out |
| R | Reload | Reload | Reload |
| V | Strike with the blade | | |
| G | Whatever utility is in the loadout: hold to ready a grenade and let go to throw, set down a box, put up sandbags, hold to repair | | |
| Q, E | Lean left and right | | |
| Shift, C | Sprint, crouch | | |
| Space | Jump, vault what is chest-high, let go of a ladder, open a parachute | | Drop a bomb |
| Shift and Space | Climb onto or over what is up to 2.6 m high | | |
| Mouse, or 1 to 7 | Before a life, and on the map at the base: what to go into battle in | | |
| M | The whole map; at the base also another choice | The whole map | The whole map |
| Tab | Scoreboard | Scoreboard | Scoreboard |
| Esc | Free the mouse and see the room; again to go on | The same | The same |
| F3 | Statistics | Statistics | Statistics |

</details>

## How it works

```mermaid
flowchart LR
  subgraph Browser
    client["<b>client</b><br>three.js, Preact"]
  end
  subgraph Cloudflare
    lobby["<b>lobby</b><br>Worker, Hono"]
    room["<b>room</b><br>one Durable Object each"]
  end
  client -- "opens or finds a room" --> lobby
  lobby --> room
  client -- "input, 60 a second" --> room
  room -- "snapshots, 30 a second" --> client
```

- **The server decides.** It simulates every match at 60 Hz, and clients send nothing but their input. They predict their own movement with the same code and correct it when the server disagrees.
- **One set of rules.** `packages/shared` holds the whole simulation and runs on both sides. It is deterministic, so an explosion travels as 13 bytes and breaks the same blocks everywhere.
- **Everything is code.** Maps, models, sounds and music are written in TypeScript. No map is ever downloaded: the browser builds it in a worker.
- **No engine.** Physics, meshing, netcode and bots are our own, on a voxel world of 2048 × 128 × 1280 blocks.

The reasons behind all of this are in the [game and technical plan](docs/PLAN.md).

## Getting started

You need [Node.js](https://nodejs.org) 24 and [pnpm](https://pnpm.io).

```sh
git clone https://github.com/ege-ayan/RookMarch.git
cd RookMarch
pnpm install
pnpm dev
```

The game is then on <http://localhost:5173>, and its server on port 8787. To play with yourself, open an invite link in a second browser window.

| Package | What it is |
|---|---|
| [`shared`](packages/shared) | Game rules, voxel world and protocol, run by both sides |
| [`client`](packages/client) | The page: rendering, input, sound and menus |
| [`server`](packages/server) | The lobby, the matches and the bots |
| [`site`](packages/site) | The website, written from the game's own tables |
| [`tools`](packages/tools) | Load test, fake players and the music |

## Documentation

| Document | What is in it |
|---|---|
| [Plan](docs/PLAN.md) | What the game is, how it is built, and why |
| [Maps](docs/MAPS.md) | Research, measurements and layouts of the maps |
| [Night Shift](docs/ZOMBIES.md) | The waves, the dead and their weapons |
| [Coding standards](CODING_STANDARDS.md) | The rules that all code here follows |
| [Contributing](CONTRIBUTING.md) | How to set up, test and send a change |
| [Releasing](docs/RELEASING.md) | How a version goes online |
| [Security](SECURITY.md) | How to report a weakness |

## Licence

Rookmarch is released under the [MIT licence](LICENSE). Its letters are set in [Jersey 10](https://github.com/scfried/soft-type-jersey), under the SIL Open Font License.
