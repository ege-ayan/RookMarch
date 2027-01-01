# Security policy

## Supported versions

Only the version that is online at [play.rookmarch.party](https://play.rookmarch.party), which is the [latest release](https://github.com/ege-ayan/RookMarch/releases/latest), receives fixes. They go online with the next release.

## Reporting a vulnerability

Please report it in private: [**report a vulnerability**](https://github.com/ege-ayan/RookMarch/security/advisories/new). Do not open a public issue for it.

Helpful in a report:

- what somebody could do with it,
- the steps to see it happen, or a small program that shows it,
- the version or commit you tried.

You will get an answer in the same place. Once a fix is online the report is published, with your name if you like.

## What counts

- Running code in another player's browser, or on the server
- Reaching data or a room that you should not reach
- Taking down a room or the lobby with few requests
- Beating what the server decides, such as damage, ammunition or speed

Aimbots and other programs that only play well are not a weakness of the server. Please report them as an [issue](https://github.com/ege-ayan/RookMarch/issues).

## Trying things out

Test on your own computer: `pnpm install` and `pnpm dev` give you the whole game with its server. Please do not flood play.rookmarch.party, run load tests against it or disturb the matches of others.

## What there is to protect

Rookmarch has no accounts, no passwords and no database of players. A name is remembered only by the browser it was typed into. The server counts visits to rooms and how long they last, without names, addresses or anything that tells one visitor from another.
