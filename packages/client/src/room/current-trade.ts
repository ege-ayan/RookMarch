import type { Trade } from "@rookmarch/shared/combat/loadouts";
import type { RosterEntry } from "@rookmarch/shared/protocol/server-message";

/** What somebody in the room fights as in the match that runs, or else what the plan says. */
export function currentTrade(
  { name, trade }: { name: string; trade: Trade },
  players: readonly RosterEntry[] | null,
): Trade {
  // A match has numbers of its own for people, so only a name that nobody shares tells who is who.
  const [player, namesake] = players?.filter((one) => !one.isBot && one.name === name) ?? [];
  return player !== undefined && namesake === undefined ? player.trade : trade;
}
