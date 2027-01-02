import type { Position } from "../movement/collision.ts";
import type { StrongholdKind } from "../strongholds.ts";
import type { Team } from "../team.ts";
import type { GunKind } from "../vehicles/fixed-gun.ts";
import type { PlaneKind } from "../vehicles/plane-kinds.ts";
import type { TankKind } from "../vehicles/tank-kinds.ts";
import type { GroundHeight, VoxelWorld } from "../world/voxel-world.ts";

/** In metres from the north-west corner of the world, or in blocks where that is said. */
export type FlatPlace = readonly [x: number, z: number];

/** A few places to start beside each other, and which way to look then: towards the battle. */
export type SpawnArea = { places: readonly FlatPlace[]; yaw: number };

/** Where a vehicle comes into the battle, an aircraft high above it, or where a fixed gun stands. `make` is the side that built it and starts with it. */
export type VehicleSite<Kind> = {
  kind: Kind;
  make: Team;
  place: Position;
  yaw: number;
};

/** The same before it is known how high the ground is there. */
export type VehicleStand<Kind> = Omit<VehicleSite<Kind>, "place"> & { at: FlatPlace };

/** One of the two teams that fight on a map. It has places for everyone in it. */
export type MapSide = { team: Team; spawns: readonly SpawnArea[] };

export const MapId = {
  stalingrad: 0,
  elGuettar: 1,
  berlin: 2,
  mortain: 3,
  prokhorovka: 4,
  trieste: 5,
  /** For tank football alone. */
  dudPark: 6,
} as const;
export type MapId = (typeof MapId)[keyof typeof MapId];

/** What grows around a map, and what the air is like. Under floodlights it is a summer whose nights are bright. */
export const Climate = { summer: 0, smoke: 1, desert: 2, winter: 3, floodlights: 4 } as const;
export type Climate = (typeof Climate)[keyof typeof Climate];

export type Stronghold = { kind: StrongholdKind; at: FlatPlace };

/** All that makes one map differ from another. */
export type GameMap = {
  id: MapId;
  name: string;
  climate: Climate;
  sides: readonly [west: MapSide, east: MapSide];
  /** The ground before anything was dug or built, also beyond the world of blocks. */
  ground: GroundHeight;
  build: (world: VoxelWorld) => void;
  tanks: readonly VehicleStand<TankKind>[];
  planes: readonly VehicleStand<PlaneKind>[];
  guns: readonly VehicleStand<GunKind>[];
  /** Places worth holding, all of which can be walked to. */
  hotspots: readonly FlatPlace[];
  /** The three places that a match can be fought for, from the west to the east. Each is one of the hotspots. */
  zones: readonly FlatPlace[];
  /** Where boxes of ammunition stand, for whoever comes by. */
  supplies: readonly FlatPlace[];
  /** Places on the outskirts that help the team that holds them. */
  strongholds: readonly Stronghold[];
  /** Light vehicles that stand about for whoever comes by. */
  cars: readonly VehicleStand<typeof TankKind.car>[];
  /** Where tanks have room to fight. */
  tankPosts: readonly FlatPlace[];
};
