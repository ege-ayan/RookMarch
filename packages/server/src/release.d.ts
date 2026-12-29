/** A mark of what is in the saved arenas. Defined where they lie next to the game: in a release and its rehearsal. */
declare const ARENAS_VERSION: string | undefined;

/** What is used of it. The types of Node would clash with those of Workers. */
declare module "node:zlib" {
  export function gunzipSync(bytes: Uint8Array): Uint8Array;
  export function gzipSync(bytes: Uint8Array, options: { level: number }): Uint8Array;
}
