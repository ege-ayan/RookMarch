# Rookmarch

A WW2 team shooter made of voxels that runs in the browser, on [play.rookmarch.party](https://play.rookmarch.party). No accounts: type a name and play. The design and roadmap are in [docs/PLAN.md](docs/PLAN.md), the maps in [docs/MAPS.md](docs/MAPS.md) and the zombies in [docs/ZOMBIES.md](docs/ZOMBIES.md).

## Development

Needs Node 24 and pnpm.

```sh
pnpm install
pnpm dev          # game on http://localhost:5173, server on port 8787
```

To play with yourself, open an invite link in a second browser window.

| Command | What it does |
|---|---|
| `pnpm check` | Everything CI runs |
| `pnpm lint:fix` | Formats and applies safe fixes |
| `pnpm --filter @rookmarch/tools load-test` | Fills a room with 24 fake players and measures the server. Takes an address, by default the server of `pnpm dev` |
| `pnpm --filter @rookmarch/tools music` | Plays the music anew into `packages/client/src/audio/music`, for example after a change to the score. Takes the names of pieces, by default all of them. Needs `ffmpeg` |
| `pnpm --filter @rookmarch/site pictures` | Takes the website's pictures of all models and map plans again. For after a change to any of them. `pictures tanks/` takes only those |
| `pnpm --filter @rookmarch/site cards` | Makes the pictures that appear beside a shared link again. For after a new page, a new name or new pictures. `cards /weapons/` makes only those |
| `pnpm --filter @rookmarch/site icons` | Draws all sizes of the icon from `packages/site/public/icon.svg`, for the website and the game |
| `pnpm test` | Unit and server tests |
| `pnpm test:e2e` | Browser tests against the production build. Needs `pnpm --filter @rookmarch/client exec playwright install --no-shell chromium` once |

## Packages

- `packages/shared`: game rules and protocol, run by both sides. No DOM, Node or three.js.
- `packages/server`: the lobby API (Hono) and one Durable Object per room.
- `packages/client`: the page, rendering and input.
- `packages/site`: the website on rookmarch.party, with a page for every weapon, vehicle, loadout, map and kind of dead. Static, written from the game's own tables, and deployed apart from the game.

## Releasing

A tag on `main` whose name is `v` and three numbers puts the game and the website online, once CI has passed, and makes a release on GitHub with the source code:

```sh
git tag v1.0.7
git push origin v1.0.7
```

It disconnects running matches. The repository needs a secret named `CLOUDFLARE_API_TOKEN`: a token of the Cloudflare account that holds rookmarch.party, made from the template "Edit Cloudflare Workers".

## Deploying by hand

Everything runs in one Cloudflare account, the one that holds rookmarch.party. Sign in once, with a profile that only this folder uses:

```sh
pnpm --filter @rookmarch/server exec wrangler auth create rookmarch
pnpm --filter @rookmarch/server exec wrangler auth activate rookmarch "$PWD"
```

| Command | What it does |
|---|---|
| `pnpm --filter @rookmarch/server run deploy` | Puts the game on play.rookmarch.party. Disconnects running matches |
| `pnpm --filter @rookmarch/site run deploy` | Puts the website on rookmarch.party and www.rookmarch.party, and tells search engines which pages have changed |

## Controls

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

After changing `packages/server/wrangler.jsonc`, run `pnpm --filter @rookmarch/server generate`.

A quick match has bots to shoot at, and in a room of your own you add them yourself. For the load of real connections, send fake players into your room: `pnpm --filter @rookmarch/tools crowd CODE 6`. They run about, fire and now and then drive a tank or fly a plane until you stop the command.

To feel the game on a bad network, open it with `?lag=150&loss=2`: 150 ms more to the server and back, and 2% of packets lost.

## Licence

[MIT](LICENSE).
