import { describe, expect, it } from "vitest";

import { Action, buttonCode, isBindable, keyName, parseKeys, rebound, USUAL_KEYS } from "#/controls/key-bindings.ts";

describe("the keys of a player", () => {
  it("change places when one takes that of another", () => {
    const keys = rebound(USUAL_KEYS, Action.crouch, USUAL_KEYS.reload);
    expect(keys.crouch).toBe(USUAL_KEYS.reload);
    expect(keys.reload).toBe(USUAL_KEYS.crouch);
  });

  it("can be buttons of the mouse", () => {
    expect(rebound(USUAL_KEYS, Action.melee, buttonCode(3)).melee).toBe("Mouse3");
  });

  it.each(["ControlLeft", "MetaLeft", "Escape", "Digit1", "F5", ""])("are never %s", (code) => {
    expect(isBindable(code)).toBe(false);
  });

  it("come back as they were kept", () => {
    const keys = rebound(USUAL_KEYS, Action.use, "KeyX");
    expect(parseKeys(JSON.stringify(keys))).toEqual(keys);
  });

  it.each([
    "",
    "{",
    "null",
    "{}",
    JSON.stringify({ ...USUAL_KEYS, jump: "KeyW" }),
    JSON.stringify({ ...USUAL_KEYS, map: 7 }),
  ])("are the usual ones instead of %s", (text) => {
    expect(parseKeys(text)).toEqual(USUAL_KEYS);
  });

  it.each([
    ["KeyW", "W"],
    ["ShiftLeft", "Shift"],
    ["ShiftRight", "Shift Right"],
    ["Mouse0", "Left click"],
    ["Mouse3", "Mouse 4"],
    ["ArrowUp", "Arrow Up"],
  ])("have names: %s is %s", (code, name) => {
    expect(keyName(code)).toBe(name);
  });
});
