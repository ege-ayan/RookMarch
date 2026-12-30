import type { Position } from "../movement/collision.ts";
import type { EngineKind } from "../night/engines.ts";
import type { StoreKind } from "../night/stores.ts";
import type { StrongholdKind } from "../strongholds.ts";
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
  /** Where the dead come in. */
  breaches: readonly Breach[];
  /** Where people spend what they earn. */
  stores: readonly StoreSite[];
  /** What keeps them out of the rest of the map until they pay for it together. */
  doors: readonly DoorSite[];
  /** What else there is to pay for that does something. */
  engines: readonly EngineSite[];
  /** The house in which all of it happens, if it is one. */
  house?: House;
};

/** Something with several floors. A map of it has to leave out what lies above somebody, or it would show a roof. */
export type House = {
  area: Area;
  /** How high the ceiling of each floor is, in metres, from the lowest one up. */
  ceilings: readonly number[];
};

export const BreachKind = {
  /** They climb over the sill. */
  window: 0,
  /** They dig themselves out of snow or soil. */
  ground: 1,
  /** They fall through the ceiling. */
  ceiling: 2,
  /** They come out of the fire. */
  chimney: 3,
  /** The doors open, and it is not empty. */
  lift: 4,
  /** One of the drawers of the Office of Night Work. */
  drawer: 5,
} as const;
export type BreachKind = (typeof BreachKind)[keyof typeof BreachKind];

/** Where one of the dead comes in, and which way it looks then. */
export type Breach = { kind: BreachKind; feet: Position; yaw: number };

/** How high something stands, in metres, where there is more than one floor. Without it, on the lowest. */
type OnFloor = { level?: number };

/** A store and which way its front looks. */
export type StoreSite = OnFloor & { kind: StoreKind; at: FlatPlace; yaw: number };

/** A door that somebody can pay for from both sides. It is gone for the rest of the night then. */
export type DoorSite = OnFloor & {
  name: string;
  /** For four people. Fewer pay a quarter each. */
  price: number;
  /** Its middle. */
  at: FlatPlace;
  /** Everything in here goes away with it. */
  box: BlockBox;
};

/** Something that works for whoever pays for it. */
export type EngineSite = OnFloor & {
  kind: EngineKind;
  name: string;
  /** Where one pays, and which way its front looks. */
  at: FlatPlace;
  yaw: number;
  /** Where it does what it does, in metres. Nothing for what works everywhere, or for whoever pays. */
  reach?: { from: Position; to: Position };
  /** Where a lift goes to. */
  exit?: Position;
};

/** A few places to start beside each other, and which way to look then: towards the battle. */
export type SpawnArea = OnFloor & { places: readonly FlatPlace[]; yaw: number };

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
  hotelMorgenruh: 6,
} as const;
export type MapId = (typeof MapId)[keyof typeof MapId];

/** What grows around a map, and what the air is like. */
export const Climate = { summer: 0, smoke: 1, desert: 2, winter: 3 } as const;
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
  /** Null for a map without a night. */
  night: NightPlan | null;
};
