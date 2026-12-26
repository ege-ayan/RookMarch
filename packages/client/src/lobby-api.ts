import {
  type OpenRoomRequest,
  type RoomAvailability,
  type RoomVisibility,
  roomAvailabilityAnswer,
  roomTicket,
} from "@rookmarch/shared/lobby";

/** The code of a public room with a free slot. */
export async function quickPlay(): Promise<string> {
  return roomTicket.parse(await answer("/api/quick-play", { method: "POST" })).code;
}

export async function openRoom(visibility: RoomVisibility): Promise<string> {
  const request: OpenRoomRequest = { visibility };
  const ticket = await answer("/api/rooms", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(request),
  });
  return roomTicket.parse(ticket).code;
}

export async function roomAvailability(code: string): Promise<RoomAvailability> {
  return roomAvailabilityAnswer.parse(await answer(`/api/rooms/${code}`)).availability;
}

async function answer(path: string, request?: RequestInit): Promise<unknown> {
  const response = await fetch(path, request);
  if (!response.ok) {
    throw new Error(`${path} answered ${response.status}.`);
  }
  return response.json();
}
