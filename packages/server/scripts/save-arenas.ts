import { createHash } from "node:crypto";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";

import { Arena } from "@rookmarch/server/match/arena";
import { MAP_IDS, mapOf } from "@rookmarch/shared/maps/maps";

import { SAVED_ARENAS, savedArena } from "../src/cloudflare/saved-arenas.ts";

const DIST = join(import.meta.dirname, "../../client/dist");

/**
 * Works all maps out beforehand and puts them next to the built client. A server takes up to ten times as long for a
 * map as this computer, and everybody in its rooms waits for it. Returns what the server has to be told to find them.
 */
export function saveArenas(): readonly string[] {
  const arenas = MAP_IDS.map((id) => ({ id, bytes: Arena.of(mapOf(id)).save() }));
  const mark = createHash("sha256");
  for (const { bytes } of arenas) {
    mark.update(bytes);
  }
  const version = mark.digest("hex").slice(0, 12);
  rmSync(join(DIST, SAVED_ARENAS), { recursive: true, force: true });
  mkdirSync(join(DIST, SAVED_ARENAS, version), { recursive: true });
  for (const { id, bytes } of arenas) {
    writeFileSync(join(DIST, savedArena(version, id)), gzipSync(bytes, { level: 9 }));
  }
  return ["--define", `ARENAS_VERSION:${JSON.stringify(version)}`];
}
