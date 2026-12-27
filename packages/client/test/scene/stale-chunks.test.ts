import { chunkNumber } from "@rookmarch/shared/world/dimensions";
import { Material } from "@rookmarch/shared/world/material";
import { describe, expect, it } from "vitest";

import { chunksAround, chunksShowing } from "#/scene/chunks/stale-chunks.ts";

function showing(x: number, y: number, z: number): number {
  return chunksShowing([{ place: [x, y, z], material: Material.brick }]).size;
}

describe("the chunks to build anew", () => {
  it("are the one of a block and those that it touches", () => {
    expect(showing(40, 40, 40)).toBe(1);
    expect(showing(63, 40, 40)).toBe(2);
    expect(showing(64, 64, 64)).toBe(8);
    expect(showing(0, 0, 0)).toBe(1);
  });

  it("are all around one that was replaced, but none outside of the world", () => {
    expect(chunksAround([0]).size).toBe(8);
    expect(chunksAround([chunkNumber([1, 1, 1])]).size).toBe(27);
  });
});
