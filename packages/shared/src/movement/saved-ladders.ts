import { z } from "zod";

import type { Ladder } from "./ladders.ts";

const towards = z.union([z.literal(-1), z.literal(0), z.literal(1)]);
const savedLadders = z.array(
  z.object({ x: z.number(), z: z.number(), wall: z.tuple([towards, towards]), bottom: z.number(), top: z.number() }),
);

/** Ladders for a file, as JSON, which is a byte per letter here. */
export function saveLadders(ladders: readonly Ladder[]): Uint8Array {
  return Uint8Array.from(JSON.stringify(ladders), (letter) => letter.charCodeAt(0));
}

/** The ladders that `saveLadders` has written down. */
export function loadLadders(bytes: Uint8Array): Ladder[] {
  return savedLadders.parse(JSON.parse(Array.from(bytes, (code) => String.fromCharCode(code)).join("")));
}
