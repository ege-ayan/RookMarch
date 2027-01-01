import { Weapon } from "@rookmarch/shared/combat/arsenal";
import type { DroppedWeapon } from "@rookmarch/shared/combat/dropped-weapons";
import { heldFirearm, type Soldier, shownWeapon } from "@rookmarch/shared/combat/soldier";
import type { DoorSite, EngineSite } from "@rookmarch/shared/maps/game-map";
import type { Position } from "@rookmarch/shared/movement/collision";
import { leanToRight } from "@rookmarch/shared/movement/leaning";
import { sizeOf } from "@rookmarch/shared/movement/player";
import { isSwimming } from "@rookmarch/shared/movement/swimming";
import { type EngineState, EngineStatus } from "@rookmarch/shared/night/engines";
import { ZombieAction, ZombieKind } from "@rookmarch/shared/night/zombie-kinds";
import type { ZombiePose } from "@rookmarch/shared/protocol/night-messages";
import { CrateKind, type CratePose, type GunPose, type TankPose } from "@rookmarch/shared/protocol/poses";
import type { RosterEntry } from "@rookmarch/shared/protocol/server-message";
import { Team } from "@rookmarch/shared/team";
import { gunLook } from "@rookmarch/shared/vehicles/fixed-gun";
import { driverFeet, gunnerFeet } from "@rookmarch/shared/vehicles/turret";
import { BLOCK_METRES } from "@rookmarch/shared/world/dimensions";
import { firstBlock } from "@rookmarch/shared/world/raycast";
import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";

import { doorSign, engineSign, STORE_NAMES } from "../hud/store-names.ts";
import { WEAPON_NAMES } from "../hud/weapon-names.ts";
import { crewMount } from "../scene/guns/gun-rig.ts";
import type { ShownGun } from "../scene/guns/guns-view.ts";
import type { ShownSoldier } from "../scene/soldiers/soldiers-view.ts";
import type { ShownStore } from "../scene/stores/stores-view.ts";
import { carried, driverMount, gunnerMount } from "../scene/tanks/crew-holds.ts";
import type { Sway } from "../scene/tanks/suspension.ts";
import type { TankSprings } from "../scene/tanks/tank-springs.ts";
import type { ShownTank } from "../scene/tanks/tanks-view.ts";
import type { Look } from "./follow-view.ts";
import { TagLook } from "./name-tags.ts";
import { planeOf, type Scenery, tankOf } from "./scenery.ts";

/** Names are written so far above heads and vehicles, and seen from so far away, in metres. */
const NAME_TAG = { aboveHead: 0.25, overTank: 3.3, overPlane: 2.6, visible: 60, visibleInTheAir: 450 } as const;
const STORE_SIGN = { above: 2.5, visible: 14 } as const;
const ENGINE_SIGN = { above: 2.6, visible: 12 } as const;
const SUPPLY_SIGN = { above: 1.3, nearest: 3, visible: 70, most: 2 } as const;
/** Only the nearest have one, as many can lie where many have died. */
const DROPPED_SIGN = { above: 0.35, visible: 9, most: 3 } as const;
/** A door's name hangs in front of its planks, not above them, where a low roof would hide it. */
const DOOR_SIGN = { above: 1.7, visible: 12 } as const;

/** Signs have numbers below 0, as no player has. Those of stores come first. */
const FIRST_DOOR_ID = -100;
const FIRST_ENGINE_ID = -200;
const FIRST_IMPOSTOR_ID = -10_000;
/** The name of somebody who lies on the ground. */
const ABOVE_THE_FALLEN = 0.9;
const FIRST_SUPPLY_ID = -300;
const FIRST_DROPPED_ID = -400;

export type Roster = ReadonlyMap<number, RosterEntry>;

/** The player at this computer: who they are and where they look. */
export type Viewer = { id: number; team: Team; look: Look };

/** Somebody who only sits there. */
const SEATED = {
  ...{ weapon: Weapon.garand, lean: 0, pitch: 0, isAlive: true, isAiming: false, isClimbing: false },
  ...{ isCrouched: false, isProne: false },
  ...{ isReloading: false, isParachuting: false, isMarked: false, isDown: false, isLit: false, isSwimming: false },
} as const;

