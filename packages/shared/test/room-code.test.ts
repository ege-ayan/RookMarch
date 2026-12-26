import { describe, expect, it } from "vitest";

import { parseRoomCode, roomCodeFrom } from "../src/room-code.ts";

describe("room codes", () => {
  it("reads back every code it creates", () => {
    for (let byte = 0; byte < 256; byte += 1) {
      const code = roomCodeFrom(new Uint8Array(5).fill(byte));
      expect(parseRoomCode(code)).toBe(code);
    }
  });

  it("reads a code in lower case with spaces around it", () => {
    expect(parseRoomCode(" ac2de ")).toBe("AC2DE");
  });

  it.each(["", "AC2D", "AC2DEF", "AC0DE", "ACIDE", "AC5SE", "AC-DE"])("refuses %j", (typed) => {
    expect(parseRoomCode(typed)).toBeNull();
  });
});
