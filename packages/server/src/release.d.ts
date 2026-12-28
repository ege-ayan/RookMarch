/** Only the release script defines this, as it puts the saved arenas next to the game. */
declare const HAS_SAVED_ARENAS: true | undefined;

/** The one thing that is used of it. The types of Node would clash with those of Workers. */
declare module "node:zlib" {
  export function gunzipSync(bytes: Uint8Array): Uint8Array;
}
