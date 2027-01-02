import { BELL_TICKS, DeviceKind } from "@rookmarch/shared/last-stand/devices";
import { spotsOn } from "@rookmarch/shared/last-stand/positions";
import { MapId } from "@rookmarch/shared/maps/game-map";
import { groundedAt } from "@rookmarch/shared/maps/stage";
import type { Position } from "@rookmarch/shared/movement/collision";
import { KillMeans } from "@rookmarch/shared/protocol/server-message";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import { Team } from "@rookmarch/shared/team";
import { expect, it } from "vitest";

import { goTo, pass, type Scene, standWith, unharmed } from "./scene.ts";

const SPOTS = spotsOn(MapId.mortain);

/** Puts one of the people at a spot. */
function goToSpot({ battle, people }: Scene, spot: number, playerId = 0): void {
  const fighter = people[playerId];
  const feet = groundedAt(battle.stage.world, SPOTS[spot]?.at ?? [0, 0]);
  fighter?.place({ ...fighter.soldier.body, feet });
}

/** Puts everybody around a place, so that the dead come there. */
function gatherAt({ people }: Scene, [x, y, z]: Position = [0, 0, 0]): void {
  for (const [index, fighter] of people.entries()) {
    const turn = (index * Math.PI) / 2;
    fighter.place({ ...fighter.soldier.body, feet: [x + Math.sin(turn), y, z + Math.cos(turn)] });
  }
}

function build(scene: Scene, spot: number, kind: DeviceKind): void {
  const [fighter] = scene.people;
  goToSpot(scene, spot);
  if (fighter !== undefined) {
    scene.stand.build(fighter, { store: spot, offer: kind });
  }
}

it("are paid for with parts, one at each spot, by whoever stands there", () => {
  const scene = standWith(1);
  const { stand, people } = scene;
  const { parts } = stand.state;
  const [fighter] = people;
  if (fighter !== undefined) {
    stand.build(fighter, { store: 2, offer: DeviceKind.wire });
  }
  expect(stand.state.devices).toEqual([]);
  build(scene, 0, DeviceKind.machineGun);
  expect(stand.state).toMatchObject({ parts: parts - 3, devices: [{ spot: 0, kind: DeviceKind.machineGun }] });
  build(scene, 0, DeviceKind.wire);
  expect(stand.state.devices).toHaveLength(1);
  build(scene, 2, DeviceKind.machineGun);
  expect(stand.state.devices).toHaveLength(1);
});

it("can be taken down by holding the key, which gives some of the parts back", () => {
  const scene = standWith(1);
  const { battle, stand, people } = scene;
  build(scene, 0, DeviceKind.machineGun);
  expect(battle.vehicles.guns).toHaveLength(1);
  const { parts } = stand.state;
  people[0]?.hasPressedUse({ use: true });
  pass(battle, 1);
  expect(stand.state.devices).toHaveLength(1);
  pass(battle, 0.6);
  expect(stand.state).toMatchObject({ devices: [], parts: parts + 2 });
  expect(battle.vehicles.guns).toHaveLength(0);
});

it("slow the dead down in wire, and hurt them until it is worn out", () => {
  const scene = standWith(4);
  const { battle, stand } = scene;
  build(scene, 0, DeviceKind.wire);
  gatherAt(scene, stand.state.devices[0]?.place);
  goTo(scene, 0);
  let least = 1;
  pass(battle, 25, () => {
    unharmed(scene)();
    least = Math.min(least, ...stand.state.devices.map(({ condition }) => condition));
  });
  expect(least).toBeLessThan(0.9);
});

it("burn whoever is near when somebody shoots a barrel", () => {
  const scene = standWith(4);
  const { battle, stand, falls } = scene;
  build(scene, 0, DeviceKind.barrel);
  const [barrel] = stand.targets;
  const place: Position = barrel?.feet ?? [0, 0, 0];
  gatherAt(scene, place);
  goTo(scene, 0);
  const isNear = (): boolean => {
    return stand.poses.some(({ feet }) => Math.hypot(feet[0] - place[0], feet[2] - place[2]) < 3);
  };
  for (let tries = 0; tries < 700 && !isNear(); tries += 1) {
    pass(battle, 0.1, unharmed(scene));
  }
  expect(isNear()).toBe(true);
  const shooter = { id: 0, team: Team.allies, tankId: null };
  const wound = { damage: 20, means: KillMeans.shot, weapon: null, part: null };
  battle.injure({ shooter, from: [0, 0, 0], victimId: barrel?.id ?? -1, ...wound });
  expect(stand.state.devices).toEqual([]);
  expect(falls.length).toBeGreaterThan(0);
});

it("draw all of the dead with a bell, which has to rest after that", () => {
  const scene = standWith(1);
  const { battle, stand, people } = scene;
  build(scene, 0, DeviceKind.bell);
  goTo(scene, 0);
  goToSpot(scene, 0);
  people[0]?.hasPressedUse({ use: true });
  pass(battle, 0.1, unharmed(scene));
  const readyAt = stand.state.devices[0]?.readyAt ?? 0;
  expect(readyAt - battle.tick).toBeGreaterThan(BELL_TICKS.rests);
  people[0]?.hasPressedUse({ use: false });
  pass(battle, 0.1, unharmed(scene));
  people[0]?.hasPressedUse({ use: true });
  pass(battle, 0.1, unharmed(scene));
  expect(stand.state.devices[0]?.readyAt).toBe(readyAt);
  expect(readyAt).toBeLessThanOrEqual(battle.tick + BELL_TICKS.rings + BELL_TICKS.rests + TICKS_PER_SECOND);
});

it("stand on the ground at every spot, and ahead of it where there is room", () => {
  const scene = standWith(1);
  const { battle, stand, people } = scene;
  for (const [spot, { at }] of SPOTS.entries()) {
    build(scene, spot, DeviceKind.bell);
    const ground = groundedAt(battle.stage.world, at);
    const [x = 0, y = 0, z = 0] = stand.state.devices[0]?.place ?? [];
    expect(Math.abs(y - ground[1]), `spot ${spot}`).toBeLessThan(2);
    expect(Math.hypot(x - at[0], z - at[1]), `spot ${spot}`).toBeGreaterThan(1);
    people[0]?.hasPressedUse({ use: false });
    pass(battle, 0.05);
    people[0]?.hasPressedUse({ use: true });
    pass(battle, 1.6);
    people[0]?.hasPressedUse({ use: false });
    expect(stand.state.devices).toEqual([]);
    stand.restart();
  }
});