/** Whoever drives in the open, with their hands on the wheel. Null for the driver of a tank, who is shut in. */
export function shownDriver(id: number, tank: TankPose, team: Team, sway: Sway): ShownSoldier | null {
  const feet = driverFeet(tank);
  if (feet === null) {
    return null;
  }
  return {
    pose: { ...SEATED, id, feet: carried(feet, tank, sway), yaw: tank.yaw },
    team,
    weapon: null,
    mount: driverMount(tank, sway),
    isCarried: true,
  };
}

/** Everyone else who can be seen. Drivers of tanks and pilots are inside, and gunners look out of their hatch. */
export function shownSoldiers(
  { poses, tanks, planes, guns }: Scenery,
  roster: Roster,
  { springs, areWeaponsDropped }: { springs: TankSprings; areWeaponsDropped: boolean },
): ShownSoldier[] {
  return poses.flatMap((pose): ShownSoldier[] => {
    const { id } = pose;
    const team = roster.get(id)?.team ?? Team.allies;
    const tank = tankOf(id, tanks);
    if (planeOf(id, planes) !== null) {
      return [];
    }
    if (tank?.driverId === id) {
      const driver = shownDriver(id, tank, team, springs.of(tank.id));
      return driver === null ? [] : [driver];
    }
    if (tank !== null) {
      const sway = springs.of(tank.id);
      const feet = carried(gunnerFeet(tank), tank, sway);
      const stance = { ...pose, feet, isCrouched: false, isProne: false, isAiming: true };
      return [{ pose: stance, team, weapon: null, mount: gunnerMount(tank, pose, sway), isCarried: true }];
    }
    const gun = guns.find(({ gunnerId }) => gunnerId === id);
    if (gun !== undefined) {
      const look = gunLook(gun, pose);
      const stance = { ...pose, ...look, isCrouched: false, isProne: false, isAiming: true };
      return [{ pose: stance, team, weapon: null, mount: crewMount(gun, look), isCarried: false }];
    }
    const hasDropped = areWeaponsDropped && !pose.isAlive;
    return [{ pose, team, weapon: hasDropped ? null : pose.weapon, mount: null, isCarried: false }];
  });
}

/** The player at this computer on their feet, as others see them. `eyes` is where they see from. */
export function shownSelf(
  { body, arms }: Soldier,
  eyes: Position,
  { id, team, look }: Viewer,
  isAiming: boolean,
): ShownSoldier {
  const { isCrouched, isProne, isParachuting } = body;
  const weapon = shownWeapon(arms);
  const [x, z] = body.lean;
  const feet: Position = [eyes[0] - x, eyes[1] - sizeOf(body).eyes, eyes[2] - z];
  const lean = leanToRight(body.lean, look.yaw);
  const state = {
    isAlive: true,
    isReloading: heldFirearm(arms).reloadTicks > 0,
    isMarked: false,
    isDown: false,
    isLit: false,
  };
  const stance = {
    isCrouched,
    isProne,
    isAiming,
    isParachuting,
    isClimbing: body.climbTicks > 0,
    isSwimming: isSwimming(body),
  };
  const pose = { id, feet, ...look, lean, weapon, ...stance, ...state };
  return { pose, team, weapon, mount: null, isCarried: false };
}

/** All tanks, but for `hiddenId`, through whose sight the player looks. */
export function shownTanks(scenery: Scenery, viewer: Viewer, hiddenId: number | null): ShownTank[] {
  return scenery.tanks
    .filter(({ id }) => id !== hiddenId)
    .map((pose) => ({ pose, gunner: lookOfGunner(pose, scenery, viewer) }));
}

export function shownGuns(scenery: Scenery, viewer: Viewer): ShownGun[] {
  return scenery.guns.map((pose) => {
    const look = lookOfGunner(pose, scenery, viewer);
    return { pose, gunner: look === null ? null : gunLook(pose, look) };
  });
}

