import type { LobbyObject } from "./lobby-object.ts";
import type { RoomObject } from "./room-object.ts";

/** Western Europe, near the players we expect. Takes effect when an object is first created. */
const LOCATION = { locationHint: "weur" } as const;

/** The one lobby, which knows every public room. */
export function lobbyStub(env: Env): DurableObjectStub<LobbyObject> {
  return env.LOBBY.get(env.LOBBY.idFromName("lobby"), LOCATION);
}

export function roomStub(env: Env, code: string): DurableObjectStub<RoomObject> {
  return env.ROOMS.get(env.ROOMS.idFromName(code), LOCATION);
}
