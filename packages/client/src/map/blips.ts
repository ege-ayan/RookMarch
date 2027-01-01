import { CLARITY, type Hour } from "@rookmarch/shared/maps/hour";
import type { Position } from "@rookmarch/shared/movement/collision";
import type { PlayerPose } from "@rookmarch/shared/protocol/poses";
import type { Team } from "@rookmarch/shared/team";
import { planeModel, tankModel, type VehicleModel } from "@rookmarch/shared/vehicles/vehicle-model";

import type { Roster } from "../play/cast.ts";
import { planeOf, type Scenery, tankOf } from "../play/scenery.ts";
import type { Lookout, Quarry, Watcher } from "./lookout.ts";

/** Whose a sign on the map is. A person is a friend who is no bot. */
export const Side = { self: 0, friend: 1, enemy: 2, nobody: 3, person: 4 } as const;
export type Side = (typeof Side)[keyof typeof Side];

/** Somebody on the map. `model` is what they sit in, null on foot, and `isBeast` is for the dead of a night. */
export type Blip = {
  side: Side;
  /** Null for everybody but people on the same team. */
  name: string | null;
  place: Position;
  yaw: number;
  model: VehicleModel | null;
  isBeast: boolean;
  /** From 1 for somebody in sight to 0 for somebody forgotten. */
  freshness: number;
};

/** The player at this computer, as the map needs to know them. */
export type Self = { id: number; team: Team; eyes: Position; yaw: number; pitch: number; isAlive: boolean };

const NOBODY: Pick<Blip, "side" | "name"> = { side: Side.nobody, name: null };

/** Metres from the ground to the eyes or to the middle of somebody. */
const HEIGHT = {
  eyes: 1.6,
  crouchedEyes: 1.1,
  proneEyes: 0.55,
  chest: 1.3,
  crouchedChest: 0.8,
  proneChest: 0.4,
  hatch: 3,
  tank: 1.6,
  beast: 1.2,
} as const;

/** From how far each of them is noticed by day, in metres. The dead only come by night. */
const REACH = { soldier: 130, prone: 80, tank: 260, plane: 450, beast: 42 } as const;

/** Friends and the player, each with their own eyes. */
export function watchersOf({ poses, tanks }: Scenery, roster: Roster, self: Self): Watcher[] {
  const friends = poses
    .filter((pose) => pose.isAlive && !pose.isDown && roster.get(pose.id)?.team === self.team)
    .map(({ id, feet, yaw, pitch, isCrouched, isProne }): Watcher => {
      const tank = tankOf(id, tanks);
      const [x, y, z] = tank?.place ?? feet;
      const low = isProne ? HEIGHT.proneEyes : HEIGHT.crouchedEyes;
      const onFoot = isCrouched ? low : HEIGHT.eyes;
      return { eyes: [x, y + (tank === null ? onFoot : HEIGHT.hatch), z], yaw, pitch };
    });
  return self.isAlive ? [self, ...friends] : friends;
}

type Enemy = { quarry: Quarry; yaw: number; model: VehicleModel | null; isBeast: boolean };

/** All enemies, whether anybody sees them or not. By night a light gives away whoever carries it. */
export function enemiesOf(scenery: Scenery, roster: Roster, { team, hour }: { team: Team; hour: Hour }): Enemy[] {
  const { poses, tanks, planes, zombies } = scenery;
  const lit = new Set(poses.filter(({ isLit }) => isLit).map(({ id }) => id));
  const { lit: far, dark: near } = CLARITY[hour];
  const clarity = (id: number | null): number => (id !== null && lit.has(id) ? far : near);
  return [
    ...poses
      .filter((pose) => pose.isAlive && isOnFoot(pose, scenery) && (roster.get(pose.id)?.team ?? team) !== team)
      .map(({ id, feet, yaw, isCrouched, isProne }): Enemy => {
        const low = isProne ? HEIGHT.proneChest : HEIGHT.crouchedChest;
        const middle = above(feet, isCrouched ? low : HEIGHT.chest);
        const reach = (isProne ? REACH.prone : REACH.soldier) * clarity(id);
        const quarry = { key: `soldier ${id}`, middle, reach };
        return { quarry, yaw, model: null, isBeast: false };
      }),
    ...tanks
      .filter((tank) => tank.team !== null && tank.team !== team && tank.health > 0)
      .map((tank): Enemy => {
        const reach = REACH.tank * clarity(tank.driverId);
        const quarry = { key: `tank ${tank.id}`, middle: above(tank.place, HEIGHT.tank), reach };
        return { quarry, yaw: tank.yaw, model: tankModel(tank), isBeast: false };
      }),
    ...planes
      .filter((plane) => plane.team !== null && plane.team !== team && plane.health > 0)
      .map((plane): Enemy => {
        const reach = REACH.plane * clarity(plane.pilotId);
        const quarry = { key: `plane ${plane.id}`, middle: plane.place, reach };
        return { quarry, yaw: plane.yaw, model: planeModel(plane), isBeast: false };
      }),
    ...zombies.map(({ id, feet, yaw }): Enemy => {
      const quarry = { key: `beast ${id}`, middle: above(feet, HEIGHT.beast), reach: REACH.beast };
      return { quarry, yaw, model: null, isBeast: true };
    }),
  ];
}

