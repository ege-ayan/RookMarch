import { Weapon } from "@rookmarch/shared/combat/arsenal";
import { PRESETS, Trade } from "@rookmarch/shared/combat/loadouts";
import { BELL_TICKS, DeviceKind, TAKING_DOWN_TICKS, WIRE } from "@rookmarch/shared/last-stand/devices";
import { positionOn } from "@rookmarch/shared/last-stand/positions";
import { StandPhase } from "@rookmarch/shared/last-stand/stand-state";
import { MapId } from "@rookmarch/shared/maps/game-map";
import { groundedAt } from "@rookmarch/shared/maps/stage";
import type { Position } from "@rookmarch/shared/movement/collision";
import { ZombieAction, ZombieKind } from "@rookmarch/shared/night/zombie-kinds";
import { KillMeans } from "@rookmarch/shared/protocol/server-message";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import { Team } from "@rookmarch/shared/team";
import { Material } from "@rookmarch/shared/world/material";
import { expect, it } from "vitest";

import { goTo, pass, type Scene, standWith, unharmed } from "./scene.ts";

const [X, Z] = positionOn(MapId.mortain, 0).at;
/** Where the tests build, apart from each other, all on the square. */
const SITES = [
  [X, Z - 6],
  [X - 5, Z],
  [X + 5, Z],
] as const;

/** One of the people goes near to that site and sets something up there. */
function build({ battle, stand, people }: Scene, site: number, kind: DeviceKind): void {
  const [fighter] = people;
  const [x, y, z] = groundedAt(battle.stage.world, SITES[site] ?? [X, Z]);
  fighter?.place({ ...fighter.soldier.body, feet: [x, y, z + 1] });
  if (fighter !== undefined) {
    stand.build(fighter, { kind, place: [x, y, z], yaw: 0 });
  }
}

/** Puts everybody around a place, so that the dead come there. */
function gatherAt({ people }: Scene, [x, y, z]: Position = [0, 0, 0]): void {
  for (const [index, fighter] of people.entries()) {
    const turn = (index * Math.PI) / 2;
    fighter.place({ ...fighter.soldier.body, feet: [x + Math.sin(turn), y, z + Math.cos(turn)] });
  }
}

function median(numbers: readonly number[]): number {
  return numbers.toSorted((one, other) => one - other)[Math.floor(numbers.length / 2)] ?? 0;
}

