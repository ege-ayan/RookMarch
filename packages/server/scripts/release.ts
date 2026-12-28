import { spawnSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { setDefaultAutoSelectFamilyAttemptTimeout } from "node:net";
import { join } from "node:path";
import { gzipSync } from "node:zlib";

import { Arena } from "@rookmarch/server/match/arena";
import { MAP_IDS, mapOf } from "@rookmarch/shared/maps/maps";
import { keepFormerFiles } from "@rookmarch/tools/hosting/former-files";

import { SAVED_ARENAS, savedArena } from "../src/cloudflare/saved-arenas.ts";

/**
 * Builds the game and puts it online, together with the files that pages of the last releases still ask for, and with
 * all maps worked out beforehand. With `--dry-run` nothing goes online.
 */
const SERVER = join(import.meta.dirname, "..");
const DIST = join(SERVER, "../client/dist");
const ORIGIN = "https://play.rookmarch.party";
const DEFINED = ["--define", "HAS_SAVED_ARENAS:true"];

// A slow connection takes longer than the quarter of a second that Node waits for each address.
setDefaultAutoSelectFamilyAttemptTimeout(5000);

run("pnpm", ["--filter", "@rookmarch/client", "build"]);
await keepFormerFiles(ORIGIN, DIST);
saveArenas();
run("wrangler", ["deploy", ...DEFINED, ...process.argv.slice(2)]);

/** A server takes up to ten times as long for a map as this computer, and everybody in the room waits for it. */
function saveArenas(): void {
  mkdirSync(join(DIST, SAVED_ARENAS), { recursive: true });
  for (const id of MAP_IDS) {
    writeFileSync(join(DIST, savedArena(id)), gzipSync(Arena.of(mapOf(id)).save(), { level: 9 }));
  }
}

function run(command: string, words: readonly string[]): void {
  const { status } = spawnSync(command, words, { cwd: SERVER, stdio: "inherit" });
  if (status !== 0) {
    throw new Error(`${command} ${words.join(" ")} has failed.`);
  }
}
