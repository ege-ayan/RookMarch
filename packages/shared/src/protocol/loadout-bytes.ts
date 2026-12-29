import { HAND_WEAPONS, THROWN_WEAPONS } from "../combat/arsenal.ts";
import type { Loadout, LoadoutSet } from "../combat/loadouts.ts";
import { TEAMS, Team } from "../team.ts";
import type { ByteReader } from "./byte-reader.ts";
import type { ByteWriter } from "./byte-writer.ts";
import { readMember } from "./quantities.ts";

/** Three weapons and a utility for each country. */
export const LOADOUTS_BYTES = 4 * TEAMS.length;

export function writeLoadouts(writer: ByteWriter, loadouts: LoadoutSet): void {
  for (const team of TEAMS) {
    writeLoadout(writer, loadouts[team]);
  }
}

export function writeLoadout(writer: ByteWriter, { primary, secondary, blade, utility }: Loadout): void {
  for (const weapon of [primary, secondary, blade]) {
    writer.uint8(HAND_WEAPONS.indexOf(weapon));
  }
  writer.uint8(THROWN_WEAPONS.indexOf(utility));
}

/** Whether a country has all of it in its stores is up to whoever hands it out. */
export function readLoadouts(reader: ByteReader): LoadoutSet {
  return {
    [Team.allies]: readLoadout(reader),
    [Team.axis]: readLoadout(reader),
    [Team.comintern]: readLoadout(reader),
  };
}

export function readLoadout(reader: ByteReader): Loadout {
  return {
    primary: readMember(reader, HAND_WEAPONS),
    secondary: readMember(reader, HAND_WEAPONS),
    blade: readMember(reader, HAND_WEAPONS),
    utility: readMember(reader, THROWN_WEAPONS),
  };
}
