import { firstObstacle } from "@rookmarch/shared/maps/landscape";
import { directionOf } from "@rookmarch/shared/movement/angles";
import type { Position } from "@rookmarch/shared/movement/collision";
import { sizeOf } from "@rookmarch/shared/movement/player";
import type { PlanePose, PlayerPose } from "@rookmarch/shared/protocol/poses";
import { plus, turnedOut } from "@rookmarch/shared/vehicles/attitude";
import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";
import { Color } from "three";

import type { Scenery } from "../play/scenery.ts";
import { cockpitPlan } from "../scene/cockpits/cockpit-plans.ts";
import { headlampsOf, landingLightOf, markersOf } from "../scene/headlamps.ts";
import type { Beam, Light, Marker } from "../scene/night/night-light.ts";
import { PLANE_VOXEL_METRES } from "../scene/planes/plane-parts.ts";
import type { TankSprings } from "../scene/tanks/tank-springs.ts";

type Look = Pick<Beam, "metres" | "spread" | "color" | "glass">;

const HEADLAMP: Look = { metres: 90, spread: 0.46, color: new Color("#ffdca0").multiplyScalar(1.7), glass: 0.1 };
const LANDING_LIGHT: Look = { metres: 170, spread: 0.24, color: new Color("#fff2d6").multiplyScalar(2), glass: 0.11 };
const TORCH: Look = { metres: 36, spread: 0.45, color: new Color("#ffe6b4").multiplyScalar(1.4), glass: 0.03 };
/** On the chest of whoever has no hand free for their torch, in metres from the eyes. */
const CHEST = { below: 0.35, ahead: 0.25 } as const;
/** How much of the way to a wall a torch gets that would stick into it. */
const SHORT_OF_WALL = 0.8;

/** A small lamp over the panel, so that a pilot finds the switches. Nobody else sees it. */
const COCKPIT_LAMP = {
  metres: 1.5,
  below: 0.02,
  ahead: 0.2,
  color: new Color("#ff8a4c").multiplyScalar(0.34),
} as const;

/** Where somebody holds their torch, and where they look with which eyes. */
type HeldTorch = { lamp: Position; eyes: Position; yaw: number; pitch: number };

/** What a torch sheds on the hands and the weapon behind it. Only its bearer is near enough to see that. */
const SPILL = { metres: 2.2, color: new Color("#ffe6b4").multiplyScalar(0.55) } as const;

/** Whose lamps are lit, and what the player at this computer does with theirs. */
export type Bearers = Pick<Scenery, "poses" | "tanks" | "planes"> & {
  /** Without a `torch` for whoever has none in their hands that burns. */
  self: { id: number; isLit: boolean; torch: HeldTorch | null };
  springs: TankSprings;
  /** Where the torch of somebody is seen, in metres from their feet, or null. */
  torchOf: (id: number) => Position | null;
};

/** Whether the lamps are lit of what somebody steers. */
function lighting({ poses, self }: Pick<Bearers, "poses" | "self">): (id: number | null) => boolean {
  const lit = new Set(poses.filter(({ isLit, isAlive }) => isLit && isAlive).map(({ id }) => id));
  return (id) => (id === self.id ? self.isLit : id !== null && lit.has(id));
}

/** Every lamp and torch that is lit, those of the player first and then the nearest to these eyes. */
export function beamsOf(world: VoxelWorld, eyes: Position, bearers: Bearers): Beam[] {
  const { poses, tanks, planes, self, springs, torchOf } = bearers;
  const isLitBy = lighting(bearers);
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
        const light = landingLightOf(plane);
        return light === null ? [] : [{ ...LANDING_LIGHT, ...light, isOwn: plane.pilotId === self.id }];
      }),
    ...poses
      .filter(({ id, isDown }) => id !== self.id && isLitBy(id) && !isDown && !seated.has(id))
      .map((pose) => ({ ...TORCH, ...torchBeam(world, heldBy(pose, torchOf(pose.id))), isOwn: false })),
    ...(self.torch === null ? [] : [{ ...TORCH, ...torchBeam(world, self.torch), isOwn: true }]),
  ];
  const away = ([lamp]: readonly Position[]): number => {
    const [x, y, z] = lamp ?? eyes;
    return Math.hypot(x - eyes[0], y - eyes[1], z - eyes[2]);
  };
  return beams
    .map((beam) => ({ ...beam, freeMetres: freeMetres(world, beam) }))
    .toSorted((one, other) => Number(other.isOwn) - Number(one.isOwn) || away(one.lamps) - away(other.lamps));
}

/** The small lights on every aircraft whose lamps are lit. */
export function planeMarkers(bearers: Pick<Bearers, "poses" | "planes" | "self">): Marker[] {
  const isLitBy = lighting(bearers);
  return bearers.planes.filter(({ pilotId, health }) => health > 0 && isLitBy(pilotId)).flatMap(markersOf);
}

/** What the torch of the player sheds on their own hands. */
export function spillOf({ lamp }: HeldTorch): Light {
  return { place: lamp, ...SPILL };
}

/** The lamp in the cockpit of an aircraft. */
export function cockpitLamp(plane: Pick<PlanePose, "kind" | "make" | "place" | "yaw" | "pitch" | "roll">): Light {
  const { metres, below, ahead, color } = COCKPIT_LAMP;
  const [x, y, z] = cockpitPlan(plane).eyes;
  const at: Position = [x * PLANE_VOXEL_METRES, y * PLANE_VOXEL_METRES - below, z * PLANE_VOXEL_METRES - ahead];
  return { place: plus(plane.place, turnedOut(plane, at)), metres, color };
}

function heldBy({ feet: [x, y, z], yaw, pitch, ...posture }: PlayerPose, torch: Position | null): HeldTorch {
  const eyes: Position = [x, y + sizeOf(posture).eyes, z];
  const { below, ahead } = CHEST;
  const lamp =
    torch === null ? plus(eyes, turnedOut({ yaw, pitch: 0, roll: 0 }, [0, -below, -ahead])) : plus([x, y, z], torch);
  return { lamp, eyes, yaw, pitch };
}

/** It shines where its bearer looks. A weapon may stick into a wall, but nobody lights up what is behind it. */
function torchBeam(world: VoxelWorld, { lamp, eyes, yaw, pitch }: HeldTorch): Pick<Beam, "lamps" | "towards"> {
  const share = firstObstacle(world, eyes, lamp)?.share;
  const reached = share === undefined ? 1 : share * SHORT_OF_WALL;
  const between = (axis: 0 | 1 | 2): number => eyes[axis] + (lamp[axis] - eyes[axis]) * reached;
  return { lamps: [[between(0), between(1), between(2)]], towards: directionOf(yaw, pitch) };
}

/** How far the middle of a beam gets. What is behind a wall is not lit up through it. */
function freeMetres(world: VoxelWorld, { lamps: [from], towards, metres }: Omit<Beam, "freeMetres">): number {
  if (from === undefined) {
    return 0;
  }
  const to: Position = [from[0] + towards[0] * metres, from[1] + towards[1] * metres, from[2] + towards[2] * metres];
  return (firstObstacle(world, from, to)?.share ?? 1) * metres;
}
