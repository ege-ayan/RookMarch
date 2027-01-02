import { RoomAvailability } from "@rookmarch/shared/lobby";
import { Mode } from "@rookmarch/shared/rules";
import { afterEach, describe, expect, it, vi } from "vitest";

import { openRoom, playersNow, quickPlay, roomAvailability } from "#/lobby-api.ts";

/** Lets the server answer that, and tells what it is asked. */
function answering(answer: unknown, status = 200) {
  const asked = vi.fn<typeof fetch>(async () => Response.json(answer, { status }));
  vi.stubGlobal("fetch", asked);
  return asked;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the lobby", () => {
  const code = "K7WQM";

  it("is asked for a room of a mode", async () => {
    const asked = answering({ code });
    expect(await quickPlay(Mode.zones)).toBe(code);
    expect(await openRoom(Mode.battle)).toBe(code);
    expect(asked.mock.calls.map(([path, request]) => [path, request?.body])).toEqual([
      ["/api/quick-play", JSON.stringify({ mode: Mode.zones })],
      ["/api/rooms", JSON.stringify({ mode: Mode.battle })],
    ]);
  });

  it("tells whether there is a place, and how many people play", async () => {
    answering({ availability: RoomAvailability.full });
    expect(await roomAvailability(code)).toBe(RoomAvailability.full);
    answering({ players: 7 });
    expect(await playersNow()).toBe(7);
  });

  it("is not believed when it fails or answers nonsense", async () => {
    answering({ code }, 500);
    await expect(quickPlay(Mode.zones)).rejects.toThrow("500");
    answering({ code: "!" });
    await expect(quickPlay(Mode.zones)).rejects.toThrow();
  });
});
