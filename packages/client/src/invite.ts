import { parseRoomCode } from "@rookmarch/shared/room-code";

const PREFIX = "/r/";

/** The page address that leads straight into a room. */
export function invitePath(code: string): string {
  return `${PREFIX}${code}`;
}

export function invitedRoom(path: string): string | null {
  return path.startsWith(PREFIX) ? parseRoomCode(path.slice(PREFIX.length)) : null;
}
