import { Weapon } from "@rookmarch/shared/combat/arsenal";
import type { DroppedWeapon } from "@rookmarch/shared/combat/dropped-weapons";
import { heldFirearm, type Soldier, shownWeapon } from "@rookmarch/shared/combat/soldier";
import type { Position } from "@rookmarch/shared/movement/collision";
import { leanToRight } from "@rookmarch/shared/movement/leaning";
import { sizeOf } from "@rookmarch/shared/movement/player";
import { isSwimming } from "@rookmarch/shared/movement/swimming";
import { CrateKind, type CratePose, type GunPose, type TankPose } from "@rookmarch/shared/protocol/poses";
import type { RosterEntry } from "@rookmarch/shared/protocol/server-message";
import { Team } from "@rookmarch/shared/team";
import { gunLook } from "@rookmarch/shared/vehicles/fixed-gun";
import { driverFeet, gunnerFeet } from "@rookmarch/shared/vehicles/turret";

import { WEAPON_NAMES } from "../hud/weapon-names.ts";
import { crewMount } from "../scene/guns/gun-rig.ts";
import type { ShownGun } from "../scene/guns/guns-view.ts";
import type { ShownSoldier } from "../scene/soldiers/soldiers-view.ts";
import { carried, driverMount, gunnerMount } from "../scene/tanks/crew-holds.ts";
import type { Sway } from "../scene/tanks/suspension.ts";
import type { TankSprings } from "../scene/tanks/tank-springs.ts";
import type { ShownTank } from "../scene/tanks/tanks-view.ts";
import type { Look } from "./follow-view.ts";
import { TagLook } from "./name-tags.ts";
import { planeOf, type Scenery, tankOf } from "./scenery.ts";

/** Names are written so far above heads and vehicles, and seen from so far away, in metres. */
const NAME_TAG = { aboveHead: 0.25, overTank: 3.3, overPlane: 2.6, visible: 60, visibleInTheAir: 450 } as const;
const SUPPLY_SIGN = { above: 1.3, nearest: 3, visible: 70, most: 2 } as const;
/** Only the nearest have one, as many can lie where many have died. */
const DROPPED_SIGN = { above: 0.35, visible: 9, most: 3 } as const;

/** Signs have numbers below 0, as no player has. */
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
