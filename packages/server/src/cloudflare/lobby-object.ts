import { DurableObject } from "cloudflare:workers";

import { type OpenRoomRequest, RoomVisibility } from "@rookmarch/shared/lobby";
import { ROOM_CODE_LENGTH, roomCodeFrom } from "@rookmarch/shared/room-code";
import { MAX_PLAYERS } from "@rookmarch/shared/rules";
import { z } from "zod";

import { roomStub } from "./stubs.ts";

const playerCount = z.number().int().nonnegative();

const QUICK_PLAY_ROOM: OpenRoomRequest = {
  visibility: RoomVisibility.public,
  hasBots: true,
  hasFriendlyFire: false,
  map: null,
};

/** Opens rooms and keeps the player count of each public one, by code. */
export class LobbyObject extends DurableObject<Env> {
  /** The code of the fullest public room with a free slot, or of a new one. */
  quickPlay(): Promise<string> {
    // One at a time, so that players who arrive together share a new room instead of each getting one.
    return this.ctx.blockConcurrencyWhile(
      async () => (await this.#fullestOpenRoom()) ?? (await this.openRoom(QUICK_PLAY_ROOM)),
    );
  }

  async openRoom(request: OpenRoomRequest): Promise<string> {
    const code = roomCodeFrom(crypto.getRandomValues(new Uint8Array(ROOM_CODE_LENGTH)));
    if (!(await roomStub(this.env, code).open({ code, ...request }))) {
      return this.openRoom(request);
    }
    if (request.visibility === RoomVisibility.public) {
      await this.ctx.storage.put(code, 0);
    }
    return code;
  }

  /** Called by a public room whenever its player count may have changed. */
  async report(code: string, players: number): Promise<void> {
    await this.ctx.storage.put(code, players);
  }

  /** Called by a public room as it closes. */
  async forget(code: string): Promise<void> {
    await this.ctx.storage.delete(code);
  }

  async #fullestOpenRoom(): Promise<string | undefined> {
    const rooms = await this.ctx.storage.list();
    return [...rooms]
      .map(([code, players]) => ({ code, players: playerCount.parse(players) }))
      .filter(({ players }) => players < MAX_PLAYERS)
      .sort((one, other) => other.players - one.players)[0]?.code;
  }
}
