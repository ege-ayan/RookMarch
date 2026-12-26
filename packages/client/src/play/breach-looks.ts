import type { Breach } from "@rookmarch/shared/destruction/shatter";
import type { Position } from "@rookmarch/shared/movement/collision";
import { BLOCK_METRES } from "@rookmarch/shared/world/dimensions";
import type { Block } from "@rookmarch/shared/world/voxel-world";

import type { Burst } from "../scene/effects/effects-view.ts";
import { DUST } from "./burst-looks.ts";

/** At most this many blocks are seen to fly, to fall, and to raise dust. */
const MOST = { flung: 40, falling: 240, dusty: 22 } as const;

/** So many fallen blocks are heard to come down. */
export const COLLAPSE_BLOCKS = 40;

/** What is seen of the blocks that a blast at a place has broken, and of those that fall then. */
export function breachBursts({ broken, fallen }: Breach, from: Position): Burst[] {
  const flung = some(broken, MOST.flung).map((block): Burst => {
    const place = middleOf(block);
    return { place, towards: awayFrom(from, place), ...pieceOf(block), size: 0.32, speed: 6, seconds: 1.3 };
  });
  const falling = some(fallen, MOST.falling).map((block): Burst => {
    return { place: middleOf(block), towards: [0, 0, 0], ...pieceOf(block), size: 0.55, speed: 1.6, seconds: 1.7 };
  });
  const dust = some(fallen, MOST.dusty).map((block): Burst => {
    const cloud = { color: "#857c69", count: 2, size: 0.7, speed: 1.4, seconds: 2.2, gravity: 0.6 };
    return { place: middleOf(block), towards: [0, 0, 0], ...cloud };
  });
  return [...flung, ...falling, ...dust];
}

/** Evenly from all of them. */
function some(blocks: readonly Block[], most: number): Block[] {
  const step = Math.max(1, blocks.length / most);
  return Array.from({ length: Math.min(most, blocks.length) }, (_, index) => blocks[Math.floor(index * step)]).filter(
    (block) => block !== undefined,
  );
}

function pieceOf({ material }: Block): Pick<Burst, "color" | "count"> {
  return { color: DUST[material], count: 1 };
}

export function middleOf({ place: [x, y, z] }: Block): Position {
  return [(x + 0.5) * BLOCK_METRES, (y + 0.5) * BLOCK_METRES, (z + 0.5) * BLOCK_METRES];
}

/** Rather up than down. */
function awayFrom(from: Position, place: Position): Position {
  const [x, y, z] = [place[0] - from[0], place[1] - from[1], place[2] - from[2]];
  const metres = Math.max(BLOCK_METRES, Math.hypot(x, y, z));
  return [x / metres, Math.abs(y / metres) + 0.3, z / metres];
}
