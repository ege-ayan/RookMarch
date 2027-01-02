import { DurableObject } from "cloudflare:workers";

import { ROOM_CODE_LENGTH, roomCodeFrom } from "@rookmarch/shared/room-code";
import { MAX_PLAYERS, Mode } from "@rookmarch/shared/rules";
import { z } from "zod";

import { roomStub } from "./stubs.ts";

/** What the lobby knows of a room. Quick play may send people only to those that are open. */
const knownRoom = z.object({
  mode: z.enum(Mode),
  players: z.number().int().nonnegative(),
  isOpen: z.boolean().default(true),
});
export type KnownRoom = z.infer<typeof knownRoom>;

/** Opens rooms and keeps the player count of each, by code. */
export class LobbyObject extends DurableObject<Env> {
  /** The code of the fullest open room of a mode with a free slot, or of a new one. */
  quickPlay(mode: Mode): Promise<string> {
    // One at a time, so that players who arrive together share a new room instead of each getting one.
    return this.ctx.blockConcurrencyWhile(
      async () => (await this.#fullestOpenRoom(mode)) ?? (await this.#open(mode, false)),
    );
  }

  /** The code of a new room, whose first visitor prepares its matches. */
  openRoom(mode: Mode): Promise<string> {
    return this.#open(mode, true);
  }

  async #open(mode: Mode, hasHost: boolean): Promise<string> {
    const code = roomCodeFrom(crypto.getRandomValues(new Uint8Array(ROOM_CODE_LENGTH)));
    if (!(await roomStub(this.env, code).open({ code, mode, hasHost }))) {
      return this.#open(mode, hasHost);
    }
    if (!hasHost) {
      await this.report(code, { mode, players: 0, isOpen: true });
    }
    return code;
  }

  /** How many people are in all rooms together. */
  async players(): Promise<number> {
    return (await this.#rooms()).reduce((total, { players }) => total + players, 0);
  }

  /** Called by a room whenever something of this may have changed. */
  async report(code: string, room: KnownRoom): Promise<void> {
    await this.ctx.storage.put(code, room);
  }

  /** Called by a room as it closes. */
  async forget(code: string): Promise<void> {
    await this.ctx.storage.delete(code);
  }

  async #fullestOpenRoom(wanted: Mode): Promise<string | undefined> {
    return (await this.#rooms())
      .filter(({ mode, players, isOpen }) => isOpen && mode === wanted && players < MAX_PLAYERS)
      .sort((one, other) => other.players - one.players)[0]?.code;
  }

  async #rooms(): Promise<(KnownRoom & { code: string })[]> {
    return [...(await this.ctx.storage.list())].flatMap(([code, room]) => {
      // An older version of the game may have left something else.
      const { data } = knownRoom.safeParse(room);
      return data === undefined ? [] : [{ code, ...data }];
    });
  }
}
