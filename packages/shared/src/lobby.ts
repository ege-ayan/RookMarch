import { z } from "zod";

import { MapId } from "./maps/game-map.ts";
import { parseRoomCode } from "./room-code.ts";
import { Mode } from "./rules.ts";

export const RoomVisibility = {
  /** Quick play may send anyone here. */
  public: "public",
  /** Only the code or the link leads here. */
  private: "private",
} as const;
export type RoomVisibility = (typeof RoomVisibility)[keyof typeof RoomVisibility];

export const RoomAvailability = {
  open: "open",
  full: "full",
  missing: "missing",
} as const;
export type RoomAvailability = (typeof RoomAvailability)[keyof typeof RoomAvailability];

export const openRoomRequest = z.object({
  mode: z.enum(Mode).default(Mode.battle),
  visibility: z.enum(RoomVisibility),
  /** Whether bots fill the teams until people come. */
  hasBots: z.boolean(),
  /** Whether weapons and tanks hurt friends too. */
  hasFriendlyFire: z.boolean(),
  /** Null for the large maps in turns. */
  map: z.enum(MapId).nullable().default(null),
});
export type OpenRoomRequest = z.infer<typeof openRoomRequest>;

export const quickPlayRequest = z.object({ mode: z.enum(Mode) });

export const roomTicket = z.object({
  code: z.string().refine((code) => parseRoomCode(code) === code, "Not a room code."),
});
export type RoomTicket = z.infer<typeof roomTicket>;

export const roomAvailabilityAnswer = z.object({ availability: z.enum(RoomAvailability) });

/** How well a room keeps time, over up to its last ten seconds. Times are in milliseconds. */
export const roomStatistics = z.object({
  players: z.number().int(),
  ticks: z.number().int(),
  /** How long after its scheduled time a tick ran. */
  lateness: z.object({ median: z.number(), p99: z.number(), worst: z.number() }),
});
export type RoomStatistics = z.infer<typeof roomStatistics>;
