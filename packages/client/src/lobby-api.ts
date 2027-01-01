import { playersAnswer, type RoomAvailability, roomAvailabilityAnswer, roomTicket } from "@rookmarch/shared/lobby";
import type { Mode } from "@rookmarch/shared/rules";

/** The code of an open room of a mode with a free place. */
export async function quickPlay(mode: Mode): Promise<string> {
  return roomTicket.parse(await answer("/api/quick-play", posted({ mode }))).code;
}

/** The code of a new room, whose first visitor prepares its matches. */
export async function openRoom(mode: Mode): Promise<string> {
  const ticket = await answer("/api/rooms", posted({ mode }));
  return roomTicket.parse(ticket).code;
}

export async function roomAvailability(code: string): Promise<RoomAvailability> {
  return roomAvailabilityAnswer.parse(await answer(`/api/rooms/${code}`)).availability;
}

/** How many people are playing now, in all rooms together. */
export async function playersNow(): Promise<number> {
  return playersAnswer.parse(await answer("/api/players")).players;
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
