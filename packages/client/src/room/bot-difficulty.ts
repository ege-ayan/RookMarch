import { Difficulty } from "@rookmarch/shared/room-plan";

type Bot = { id: number; difficulty: Difficulty };

/** What the host last asked of all bots, and which ones there were then. */
export type Request = { difficulty: Difficulty; ids: readonly number[] };

export const NO_REQUEST: Request = { difficulty: Difficulty.regular, ids: [] };

/** How good all bots are, or will be once the server has done as it was asked. Null when they differ. */
export function commonDifficulty(bots: readonly Bot[], { difficulty: wanted, ids }: Request): Difficulty | null {
  const isPending = bots.some(({ id, difficulty }) => ids.includes(id) && difficulty !== wanted);
  return bots.length === 0 || isPending ? wanted : sharedDifficulty(bots);
}

/** Null when they differ, and for none at all. */
export function sharedDifficulty(bots: readonly Pick<Bot, "difficulty">[]): Difficulty | null {
  const [first, ...others] = bots;
  return first !== undefined && others.every(({ difficulty }) => difficulty === first.difficulty)
    ? first.difficulty
    : null;
}
