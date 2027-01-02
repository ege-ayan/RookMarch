import { describe, expect, it } from "vitest";

import {
  playersAnswer,
  quickPlayRequest,
  RoomAvailability,
  roomAvailabilityAnswer,
  roomRequest,
  roomTicket,
} from "#/lobby.ts";
import { Mode } from "#/rules.ts";
import { leaderOf } from "#/standings.ts";
import { heldBy, StrongholdKind } from "#/strongholds.ts";
import { Team } from "#/team.ts";
import { FREE_ZONE, isInZone } from "#/zones.ts";

describe("what the lobby is asked and answers", () => {
  it("is taken only as it should be", () => {
    expect(roomRequest.safeParse({ mode: Mode.zones }).success).toBe(true);
    expect(roomRequest.safeParse({ mode: "chess" }).success).toBe(false);
    expect(roomRequest.safeParse({ mode: Mode.football }).success).toBe(true);
    expect(quickPlayRequest.safeParse({ mode: Mode.zones }).success).toBe(true);
    expect(quickPlayRequest.safeParse({ mode: Mode.football }).success).toBe(false);
    expect(roomTicket.safeParse({ code: "not a code" }).success).toBe(false);
    expect(roomAvailabilityAnswer.safeParse({ availability: RoomAvailability.full }).success).toBe(true);
    expect(playersAnswer.safeParse({ players: -1 }).success).toBe(false);
  });
});

describe("who leads", () => {
  it("is nobody while two teams are equal", () => {
    const points = { [Team.allies]: 3, [Team.axis]: 5, [Team.comintern]: 0 };
    expect(leaderOf({ points })).toBe(Team.axis);
    expect(leaderOf({ points: { ...points, [Team.allies]: 5 } })).toBeNull();
  });
});

describe("a stronghold", () => {
  const kinds = [StrongholdKind.hospital, StrongholdKind.armoury];

  it("helps only the team that holds it", () => {
    const states = [{ ...FREE_ZONE, flag: Team.allies, raised: 1, isHeld: true }, FREE_ZONE];
    expect(heldBy(Team.allies, kinds, states)).toEqual(new Set([StrongholdKind.hospital]));
    expect(heldBy(Team.axis, kinds, states).size).toBe(0);
    expect(heldBy(Team.allies, kinds, []).size).toBe(0);
  });
});

describe("a zone", () => {
  it("ends a few metres from its middle", () => {
    expect(isInZone([50, 5, 50], [51, 5, 51])).toBe(true);
    expect(isInZone([50, 5, 50], [90, 5, 50])).toBe(false);
  });
});
