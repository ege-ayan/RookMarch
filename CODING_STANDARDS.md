# Coding standards

## Fixes

A fix removes the cause, so that the defect cannot be written again. A check, retry, delay or special case that guards the symptom is not a fix. If no redesign replaces the guard, propose it to the owner instead of shipping it quietly.

## Comments

A comment says why, never what: a reason, a constraint, a contract callers rely on, or a trap such as units or ordering. If the names already say it, delete the comment.

- One or two lines. When the why needs more, the code usually needs a better name or a split.
- No history ("used to be", "now we"). That goes in the commit message.
- A doc comment on a public member states what callers can rely on, not how it is built.

## Checks are met, not silenced

Nothing in the code switches a check off, and `lint/no-suppressions.sh` refuses attempts. A finding is removed by removing its cause. A rule that cannot fit the code is settled once, in the linter's configuration, with the owner. Nothing marked `@deprecated` is used.

## Types come from one definition

- **A fixed set of values** is one `as const` object with a type of the same name. Code compares with `RoomVisibility.private`, never with `"private"`.
- **A switch over a set** names every member and has no `default`, so a new member fails to compile where it is not handled.
- **What comes from outside** is parsed where it enters and typed from there on, never cast with `as`. Lobby requests, storage and map files use Zod. Game packets use `ByteReader`, which checks bounds without allocating schemas 60 times a second.

## Failures are seen

A caught error is handled, reported or thrown again. A `catch` names the failure it expects and lets the others out. A test waits for the thing it is about, never for a number of milliseconds, and is never skipped.

## Shared code is deterministic

Client and server must reach the same result from the same input.

- `packages/shared` uses no DOM, Node or three.js, and nothing outside itself but Zod.
- Randomness and time are arguments: a seeded generator and the tick count, not `Math.random` or `Date.now`.
- Any change to what a packet contains raises `PROTOCOL_VERSION`.