it("are paid for with parts, and stand where somebody within reach wanted them", () => {
  const scene = standWith(1);
  const { battle, stand, people } = scene;
  const { parts } = stand.state;
  const [fighter] = people;
  const [x, y, z] = groundedAt(battle.stage.world, [X, Z - 6]);
  if (fighter !== undefined) {
    stand.build(fighter, { kind: DeviceKind.wire, place: [x + 12, y, z], yaw: 0 });
  }
  expect(stand.state.devices).toEqual([]);
  build(scene, 0, DeviceKind.machineGun);
  const gun = { kind: DeviceKind.machineGun, place: [x, y, z], yaw: 0 };
  expect(stand.state).toMatchObject({ parts: parts - 3, devices: [gun] });
  expect(battle.vehicles.guns).toMatchObject([{ place: [x, y, z] }]);
  build(scene, 0, DeviceKind.wire);
  expect(stand.state.devices).toHaveLength(1);
  build(scene, 1, DeviceKind.machineGun);
  expect(stand.state.devices).toHaveLength(1);
  build(scene, 1, DeviceKind.wire);
  expect(stand.state.devices.map(({ id }) => id)).toEqual([0, 1]);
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
  const [x, y, z] = stand.state.devices[0]?.place ?? [0, 0, 0];
  // Behind the wire, so that nobody is in the way of the dead while they are in it.
  gatherAt(scene, [x, y, z + 4]);
  goTo(scene, 1);
  const steps: Record<"inside" | "outside", number[]> = { inside: [], outside: [] };
  let before = new Map<number, Position>();
  let least = 1;
  const watch = (): void => {
    unharmed(scene)();
    least = Math.min(least, ...stand.state.devices.map(({ condition }) => condition));
    const walkers = stand.poses.filter(({ kind, action }) => {
      return kind === ZombieKind.walker && action === ZombieAction.walk;
    });
    for (const { id, feet } of walkers) {
      const last = before.get(id);
      // Somebody who stands still against others says nothing about the wire.
      const step = last === undefined ? 0 : Math.hypot(feet[0] - last[0], feet[2] - last[2]);
      const [aside, ahead] = [Math.abs(feet[0] - x), Math.abs(feet[2] - z)];
      if (step > 0.001 && aside < WIRE.width / 2 && ahead < WIRE.depth / 2) {
        steps.inside.push(step);
      } else if (step > 0.001 && (aside > WIRE.width || ahead > WIRE.width)) {
        steps.outside.push(step);
      }
    }
    before = new Map(walkers.map(({ id, feet }) => [id, feet]));
  };
  pass(battle, 25, watch);
  expect(least).toBeLessThan(0.9);
  expect(steps.inside.length).toBeGreaterThan(100);
  expect(median(steps.inside)).toBeLessThan(median(steps.outside) * 0.6);
  // Nobody has fired a shot.
  expect(scene.hits.length).toBeGreaterThan(0);
  // More of them come into it when that is where people are.
  gatherAt(scene, [x, y, z]);
  for (let seconds = 0; seconds < 60 && stand.state.devices.length > 0; seconds += 1) {
    pass(battle, 1, unharmed(scene));
  }
  expect(stand.state.devices).toEqual([]);
});

it("are no work of somebody who gets the number of their owner", () => {
  const scene = standWith(4);
  const { battle, stand, people, hits } = scene;
  build(scene, 0, DeviceKind.wire);
  const [owner] = people;
  gatherAt(scene, stand.state.devices[0]?.place);
  if (owner !== undefined) {
    battle.discharge(owner);
  }
  const heir = battle.enlist(0, { team: Team.allies, loadouts: PRESETS[Trade.rifleman] }).fighter;
  const everybody = { ...scene, people: [...people.slice(1), heir] };
  goTo(everybody, 1);
  pass(battle, 25, unharmed(everybody));
  expect(hits.length).toBeGreaterThan(0);
  expect(battle.standings.scores.find(({ playerId }) => playerId === 0)?.kills).toBe(0);
});

it("give nothing back for a gun that broke at the last moment", () => {
  const scene = standWith(1);
  const { battle, stand, people } = scene;
  build(scene, 0, DeviceKind.machineGun);
  const { parts } = stand.state;
  people[0]?.hasPressedUse({ use: true });
  pass(battle, (TAKING_DOWN_TICKS - 1) / TICKS_PER_SECOND, unharmed(scene));
  const shooter = { id: 9, team: Team.axis, tankId: null };
  battle.explodeFor(shooter, Weapon.panzerfaust, stand.state.devices[0]?.place ?? [0, 0, 0]);
  unharmed(scene)();
  expect(stand.state.devices).toMatchObject([{ condition: 1 }]);
  pass(battle, 1 / TICKS_PER_SECOND);
  expect(stand.state).toMatchObject({ devices: [], parts });
});

