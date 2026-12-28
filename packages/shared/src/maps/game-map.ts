import type { Position } from "../movement/collision.ts";
import type { EngineKind } from "../night/engines.ts";
import type { StoreKind } from "../night/stores.ts";
import type { Team } from "../team.ts";
import type { GunKind } from "../vehicles/fixed-gun.ts";
import type { PlaneKind } from "../vehicles/plane-kinds.ts";
import type { TankKind } from "../vehicles/tank-kinds.ts";
import type { BlockBox, GroundHeight, VoxelWorld } from "../world/voxel-world.ts";

/** In metres from the north-west corner of the world, or in blocks where that is said. */
export type FlatPlace = readonly [x: number, z: number];

/** A part of the world in whole metres. */
export type Area = { x: number; z: number; width: number; depth: number };

/** How a map is played against the dead. */
export type NightPlan = {
  /** What they can walk on. */
  area: Area;
  /** Where the people start. */
  start: SpawnArea;
  /** Where people spend what they earn. */
  stores: readonly StoreSite[];
  /** What keeps them out of the rest of the map until they pay for it together. */
  doors: readonly DoorSite[];
  /** What else there is to pay for that does something. */
  engines: readonly EngineSite[];
};

/** A store and which way its front looks. */
export type StoreSite = { kind: StoreKind; at: FlatPlace; yaw: number };

/** A door that somebody can pay for from both sides. It is gone for the rest of the night then. */
export type DoorSite = {
  name: string;
  /** For four people. Fewer pay a quarter each. */
  price: number;
  /** Its middle. */
  at: FlatPlace;
  /** Everything in here goes away with it. */
  box: BlockBox;
};

/** Something that works for whoever pays for it. */
export type EngineSite = {
  kind: EngineKind;
  name: string;
  /** Where one pays, and which way its front looks. */
  at: FlatPlace;
  yaw: number;
  /** How high that is, in metres, for what does not stand on the ground. */
  level?: number;
  /** Where it does what it does, in metres. Nothing for what works everywhere, or for whoever pays. */
  reach?: { from: Position; to: Position };
  /** Where a cart goes to. */
  exit?: Position;
};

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
  crossroads: 0,
  stalingrad: 1,
  elGuettar: 2,
  berlin: 3,
  mortain: 4,
  prokhorovka: 5,
  trieste: 6,
  vauclairMill: 7,
  hollenfels: 8,
  saltgrave: 9,
} as const;
export type MapId = (typeof MapId)[keyof typeof MapId];

/** What grows around a map, and what the air is like. */
export const Climate = { summer: 0, smoke: 1, desert: 2, winter: 3 } as const;
export type Climate = (typeof Climate)[keyof typeof Climate];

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
  /** Where tanks have room to fight. */
  tankPosts: readonly FlatPlace[];
  /** Null for a map without a night. */
  night: NightPlan | null;
};
