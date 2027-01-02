# Contributing to Rookmarch

Thank you for helping. Bug reports, fixes and ideas are all welcome.

## Before you start

- **Something is broken:** [open an issue](https://github.com/ege-ayan/RookMarch/issues/new) with what you did, what happened and what you expected. Add your browser, and the room code if it was in a match.
- **A small fix:** send a pull request right away.
- **A new weapon, map, mode or rule:** open an issue first. The [plan](docs/PLAN.md) says what the game wants to be and what it leaves out on purpose, such as accounts and levels.
- **A weakness in security:** do not open an issue. See [SECURITY.md](SECURITY.md).

## Setting up

You need Node.js 24 and pnpm.

```sh
pnpm install
pnpm --filter @rookmarch/client exec playwright install --no-shell chromium   # once, for the browser tests
pnpm dev
```

The game is on <http://localhost:5173>. Git hooks are installed along with the packages: they lint and check the types before each commit and push. They run no tests, which is up to you and CI.

VS Code offers the extensions that the project uses when you open the folder. With them it formats what you save and shows what Biome, Oxlint and TypeScript 7 would say. Say yes when it asks whether to use the TypeScript of the workspace, which is the version that CI checks with.

## Checking your work

| Command | What it does |
|---|---|
| `pnpm check` | Everything below, as CI does. It has to pass |
| `pnpm lint` | Biome and Oxlint. `pnpm lint:fix` formats and applies safe fixes |
| `pnpm typecheck` | TypeScript |
| `pnpm test` | Unit and server tests |
| `pnpm coverage` | The same tests, which fail when they reach less of the code than `vitest.config.ts` of each package asks for |
| `pnpm test:e2e` | Browser tests against the production build |

While you work, run only the tests of what you change.

**Bad network:** open the game with `?lag=150&loss=2` for 150 ms more to the server and back, and 2% of packets lost.

**Company:** `pnpm --filter @rookmarch/tools crowd CODE 6` sends six fake players into the room `CODE`. `pnpm --filter @rookmarch/tools load-test` fills a room with 24 and measures the server. Use both on your own computer only, never on play.rookmarch.party.

## Making a change

- Follow the [coding standards](CODING_STANDARDS.md). In short: fix causes and not symptoms, write comments that say why, and never switch a check off.
- Game rules belong in `packages/shared`, and must give the same result on both sides.
- Whoever changes what a packet contains raises `PROTOCOL_VERSION`.
- Change the [plan](docs/PLAN.md) along with any decision it describes.
- Everything is in English.

Some files are made by a command. Run it again after a change to what they come from:

| After a change to | Run |
|---|---|
| A model or a map | `pnpm --filter @rookmarch/site pictures`. `pictures tanks/` takes only those |
| A page, a name or a picture of the website | `pnpm --filter @rookmarch/site cards`. `cards /weapons/` makes only those |
| `packages/site/public/icon.svg` | `pnpm --filter @rookmarch/site icons` |
| Which recording makes which sound | `pnpm --filter @rookmarch/tools recordings <folder>`. Needs `ffmpeg` and both collections named in [SOURCES.md](packages/client/src/audio/recordings/SOURCES.md) |
| `packages/server/wrangler.jsonc` | `pnpm --filter @rookmarch/server generate` |

## Sending it

1. Keep a pull request to one subject.
2. Write commit messages as an instruction that says what changes for the reader: "Show who killed the player", not "fixes".
3. Say in the pull request why the change is needed and how you tried it. A picture helps when something looks different.
4. CI runs all checks. A red one is worth a look before anybody reviews.

Send only what you made yourself or may pass on. Pictures, sounds and models from other games cannot be taken in. Your contribution is published under the [MIT licence](LICENSE) of the project.
