import { describe, expect, it } from "vitest";

import { invitedRoom, invitePath } from "../src/invite.ts";

describe("invite links", () => {
  it("lead back to the room they were made for", () => {
    expect(invitedRoom(invitePath("AC2DE"))).toBe("AC2DE");
  });

  it("are read in lower case", () => {
    expect(invitedRoom("/r/ac2de")).toBe("AC2DE");
  });

  it.each(["/", "/r/", "/r/nope", "/AC2DE"])("do not include %s", (path) => {
    expect(invitedRoom(path)).toBeNull();
  });
});