/** The enemies that somebody of the team has in sight, or had a moment ago, and those whom a sniper has marked. */
export function seenEnemies(enemies: readonly Enemy[], { poses }: Scenery, lookout: Lookout, now: number): Blip[] {
  const marked = new Set(poses.filter(({ isMarked }) => isMarked).map(({ id }) => `soldier ${id}`));
  return enemies.flatMap(({ quarry: { key, middle }, yaw, model, isBeast }): Blip[] => {
    const known = marked.has(key) ? { middle, freshness: 1 } : lookout.whereabouts(key, now);
    return known === null
      ? []
      : [{ side: Side.enemy, name: null, place: known.middle, freshness: known.freshness, yaw, model, isBeast }];
  });
}

/** Everybody on the player's team but the player, and the vehicles that nobody sits in. */
export function friendsOf(scenery: Scenery, roster: Roster, self: Self): Blip[] {
  const { poses, tanks, planes } = scenery;
  const shown = { isBeast: false, freshness: 1 };
  const isFriendly = (id: number): boolean => id !== self.id && roster.get(id)?.team === self.team;
  const personAmong = (...ids: readonly (number | null)[]): Pick<Blip, "side" | "name"> => {
    const people = ids.map((id) => roster.get(id ?? -1)).filter((one) => one !== undefined && !one.isBot);
    const names = people.map((one) => one?.name).join(", ");
    return people.length === 0 ? { side: Side.friend, name: null } : { side: Side.person, name: names };
  };
  return [
    ...poses
      .filter((pose) => pose.isAlive && isFriendly(pose.id) && isOnFoot(pose, scenery))
      .map(({ id, feet, yaw }): Blip => ({ ...shown, ...personAmong(id), place: feet, yaw, model: null })),
    ...tanks
      .filter(({ team, health, driverId, gunnerId }) => {
        return health > 0 && (team === self.team || team === null) && driverId !== self.id && gunnerId !== self.id;
      })
      .map((tank): Blip => {
        const whose = tank.team === null ? NOBODY : personAmong(tank.driverId, tank.gunnerId);
        return { ...shown, ...whose, place: tank.place, yaw: tank.yaw, model: tankModel(tank) };
      }),
    ...planes
      .filter(({ team, health, pilotId }) => health > 0 && team === self.team && pilotId !== self.id)
      .map((plane): Blip => {
        return {
          ...shown,
          ...personAmong(plane.pilotId),
          place: plane.place,
          yaw: plane.yaw,
          model: planeModel(plane),
        };
      }),
  ];
}

/** The player, in their vehicle if they have one. Null for somebody who waits to come back. */
export function selfOn({ tanks, planes }: Scenery, self: Self): Blip | null {
  const shown = { side: Side.self, name: null, isBeast: false, freshness: 1 };
  const [tank, plane] = [tankOf(self.id, tanks), planeOf(self.id, planes)];
  if (!self.isAlive) {
    return null;
  }
  if (tank !== null) {
    return { ...shown, place: tank.place, yaw: tank.yaw, model: tankModel(tank) };
  }
  return plane === null
    ? { ...shown, place: self.eyes, yaw: self.yaw, model: null }
    : { ...shown, place: plane.place, yaw: plane.yaw, model: planeModel(plane) };
}

function isOnFoot({ id }: PlayerPose, { tanks, planes }: Scenery): boolean {
  return tankOf(id, tanks) === null && planeOf(id, planes) === null;
}

function above([x, y, z]: Position, metres: number): Position {
  return [x, y + metres, z];
}
