import { DurableObject } from "cloudflare:workers";

import { type OpenRoomRequest, RoomVisibility } from "@rookmarch/shared/lobby";
import { ROOM_CODE_LENGTH, roomCodeFrom } from "@rookmarch/shared/room-code";
import { Mode, ROOM_FOR } from "@rookmarch/shared/rules";
import { z } from "zod";

import { roomStub } from "./stubs.ts";

/** What the lobby knows of a public room. */
const openRoom = z.object({ mode: z.enum(Mode), players: z.number().int().nonnegative() });
export type OpenRoom = z.infer<typeof openRoom>;

const QUICK_PLAY_ROOM: Omit<OpenRoomRequest, "mode"> = {
  visibility: RoomVisibility.public,
  hasBots: true,
  hasFriendlyFire: false,
  map: null,
};

/** Opens rooms and keeps the player count of each public one, by code. */
export class LobbyObject extends DurableObject<Env> {
  /** The code of the fullest public room of a mode with a free slot, or of a new one. */
  quickPlay(mode: Mode): Promise<string> {
    // One at a time, so that players who arrive together share a new room instead of each getting one.
    return this.ctx.blockConcurrencyWhile(
      async () => (await this.#fullestOpenRoom(mode)) ?? (await this.openRoom({ ...QUICK_PLAY_ROOM, mode })),
    );
  }

  async openRoom(request: OpenRoomRequest): Promise<string> {
    const code = roomCodeFrom(crypto.getRandomValues(new Uint8Array(ROOM_CODE_LENGTH)));
    if (!(await roomStub(this.env, code).open({ code, ...request }))) {
      return this.openRoom(request);
    }
    if (request.visibility === RoomVisibility.public) {
      await this.report(code, { mode: request.mode, players: 0 });
    }
    return code;
  }

  /** Called by a public room whenever its player count may have changed. */
  async report(code: string, room: OpenRoom): Promise<void> {
    await this.ctx.storage.put(code, room);
  }

  /** Called by a public room as it closes. */
  async forget(code: string): Promise<void> {
    await this.ctx.storage.delete(code);
  }

  async #fullestOpenRoom(wanted: Mode): Promise<string | undefined> {
    const rooms = await this.ctx.storage.list();
    return [...rooms]
      .flatMap(([code, room]) => {
        // An older version of the game may have left something else.
        const { data } = openRoom.safeParse(room);
        return data === undefined ? [] : [{ code, ...data }];
      })
      .filter(({ mode, players }) => mode === wanted && players < ROOM_FOR[mode])
      .sort((one, other) => other.players - one.players)[0]?.code;
  }
}
