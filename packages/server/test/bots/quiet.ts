import type { BattleEvents } from "#/match/battle.ts";

const nothing = (): void => undefined;
/** For battles that nobody is told of. */
export const DEAF: BattleEvents = {
  ...{ fired: nothing, hit: nothing, hurt: nothing, killed: nothing, wrecked: nothing, burst: nothing },
  ...{ built: nothing, crushed: nothing, struck: nothing, honoured: nothing, scored: nothing },
  ...{ respawned: nothing, restarted: nothing },
};

/** The same numbers in every run. */
export function seeded(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 48_271) % 2_147_483_647;
    return state / 2_147_483_647;
  };
}
