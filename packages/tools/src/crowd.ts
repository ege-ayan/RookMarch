import { parseRoomCode } from "@rookmarch/shared/room-code";

import { FakePlayer } from "./fake-player.ts";

/** Sends fake players into an open room, where they run and fire about until this is stopped. */
const [typedCode = "", count = "6", origin = "http://localhost:8787"] = process.argv.slice(2);
const code = parseRoomCode(typedCode);
if (code === null) {
  throw new Error("Give the code of an open room, and how many players to send there.");
}
await Promise.all(Array.from({ length: Number(count) }, (_, seed) => FakePlayer.join(origin, code, seed)));
console.info(`${count} fake players are in room ${code}. Press Ctrl+C to take them out.`);
