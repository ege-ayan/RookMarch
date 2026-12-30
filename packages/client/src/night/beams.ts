import { firstObstacle } from "@rookmarch/shared/maps/landscape";
import { directionOf } from "@rookmarch/shared/movement/angles";
import type { Position } from "@rookmarch/shared/movement/collision";
import { CROUCHED, STANDING } from "@rookmarch/shared/movement/player";
import type { PlanePose, PlayerPose } from "@rookmarch/shared/protocol/poses";
import { plus, turnedOut } from "@rookmarch/shared/vehicles/attitude";
import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";
import { Color } from "three";

import type { Scenery } from "../play/scenery.ts";
import { cockpitPlan } from "../scene/cockpits/cockpit-plans.ts";
import { headlampsOf, planeLamps } from "../scene/headlamps.ts";
import type { Beam, Light } from "../scene/night/night-light.ts";
import { PLANE_VOXEL_METRES } from "../scene/planes/plane-parts.ts";
import type { TankSprings } from "../scene/tanks/tank-springs.ts";

type Look = Pick<Beam, "metres" | "spread" | "color">;

const HEADLAMP: Look = { metres: 90, spread: 0.46, color: new Color("#ffdca0").multiplyScalar(1.7) };
const LANDING_LIGHT: Look = { metres: 170, spread: 0.24, color: new Color("#fff2d6").multiplyScalar(2) };
const TORCH: Look = { metres: 34, spread: 0.34, color: new Color("#ffe6b4").multiplyScalar(1.2) };
/** They only show where an aircraft is, and light up nothing. */
const WING_LIGHT = { metres: 2, spread: 0.4 } as const;
const PORT = new Color("#ff3a2c");
const STARBOARD = new Color("#3cff6a");
/** A torch is held a little lower than the eyes, and to the right of them. */
const HAND = { below: 0.35, aside: 0.25, ahead: 0.35 } as const;

/** A small lamp over the panel, so that a pilot finds the switches. Nobody else sees it. */
const COCKPIT_LAMP = {
  metres: 1.5,
  below: 0.02,
  ahead: 0.2,
  color: new Color("#ff8a4c").multiplyScalar(0.34),
} as const;

/** Whose lamps are lit, and which of them the player at this computer steers. */
type Bearers = Pick<Scenery, "poses" | "tanks" | "planes"> & {
  self: { id: number; isLit: boolean };
  springs: TankSprings;
};

/** Every lamp and torch that is lit, those of the player first and then the nearest to these eyes. */
export function beamsOf(world: VoxelWorld, eyes: Position, { poses, tanks, planes, self, springs }: Bearers): Beam[] {
  const lit = new Set(poses.filter(({ isLit, isAlive }) => isLit && isAlive).map(({ id }) => id));
  const isLitBy = (id: number | null): boolean => (id === self.id ? self.isLit : id !== null && lit.has(id));
  const seated = new Set([
    ...tanks.flatMap(({ driverId, gunnerId }) => [driverId, gunnerId]),
    ...planes.map(({ pilotId }) => pilotId),
  ]);
  const beams = [
    ...tanks
      .filter(({ driverId, health }) => health > 0 && isLitBy(driverId))
      .map((tank) => {
        return { ...HEADLAMP, ...headlampsOf(tank, springs.of(tank.id)), isOwn: tank.driverId === self.id };
      }),
    ...planes
      .filter(({ pilotId, health }) => health > 0 && isLitBy(pilotId))
      .flatMap((plane) => {
        const { left, right, lamps, towards } = planeLamps(plane);
        const isOwn = plane.pilotId === self.id;
        const wingLight = { ...WING_LIGHT, towards, isOwn };
        return [
          { ...LANDING_LIGHT, lamps, towards, isOwn },
          { ...wingLight, lamps: [left], color: PORT },
          { ...wingLight, lamps: [right], color: STARBOARD },
        ];
      }),
    ...poses
      .filter(({ id, isDown }) => lit.has(id) && !isDown && !seated.has(id))
      .map((pose) => ({ ...TORCH, ...torchOf(pose), isOwn: false })),
  ];
  const away = ([lamp]: readonly Position[]): number => {
    const [x, y, z] = lamp ?? eyes;
    return Math.hypot(x - eyes[0], y - eyes[1], z - eyes[2]);
  };
  return beams
    .map((beam) => ({ ...beam, freeMetres: freeMetres(world, beam) }))
    .toSorted((one, other) => Number(other.isOwn) - Number(one.isOwn) || away(one.lamps) - away(other.lamps));
}

/** The lamp in the cockpit of an aircraft. */
export function cockpitLamp(plane: Pick<PlanePose, "kind" | "make" | "place" | "yaw" | "pitch" | "roll">): Light {
  const { metres, below, ahead, color } = COCKPIT_LAMP;
  const [x, y, z] = cockpitPlan(plane).eyes;
  const at: Position = [x * PLANE_VOXEL_METRES, y * PLANE_VOXEL_METRES - below, z * PLANE_VOXEL_METRES - ahead];
  return { place: plus(plane.place, turnedOut(plane, at)), metres, color };
}

function torchOf({ feet: [x, y, z], yaw, pitch, isCrouched }: PlayerPose): Pick<Beam, "lamps" | "towards"> {
  const towards = directionOf(yaw, pitch);
  const { below, aside, ahead } = HAND;
  const height = (isCrouched ? CROUCHED : STANDING).eyes - below;
  const [right, back] = [Math.cos(yaw) * aside, -Math.sin(yaw) * aside];
  const lamp: Position = [x + right + towards[0] * ahead, y + height, z + back + towards[2] * ahead];
  return { lamps: [lamp], towards };
}

/** How far the middle of a beam gets. What is behind a wall is not lit up through it. */
function freeMetres(world: VoxelWorld, { lamps: [from], towards, metres }: Omit<Beam, "freeMetres">): number {
  if (from === undefined) {
    return 0;
  }
  const to: Position = [from[0] + towards[0] * metres, from[1] + towards[1] * metres, from[2] + towards[2] * metres];
  return (firstObstacle(world, from, to)?.share ?? 1) * metres;
}
