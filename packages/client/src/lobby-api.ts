import { type OpenRoomRequest, type RoomAvailability, roomAvailabilityAnswer, roomTicket } from "@rookmarch/shared/lobby";
import type { Mode } from "@rookmarch/shared/rules";

/** The code of a public room of a mode with a free slot. */
export async function quickPlay(mode: Mode): Promise<string> {
  return roomTicket.parse(await answer("/api/quick-play", posted({ mode }))).code;
}

export async function openRoom(request: OpenRoomRequest): Promise<string> {
  const ticket = await answer("/api/rooms", posted(request));
  return roomTicket.parse(ticket).code;
}

export async function roomAvailability(code: string): Promise<RoomAvailability> {
  return roomAvailabilityAnswer.parse(await answer(`/api/rooms/${code}`)).availability;
}

function posted(request: object): RequestInit {
  return { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(request) };
}

async function answer(path: string, request?: RequestInit): Promise<unknown> {
  const response = await fetch(path, request);
  if (!response.ok) {
    throw new Error(`${path} answered ${response.status}.`);
  }
  return response.json();
}
