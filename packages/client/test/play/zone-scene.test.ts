import { buildStage, zoneSites } from "@rookmarch/shared/maps/stage";
import { Team } from "@rookmarch/shared/team";
import { VILLAGE } from "@rookmarch/shared/testing/village";
import { FREE_ZONE, ZONE_METRES, type ZoneState } from "@rookmarch/shared/zones";
import { describe, expect, it } from "vitest";

import { hudZones } from "#/hud/zone-hud-state.ts";
import { TagLook } from "#/play/name-tags.ts";
import { ZoneScene, zoneSigns } from "#/play/zone-scene.ts";
import { Holder } from "#/scene/zones/holder.ts";

const stage = buildStage(VILLAGE);
const [first = [0, 0, 0]] = zoneSites(stage);
const allied: ZoneState = { flag: Team.allies, raised: 1, isHeld: true, isContested: false };
const states = {
  zones: [allied, { ...allied, raised: 0.52, isHeld: false }, FREE_ZONE],
  strongholds: [],
};
/** The first zone alone. */
const only = (state: ZoneState) => ({ zones: [state], strongholds: [] });

describe("the zones of a match", () => {
  it("are ours or theirs, depending on who looks", () => {
    const seenBy = (team: Team) => new ZoneScene().shown(stage, states, team, 0.1).map(({ holder }) => holder);
    expect(seenBy(Team.allies)).toEqual([Holder.friends, Holder.nobody, Holder.nobody]);
    expect(seenBy(Team.axis)).toEqual([Holder.enemies, Holder.nobody, Holder.nobody]);
  });

  it("have a border on the ground around them", () => {
    const [zone] = new ZoneScene().shown(stage, states, Team.allies, 0.1);
    const distances = zone?.border.map(([x, , z]) => Math.hypot(x - first[0], z - first[2])) ?? [];
    expect(distances.length).toBeGreaterThan(0);
    expect(distances.every((metres) => Math.abs(metres - ZONE_METRES.across) < 0.01)).toBe(true);
  });

  it("raise their flags evenly, although the server speaks only now and then", () => {
    const scene = new ZoneScene();
    scene.shown(stage, only(FREE_ZONE), Team.allies, 0.02);
    const [zone] = scene.shown(stage, only({ ...allied, raised: 0.5 }), Team.allies, 0.02);
    expect(zone?.raised).toBeGreaterThan(0);
    expect(zone?.raised).toBeLessThan(0.5);
  });

  it("have signs with the way to them, except where the player is", () => {
    const zones = new ZoneScene().shown(stage, states, Team.axis, 0.1);
    const [x, y, z] = first;
    expect(zoneSigns(zones, [x, y + 1.7, z]).map(({ name }) => name.slice(0, 1))).toEqual(["B", "C"]);
    expect(zoneSigns(zones, [x - 40, y + 1.7, z])[0]).toMatchObject({ name: "A 40 m", look: TagLook.enemyZone });
  });
});

describe("what the screen says about the zones", () => {
  const here = (team: Team, state: ZoneState) => {
    return hudZones(new ZoneScene().shown(stage, only(state), team, 0.1), { team, feet: first })?.here;
  };

  it("is nothing without any", () => {
    expect(hudZones([], { team: Team.allies, feet: first })).toBeNull();
  });

  it("names what happens where the player stands", () => {
    expect(here(Team.allies, allied)).toEqual({ name: "A", text: "In our hands", effect: null });
    expect(here(Team.axis, allied)?.text).toBe("Taking down their flag");
    expect(here(Team.allies, { ...allied, raised: 0.3, isHeld: false })?.text).toBe("Raising our flag");
    expect(here(Team.allies, { ...allied, isContested: true })?.text).toBe("Contested");
    expect(
      hudZones(new ZoneScene().shown(stage, states, Team.allies, 0.1), { team: Team.allies, feet: null })?.here,
    ).toBeNull();
  });
});
