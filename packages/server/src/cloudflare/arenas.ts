import { gunzipSync } from "node:zlib";

import type { GameMap, MapId } from "@rookmarch/shared/maps/game-map";
import { MAP_IDS, mapOf } from "@rookmarch/shared/maps/maps";

import { Arena } from "../match/arena.ts";
import { savedArena } from "./saved-arenas.ts";

const arenas = new Map<MapId, WeakRef<Arena>>();
/** Every map as a release has saved it, compressed. Together they take less memory than one that is open. */
const saved = new Map<MapId, Uint8Array>();
let loading: Promise<void> | null = null;

/** Fetches what a release has saved of the maps, once for all rooms on this machine. Without it they are built here. */
export async function loadArenas(assets: Fetcher): Promise<void> {
  if (typeof ARENAS_VERSION === "undefined") {
    return;
  }
  const version = ARENAS_VERSION;
  loading ??= Promise.all(MAP_IDS.map((id) => loadArena(assets, version, id))).then(() => undefined);
  await loading;
}

async function loadArena(assets: Fetcher, version: string, id: MapId): Promise<void> {
  try {
    const answer = await assets.fetch(new Request(new URL(savedArena(version, id), "https://assets.local")));
    // A path without a file is answered with a page.
    const isPage = answer.headers.get("Content-Type")?.startsWith("text/html") ?? false;
    if (answer.ok && !isPage) {
      saved.set(id, new Uint8Array(await answer.arrayBuffer()));
      return;
    }
    console.error(`The saved arena ${id} is missing: ${answer.status}.`);
  } catch (error) {
    console.error(`The saved arena ${id} could not be fetched.`, error);
  }
}

/** The arena in a file of a release. */
export function openArena(map: GameMap, zipped: Uint8Array): Arena {
  const { buffer, byteOffset, length } = gunzipSync(zipped);
  // What comes from Node is a `Buffer`, whose `slice` copies nothing, so rooms would write into each other's grids.
  return Arena.load(map, new Uint8Array(buffer, byteOffset, length));
}

/**
 * Opening a map holds up every other room on this machine, so it is done once for all of them. It takes
 * up too much memory to keep maps on which nobody plays.
 */
export function arenaOf(id: MapId): Arena {
  const known = arenas.get(id)?.deref();
  if (known !== undefined) {
    return known;
  }
  const map = mapOf(id);
  const bytes = saved.get(id);
  const arena = bytes === undefined ? Arena.of(map) : openArena(map, bytes);
  arenas.set(id, new WeakRef(arena));
  return arena;
}
