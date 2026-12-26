import { describe, expect, it } from "vitest";

import { parsePlayerName } from "../src/player-name.ts";

describe("player names", () => {
  it.each([
    ["Ege", "Ege"],
    ["  Şükrü   Öz ", "Şükrü Öz"],
    ["a\u200Bb\nc", "abc"],
    ["🎖️", "🎖️"],
  ])("shows %j as %j", (typed, shown) => {
    expect(parsePlayerName(typed)).toBe(shown);
  });

  it.each(["", "   ", "\u200B\u200B", "12345678901234567"])("refuses %j", (typed) => {
    expect(parsePlayerName(typed)).toBeNull();
  });
});