it("burn whoever is near when somebody shoots a barrel", () => {
  const scene = standWith(4);
  const { battle, stand, falls } = scene;
  build(scene, 0, DeviceKind.barrel);
  const [barrel] = stand.targets;
  const place: Position = barrel?.feet ?? [0, 0, 0];
  gatherAt(scene, place);
  goTo(scene, 1);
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
  goTo(scene, 1);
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

it("lead the dead away from people while a bell rings", () => {
  const scene = standWith(1);
  const { battle, stand, people } = scene;
  const [fighter] = people;
  build(scene, 0, DeviceKind.bell);
  const atBell = fighter?.soldier.body.feet ?? [0, 0, 0];
  const bell = stand.state.devices[0]?.place ?? [0, 0, 0];
  const away = groundedAt(battle.stage.world, [X, Z + 12]);
  const standAt = (feet: Position): void => fighter?.place({ ...fighter.soldier.body, feet });
  const metresTo = ([x, , z]: Position): number => {
    return median(stand.poses.map(({ feet }) => Math.hypot(feet[0] - x, feet[2] - z)));
  };
  standAt(away);
  goTo(scene, 1);
  pass(battle, 25, unharmed(scene));
  expect(metresTo(bell)).toBeGreaterThan(8);
  standAt(atBell);
  fighter?.hasPressedUse({ use: true });
  pass(battle, 2 / TICKS_PER_SECOND, unharmed(scene));
  standAt(away);
  pass(battle, BELL_TICKS.rings / TICKS_PER_SECOND - 0.5, unharmed(scene));
  expect(metresTo(bell)).toBeLessThan(6);
  expect(metresTo(away)).toBeGreaterThan(12);
});

it("fall down when the ground below them is gone", () => {
  const scene = standWith(1);
  const { battle, stand } = scene;
  build(scene, 0, DeviceKind.bell);
  const [x = 0, y = 0, z = 0] = stand.state.devices[0]?.place ?? [];
  const blocks = [-2, -1, 0, 1].flatMap((aside) => {
    return [-2, -1, 0, 1].map((ahead) => {
      const place = [Math.floor(x * 2) + aside, Math.round(y * 2) - 1, Math.floor(z * 2) + ahead] as const;
      return { place, material: Material.air };
    });
  });
  battle.change(blocks);
  pass(battle, 0.1);
  expect(stand.state.devices[0]?.place[1]).toBeCloseTo(y - 0.5);
});

it("fall all the way where the next floor is far below", () => {
  const scene = standWith(1);
  const { battle, stand, people } = scene;
  const [fighter] = people;
  const [x, y, z] = groundedAt(battle.stage.world, [X, Z - 6]);
  const roofAt = (material: Material): { place: Position; material: Material }[] => {
    return [-4, -3, -2, -1, 0, 1, 2, 3].flatMap((aside) =>
      [-4, -3, -2, -1, 0, 1, 2, 3].map((ahead) => {
        const place = [Math.floor(x * 2) + aside, Math.round(y * 2) + 11, Math.floor(z * 2) + ahead] as const;
        return { place, material };
      }),
    );
  };
  battle.change(roofAt(Material.brick));
  fighter?.place({ ...fighter.soldier.body, feet: [x, y + 6, z + 1.5] });
  if (fighter !== undefined) {
    stand.build(fighter, { kind: DeviceKind.machineGun, place: [x, y + 6, z], yaw: 0 });
  }
  expect(stand.state.devices[0]?.place[1]).toBeCloseTo(y + 6);
  battle.change(roofAt(Material.air));
  expect(stand.state.devices[0]?.place[1]).toBeCloseTo(y);
  expect(battle.vehicles.guns.at(-1)?.place[1]).toBeCloseTo(y);
});

it("do no harm to anything once they are gone, even if something bursts where they were just now", () => {
  const scene = standWith(1);
  const { battle, stand } = scene;
  build(scene, 0, DeviceKind.machineGun);
  pass(battle, 0.1);
  const [gun] = battle.vehicles.guns;
  const shooter = { id: 0, team: Team.allies, tankId: null };
  expect(battle.takeDownGun(gun?.id ?? -1, 0)).toBe(true);
  // Everybody is hit where they were in the last tick, when the gun still stood.
  battle.explodeFor(shooter, Weapon.panzerfaust, gun?.place ?? [0, 0, 0]);
  expect(battle.vehicles.guns).toEqual([]);
  expect(stand.state.phase).toBe(StandPhase.preparation);
});
