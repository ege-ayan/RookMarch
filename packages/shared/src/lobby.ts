import { z } from "zod";

import { parseRoomCode } from "./room-code.ts";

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

export const openRoomRequest = z.object({ visibility: z.enum(RoomVisibility) });
export type OpenRoomRequest = z.infer<typeof openRoomRequest>;

export const roomTicket = z.object({
  code: z.string().refine((code) => parseRoomCode(code) === code, "Not a room code."),
});
export type RoomTicket = z.infer<typeof roomTicket>;

export const roomAvailabilityAnswer = z.object({ availability: z.enum(RoomAvailability) });
