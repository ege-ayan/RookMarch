import type { Position } from "@rookmarch/shared/movement/collision";
import { CROUCHED, STANDING } from "@rookmarch/shared/movement/player";
import type { GunPose, TankPose } from "@rookmarch/shared/protocol/poses";
import type { RosterEntry } from "@rookmarch/shared/protocol/server-message";
import { Team } from "@rookmarch/shared/team";
import { gunLook } from "@rookmarch/shared/vehicles/fixed-gun";
import { gunnerFeet } from "@rookmarch/shared/vehicles/turret";

import { STORE_NAMES } from "../hud/store-names.ts";
import type { ShownGun } from "../scene/guns/guns-view.ts";
import type { ShownSoldier } from "../scene/soldiers/soldiers-view.ts";
import type { ShownStore } from "../scene/stores/stores-view.ts";
import type { ShownTank } from "../scene/tanks/tanks-view.ts";
import type { Look } from "./follow-view.ts";
import { planeOf, type Scenery, tankOf } from "./scenery.ts";

/** Names are written so far above heads and vehicles, and seen from so far away, in metres. */
const NAME_TAG = { aboveHead: 0.25, overTank: 3.3, overPlane: 2.6, visible: 60, visibleInTheAir: 450 } as const;
const STORE_SIGN = { above: 2.5, visible: 32 } as const;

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
      return [{ pose: { ...pose, feet: gunnerFeet(tank), isCrouched: false, isAiming: true }, team, weapon: null }];
    }
    const gun = guns.find(({ gunnerId }) => gunnerId === id);
    if (gun !== undefined) {
      return [{ pose: { ...pose, ...gunLook(gun, pose), isCrouched: false, isAiming: true }, team, weapon: null }];
    }
    return [{ pose, team, weapon: pose.weapon }];
  });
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

/** A name over someone, or only a sign over an enemy. */
export type Tagged = { id: number; name: string; place: Position; isEnemy: boolean };

/** Where the sign over each enemy belongs whom a sniper has marked. */
export function marksOnEnemies({ poses, tanks, planes }: Scenery): Tagged[] {
  return poses
    .filter(({ id, isMarked, isAlive }) => {
      return isMarked && isAlive && tankOf(id, tanks) === null && planeOf(id, planes) === null;
    })
    .map(({ id, feet: [x, y, z], isCrouched }) => {
      const above = (isCrouched ? CROUCHED : STANDING).height + NAME_TAG.aboveHead;
      return { id, name: "", place: [x, y + above, z], isEnemy: true };
    });
}

/** What each store that is near enough sells, over its roof. */
export function storeSigns(stores: readonly ShownStore[], eyes: Position): Tagged[] {
  return stores.flatMap(({ kind, place: [x, y, z] }, index) => {
    const isNear = Math.hypot(x - eyes[0], z - eyes[2]) < STORE_SIGN.visible;
    const place: Position = [x, y + STORE_SIGN.above, z];
    // No player has a number below 0.
    return isNear ? [{ id: -1 - index, name: STORE_NAMES[kind], place, isEnemy: false }] : [];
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
      : [{ id: friend.id, name: friend.name, place: [x, y + above, z], isEnemy: false }];
  });
}
