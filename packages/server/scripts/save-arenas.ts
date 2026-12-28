import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";

import { Arena } from "@rookmarch/server/match/arena";
import { MAP_IDS, mapOf } from "@rookmarch/shared/maps/maps";

import { SAVED_ARENAS, savedArena } from "../src/cloudflare/saved-arenas.ts";

/**
 * Works all maps out beforehand and puts them next to the built client. A server takes up to ten times as long for a
 * map as this computer, and everybody in its rooms waits for it.
 */
const DIST = join(import.meta.dirname, "../../client/dist");

mkdirSync(join(DIST, SAVED_ARENAS), { recursive: true });
for (const id of MAP_IDS) {
  writeFileSync(join(DIST, savedArena(id)), gzipSync(Arena.of(mapOf(id)).save(), { level: 9 }));
}
