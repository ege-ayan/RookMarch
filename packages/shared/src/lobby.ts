import { z } from "zod";

import { parseRoomCode } from "./room-code.ts";
import { Mode } from "./rules.ts";

export const RoomAvailability = {
  open: "open",
  full: "full",
  missing: "missing",
} as const;
export type RoomAvailability = (typeof RoomAvailability)[keyof typeof RoomAvailability];

/** For a room of their own. */
export const roomRequest = z.object({ mode: z.enum(Mode) });

/** Football is only for rooms with a host. */
export const quickPlayRequest = z.object({ mode: z.enum(Mode).exclude(["football"]) });

export const roomTicket = z.object({
  code: z.string().refine((code) => parseRoomCode(code) === code, "Not a room code."),
});
export type RoomTicket = z.infer<typeof roomTicket>;

export const roomAvailabilityAnswer = z.object({ availability: z.enum(RoomAvailability) });

/** How many people are in the game now, in all rooms together. */
export const playersAnswer = z.object({ players: z.number().int().nonnegative() });
export type PlayersAnswer = z.infer<typeof playersAnswer>;

/** How well a room keeps time, over up to its last ten seconds. Times are in milliseconds. */
export const roomStatistics = z.object({
  players: z.number().int(),
  ticks: z.number().int(),
  /** How long after its scheduled time a tick ran. */
  lateness: z.object({ median: z.number(), p99: z.number(), worst: z.number() }),
});
export type RoomStatistics = z.infer<typeof roomStatistics>;
