import { heldFirearm, heldWeapon, type Soldier } from "@rookmarch/shared/combat/soldier";
import type { DoorSite, EngineSite } from "@rookmarch/shared/maps/game-map";
import type { Position } from "@rookmarch/shared/movement/collision";
import { CROUCHED, STANDING } from "@rookmarch/shared/movement/player";
import { type EngineState, EngineStatus } from "@rookmarch/shared/night/engines";
import type { GunPose, TankPose } from "@rookmarch/shared/protocol/poses";
import type { RosterEntry } from "@rookmarch/shared/protocol/server-message";
import { Team } from "@rookmarch/shared/team";
import { gunLook } from "@rookmarch/shared/vehicles/fixed-gun";
import { gunnerFeet } from "@rookmarch/shared/vehicles/turret";
import { BLOCK_METRES } from "@rookmarch/shared/world/dimensions";

import { doorSign, engineSign, STORE_NAMES } from "../hud/store-names.ts";
import type { ShownGun } from "../scene/guns/guns-view.ts";
import type { ShownSoldier } from "../scene/soldiers/soldiers-view.ts";
import type { ShownStore } from "../scene/stores/stores-view.ts";
import type { ShownTank } from "../scene/tanks/tanks-view.ts";
import type { Look } from "./follow-view.ts";
import { TagLook } from "./name-tags.ts";
import { planeOf, type Scenery, tankOf } from "./scenery.ts";

/** Names are written so far above heads and vehicles, and seen from so far away, in metres. */
const NAME_TAG = { aboveHead: 0.25, overTank: 3.3, overPlane: 2.6, visible: 60, visibleInTheAir: 450 } as const;
const STORE_SIGN = { above: 2.5, visible: 32 } as const;
const ENGINE_SIGN = { above: 2.8, visible: 24 } as const;
/** A door's name hangs in front of its planks, not above them, where a low roof would hide it. */
const DOOR_SIGN = { above: 2.6, visible: 26 } as const;

/** Signs have numbers below 0, as no player has. Those of stores come first. */
const FIRST_DOOR_ID = -100;
const FIRST_ENGINE_ID = -200;

export type Roster = ReadonlyMap<number, RosterEntry>;

/** The player at this computer: who they are and where they look. */
export type Viewer = { id: number; look: Look };

/** Everyone else who can be seen. Drivers and pilots are inside, and gunners look out of their hatch. */
export function shownSoldiers({ poses, tanks, planes, guns }: Scenery, roster: Roster): ShownSoldier[] {
  return poses.flatMap((pose): ShownSoldier[] => {
    const { id } = pose;
    const team = roster.get(id)?.team ?? Team.allies;
    const tank = tankOf(id, tanks);
    if (tank?.driverId === id || planeOf(id, planes) !== null) {
      return [];
    }
    if (tank !== null) {
      const stance = { ...pose, feet: gunnerFeet(tank), isCrouched: false, isAiming: true };
      return [{ pose: stance, team, weapon: null, isCarried: true }];
    }
    const gun = guns.find(({ gunnerId }) => gunnerId === id);
    if (gun !== undefined) {
      const stance = { ...pose, ...gunLook(gun, pose), isCrouched: false, isAiming: true };
      return [{ pose: stance, team, weapon: null, isCarried: false }];
    }
    return [{ pose, team, weapon: pose.weapon, isCarried: false }];
  });
}

/** The player at this computer on their feet, as others see them. `eyes` is where they see from. */
export function shownSelf(
  { body, arms }: Soldier,
  eyes: Position,
  { id, look }: Viewer,
  isAiming: boolean,
): ShownSoldier {
  const { isCrouched, isParachuting } = body;
  const weapon = heldWeapon(arms);
  const feet: Position = [eyes[0], eyes[1] - (isCrouched ? CROUCHED : STANDING).eyes, eyes[2]];
  const state = { isAlive: true, isReloading: heldFirearm(arms).reloadTicks > 0, isMarked: false, isDown: false };
  const pose = { id, feet, ...look, weapon, isCrouched, isAiming, isParachuting, ...state };
  return { pose, team: arms.outfit.team, weapon, isCarried: false };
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
    .map(({ id, feet: [x, y, z], isCrouched }) => {
      const above = (isCrouched ? CROUCHED : STANDING).height + NAME_TAG.aboveHead;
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

/** Where the name of each friend belongs. Enemies must be found without them. */
export function friendsNames(
  { tanks, planes }: Scenery,
  soldiers: readonly ShownSoldier[],
  { roster, viewerId, eyes }: { roster: Roster; viewerId: number; eyes: Position },
): Tagged[] {
  const { aboveHead, overTank, overPlane, visible, visibleInTheAir } = NAME_TAG;
  const team = roster.get(viewerId)?.team;
  const onFoot = soldiers
    .filter(({ pose }) => pose.isAlive)
    .map(({ pose: { id, feet, isCrouched } }) => {
      return { id, at: feet, above: (isCrouched ? CROUCHED : STANDING).height + aboveHead, metres: visible };
    });
  const driving = tanks.map(({ driverId, place }) => ({ id: driverId, at: place, above: overTank, metres: visible }));
  const flying = planes.map(({ pilotId, place }) => {
    return { id: pilotId, at: place, above: overPlane, metres: visibleInTheAir };
  });
  return [...onFoot, ...driving, ...flying].flatMap(({ id, at: [x, y, z], above, metres }) => {
    const friend = id === viewerId ? undefined : roster.get(id ?? -1);
    const isNear = Math.hypot(x - eyes[0], y - eyes[1], z - eyes[2]) < metres;
    return friend === undefined || friend.team !== team || !isNear
      ? []
      : [{ id: friend.id, name: friend.name, place: [x, y + above, z], look: TagLook.plain }];
  });
}
