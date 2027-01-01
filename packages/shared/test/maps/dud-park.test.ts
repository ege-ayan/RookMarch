import { describe, expect, it } from "vitest";

import { BALL_RADIUS } from "#/football/ball.ts";
import { GOAL, goalOf, PITCH, wallsAt } from "#/football/pitch.ts";
import { DUD_PARK } from "#/maps/dud-park/dud-park.ts";
import { BATTLE_MAP_IDS, FOOTBALL_MAP_IDS, NIGHT_MAP_IDS } from "#/maps/maps.ts";
import { buildStage, tankSites, teamsOf } from "#/maps/stage.ts";
import { Side } from "#/room-plan.ts";
import { FOOTBALL_TEAM_SIZE } from "#/rules.ts";
import { obstruction } from "#/vehicles/footprint.ts";
import { parkedTank } from "#/vehicles/tank.ts";
import { BLOCK_METRES } from "#/world/dimensions.ts";

const stage = buildStage(DUD_PARK);
const { world } = stage;
const [MIDDLE_X, MIDDLE_Z] = PITCH.middle;

function topAt(x: number, z: number): number {
  return world.topAt(Math.floor(x / BLOCK_METRES), Math.floor(z / BLOCK_METRES)) * BLOCK_METRES;
}

describe("Dud Park", () => {
  it("is for football and nothing else", () => {
    expect(FOOTBALL_MAP_IDS).toEqual([DUD_PARK.id]);
    expect(BATTLE_MAP_IDS).not.toContain(DUD_PARK.id);
    expect(NIGHT_MAP_IDS).not.toContain(DUD_PARK.id);
  });

  it("is level wherever the bomb can roll, and walled in where it cannot", () => {
    for (let x = MIDDLE_X - 58.25; x < MIDDLE_X + 58; x += 1.5) {
      for (let z = MIDDLE_Z - 33.25; z < MIDDLE_Z + 33; z += 1.5) {
        const depth = Math.max(0, ...wallsAt([x, PITCH.floor, z], 0).map((wall) => wall.depth));
        const isInGoal = Math.abs(x - MIDDLE_X) >= PITCH.halfLength - 1;
        if (wallsAt([x, PITCH.floor, z], BLOCK_METRES).length === 0 && !isInGoal) {
          expect(topAt(x, z), `${x}, ${z}`).toBe(PITCH.floor);
        } else if (depth > BLOCK_METRES * 2 && depth < 10) {
          expect(topAt(x, z), `${x}, ${z}`).toBeGreaterThan(PITCH.floor + 1);
        }
      }
    }
  });

  it("has goals that a tank can drive into", () => {
    for (const side of [Side.west, Side.east]) {
      const [x, y, z] = goalOf(side);
      const inwards = side === Side.west ? -1 : 1;
      for (const aside of [-GOAL.halfWidth + 2, 0, GOAL.halfWidth - 2]) {
        const tank = parkedTank([x + inwards * 3, y, z + aside], Math.PI / 2);
        expect(obstruction(world, tank)).toBe(0);
      }
    }
  });

  it("has room for both teams, as far from the spot on either side", () => {
    const sites = tankSites(stage);
    const [west, east] = teamsOf(DUD_PARK);
    const placesOf = (team: number): number[][] =>
      sites
        .filter(({ make }) => make === team)
        .map(({ place: [x, y, z] }) => [Math.abs(x - MIDDLE_X), y, z - MIDDLE_Z]);
    expect(placesOf(west)).toEqual(placesOf(east));
    expect(placesOf(west).length).toBeGreaterThan(FOOTBALL_TEAM_SIZE);
    for (const { place, yaw } of sites) {
      expect(place[1]).toBe(PITCH.floor);
      expect(obstruction(world, parkedTank(place, yaw))).toBe(0);
      expect(Math.hypot(place[0] - MIDDLE_X, place[2] - MIDDLE_Z)).toBeGreaterThan(BALL_RADIUS + 10);
    }
  });
});