function lookOfGunner(
  { gunnerId }: Pick<TankPose | GunPose, "gunnerId">,
  { poses }: Scenery,
  viewer: Viewer,
): Look | null {
  return gunnerId === viewer.id ? viewer.look : (poses.find(({ id }) => id === gunnerId) ?? null);
}

/** Something written over the picture at a place in the world. */
export type Tagged = { id: number; name: string; place: Position; look: TagLook };

/** Where the sign over each enemy belongs whom a sniper has marked. */
export function marksOnEnemies({ poses, tanks, planes }: Scenery): Tagged[] {
  return poses
    .filter(({ id, isMarked, isAlive }) => {
      return isMarked && isAlive && tankOf(id, tanks) === null && planeOf(id, planes) === null;
    })
    .map(({ id, feet: [x, y, z], ...posture }) => {
      const above = sizeOf(posture).height + NAME_TAG.aboveHead;
      return { id, name: "", place: [x, y + above, z], look: TagLook.marked };
    });
}

/** What each store that is near enough sells, over its roof. */
export function storeSigns(stores: readonly ShownStore[], eyes: Position): Tagged[] {
  return stores.flatMap(({ kind, place: [x, y, z] }, index) => {
    const isNear = Math.hypot(x - eyes[0], z - eyes[2]) < STORE_SIGN.visible;
    const place: Position = [x, y + STORE_SIGN.above, z];
    return isNear ? [{ id: -1 - index, name: STORE_NAMES[kind], place, look: TagLook.plain }] : [];
  });
}

/** A sign hangs in front of what it is about, and this near to it nothing is in its way, in metres. */
const CLOSE_TO_SIGN = 1.3;

/** Only what somebody could read from there. */
export function withinSight(world: VoxelWorld, eyes: Position, signs: readonly Tagged[]): Tagged[] {
  return signs.filter(({ place }) => {
    const away = Math.hypot(place[0] - eyes[0], place[1] - eyes[1], place[2] - eyes[2]);
    const hit = firstBlock(world, eyes, place);
    return hit === null || (1 - hit.share) * away < CLOSE_TO_SIGN;
  });
}

/** Where the nearest boxes stand that are of use to a team. */
export function supplySigns(crates: readonly CratePose[], team: Team, eyes: Position): Tagged[] {
  const { above, nearest, visible, most } = SUPPLY_SIGN;
  return crates
    .filter((crate) => crate.team === team && crate.kind !== CrateKind.mine)
    .map(({ kind, place }) => ({ kind, place, metres: Math.hypot(place[0] - eyes[0], place[2] - eyes[2]) }))
    .filter(({ metres }) => metres > nearest && metres < visible)
    .toSorted((one, other) => one.metres - other.metres)
    .slice(0, most)
    .map(({ kind, place: [x, y, z], metres }, index) => {
      const name = `${kind === CrateKind.medicine ? "Medicine" : "Ammunition"} ${Math.round(metres)} m`;
      return { id: FIRST_SUPPLY_ID - index, name, place: [x, y + above, z], look: TagLook.supply };
    });
}

/** What the nearest weapons on the ground are called. */
export function droppedSigns(weapons: readonly DroppedWeapon[], eyes: Position): Tagged[] {
  const { above, visible, most } = DROPPED_SIGN;
  return weapons
    .map(({ weapon, place }) => ({ weapon, place, metres: Math.hypot(place[0] - eyes[0], place[2] - eyes[2]) }))
    .filter(({ metres }) => metres < visible)
    .toSorted((one, other) => one.metres - other.metres)
    .slice(0, most)
    .map(({ weapon, place: [x, y, z] }, index) => {
      const place: Position = [x, y + above, z];
      return { id: FIRST_DROPPED_ID - index, name: WEAPON_NAMES[weapon], place, look: TagLook.supply };
    });
}

/** What each engine that is near enough is called, and how it stands with it. */
export function engineSigns(
  engines: readonly (Pick<EngineSite, "name"> & { place: Position })[],
  states: readonly EngineState[],
  { eyes, secondsUntil }: { eyes: Position; secondsUntil: (tick: number) => number },
): Tagged[] {
  return engines.flatMap(({ name, place: [x, y, z] }, index) => {
    const { status, until } = states[index] ?? { status: EngineStatus.dead, until: 0 };
    const isNear = Math.hypot(x - eyes[0], z - eyes[2]) < ENGINE_SIGN.visible;
    const place: Position = [x, y + ENGINE_SIGN.above, z];
    const sign = engineSign(name, status, until === 0 ? 0 : secondsUntil(until));
    return isNear ? [{ id: FIRST_ENGINE_ID - index, name: sign, place, look: TagLook.plain }] : [];
  });
}

