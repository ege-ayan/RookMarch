/** Defined where the saved arenas lie next to the game: in a release, and where a browser tests it. */
declare const HAS_SAVED_ARENAS: true | undefined;

/** The one thing that is used of it. The types of Node would clash with those of Workers. */
declare module "node:zlib" {
  export function gunzipSync(bytes: Uint8Array): Uint8Array;
}
