import type { Team } from "@rookmarch/shared/team";

/** Whose a zone or a flag is, as somebody of a team sees it. */
export const Holder = { nobody: 0, friends: 1, enemies: 2 } as const;
export type Holder = (typeof Holder)[keyof typeof Holder];

/** Blue for friends and red for enemies, as on the map, whatever side the player is on. */
export const HOLDER_COLORS: Readonly<Record<Holder, string>> = {
  [Holder.nobody]: "#e8dcb5",
  [Holder.friends]: "#86cdf5",
  [Holder.enemies]: "#ff4b2e",
};

export function holderFor(own: Team, team: Team | null): Holder {
  if (team === null) {
    return Holder.nobody;
  }
  return team === own ? Holder.friends : Holder.enemies;
}