/** The name of each closed door that is near enough, and what is missing for it. */
export function doorSigns(doors: readonly DoorSite[], missing: readonly number[], eyes: Position): Tagged[] {
  return doors.flatMap(({ name, at: [x, z], box }, index) => {
    const points = missing[index] ?? 0;
    const isNear = Math.hypot(x - eyes[0], z - eyes[2]) < DOOR_SIGN.visible;
    const place: Position = [x, box.from[1] * BLOCK_METRES + DOOR_SIGN.above, z];
    return isNear && points > 0
      ? [{ id: FIRST_DOOR_ID - index, name: doorSign(name, points), place, look: TagLook.plain }]
      : [];
  });
}

/**
 * Where the name of each friend belongs. Those of people are seen from everywhere, with the way to them, and those of
 * bots only from nearby. Enemies must be found without them.
 */
export function friendsNames(
  { tanks, planes }: Scenery,
  soldiers: readonly ShownSoldier[],
  { roster, viewerId, eyes }: { roster: Roster; viewerId: number; eyes: Position },
): Tagged[] {
  const { aboveHead, overTank, overPlane, visible, visibleInTheAir } = NAME_TAG;
  const team = roster.get(viewerId)?.team;
  const onFoot = soldiers
    .filter(({ pose }) => pose.isAlive)
    .map(({ pose: { id, feet, ...posture } }) => {
      return { id, at: feet, above: sizeOf(posture).height + aboveHead, metres: visible };
    });
  // Whoever drives in the open is among the soldiers.
  const driving = tanks
    .filter((tank) => driverFeet(tank) === null)
    .map(({ driverId, place }) => ({ id: driverId, at: place, above: overTank, metres: visible }));
  const flying = planes.map(({ pilotId, place }) => {
    return { id: pilotId, at: place, above: overPlane, metres: visibleInTheAir };
  });
  return [...onFoot, ...driving, ...flying].flatMap(({ id, at: [x, y, z], above, metres }): Tagged[] => {
    const friend = id === viewerId ? undefined : roster.get(id ?? -1);
    if (friend === undefined || friend.team !== team) {
      return [];
    }
    const away = Math.hypot(x - eyes[0], y - eyes[1], z - eyes[2]);
    const place: Position = [x, y + above, z];
    if (!friend.isBot) {
      const name = away < NAME_TAG.visible ? friend.name : `${friend.name} ${Math.round(away)} m`;
      return [{ id: friend.id, name, place, look: TagLook.person }];
    }
    return away < metres ? [{ id: friend.id, name: friend.name, place, look: TagLook.plain }] : [];
  });
}

/** One of the dead lies there under the name of a friend. To somebody without friends it goes by their own. */
export function impostorNames(
  zombies: readonly ZombiePose[],
  { roster, viewerId, eyes }: { roster: Roster; viewerId: number; eyes: Position },
): Tagged[] {
  const people = Array.from(roster.values()).filter(({ isBot }) => !isBot);
  const friends = people.filter(({ id }) => id !== viewerId);
  const names = (friends.length > 0 ? friends : people).map(({ name }) => name);
  return zombies
    .filter(({ kind, action }) => kind === ZombieKind.impostor && action === ZombieAction.plead)
    .flatMap(({ id, feet: [x, y, z] }): Tagged[] => {
      const name = names[id % names.length];
      const away = Math.hypot(x - eyes[0], y - eyes[1], z - eyes[2]);
      const place: Position = [x, y + ABOVE_THE_FALLEN, z];
      return name !== undefined && away < NAME_TAG.visible
        ? [{ id: FIRST_IMPOSTOR_ID - id, name, place, look: TagLook.person }]
        : [];
    });
}
