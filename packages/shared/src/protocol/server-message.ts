import type { Beacon } from "../beacons.ts";
import { HAND_WEAPONS, Weapon } from "../combat/arsenal.ts";
import type { DroppedWeapon } from "../combat/dropped-weapons.ts";
import { type Loadout, TRADES, type Trade } from "../combat/loadouts.ts";
import { MOST_STRAIN } from "../football/ball.ts";
import type { FootballState, GoalNews } from "../football/football-state.ts";
import { MEDALS, type Medal, TITLES, type Title } from "../honours.ts";
import type { StandState } from "../last-stand/stand-state.ts";
import type { MapId } from "../maps/game-map.ts";
import { HOURS, type Hour } from "../maps/hour.ts";
import { MAP_IDS } from "../maps/maps.ts";
import { directionOf, lookAlong } from "../movement/angles.ts";
import type { Position } from "../movement/collision.ts";
import { MODES, type Mode } from "../rules.ts";
import type { Standings } from "../standings.ts";
import { TEAMS, Team } from "../team.ts";
import type { Actor } from "../vehicles/actor.ts";
import type { ArmourSide } from "../vehicles/armour.ts";
import type { Stock } from "../vehicles/arrival.ts";
import { PLANE_KINDS } from "../vehicles/plane-kinds.ts";
import { VehicleKind } from "../vehicles/seats.ts";
import { type Breakthrough, TANK_ORGANS, type TankOrgan } from "../vehicles/tank-insides.ts";
import { TANK_KINDS, type TankType } from "../vehicles/tank-kinds.ts";
import { planeModel, tankModel, type VehicleModel } from "../vehicles/vehicle-model.ts";
import type { Block, BlockPlace } from "../world/voxel-world.ts";
import type { ZoneState } from "../zones.ts";
import { ByteReader, MalformedPacketError } from "./byte-reader.ts";
import { ByteWriter } from "./byte-writer.ts";
import {
  BLOCK_BYTES,
  BLOCK_PLACE_BYTES,
  type ChunkChanges,
  chunkChangesBytes,
  readBlock,
  readBlockPlace,
  readChunkChanges,
  readChunkNumber,
  writeBlock,
  writeBlockPlace,
  writeChunkChanges,
} from "./chunk-changes.ts";
import {
  FALL_BYTES,
  type FallNews,
  readFall,
  readZombiePose,
  writeFall,
  writeZombiePose,
  ZOMBIE_POSE_BYTES,
  type ZombiePose,
} from "./horde-messages.ts";
import { readLoadout, writeLoadout } from "./loadout-bytes.ts";
import { MOST_ACTOR_BYTES, readActor, writeActor } from "./own-state.ts";
import {
  CRATE_POSE_BYTES,
  type CratePose,
  PLAYER_POSE_BYTES,
  type PlayerPose,
  readCratePose,
  readPlayerPose,
  readVehicles,
  type VehiclePoses,
  vehiclesBytes,
  writeCratePose,
  writePlayerPose,
  writeVehicles,
} from "./poses.ts";
import {
  memberAt,
  readAngle,
  readExact,
  readMember,
  readPlace,
  writeAngle,
  writeExact,
  writePlace,
} from "./quantities.ts";
import { type PlanNews, planBytes, readPlan, writePlan } from "./room-messages.ts";
import { readStandState, standStateBytes, writeStandState } from "./stand-messages.ts";

export const ServerMessageType = {
  welcome: 1,
  roster: 2,
  pong: 3,
  snapshot: 4,
  shot: 5,
  hit: 6,
  hurt: 7,
  kill: 8,
  spawn: 9,
  wreck: 10,
  burst: 11,
  chunkChanges: 12,
  chunkChecksum: 13,
  standings: 14,
  restart: 15,
  blocks: 16,
  nextMap: 17,
  horde: 18,
  fall: 19,
  plan: 21,
  stock: 22,
  zones: 23,
  crush: 24,
  strike: 25,
  medals: 26,
  strongholds: 27,
  droppedWeapons: 28,
  beacon: 29,
  stand: 30,
  football: 31,
  goal: 32,
} as const;
export type ServerMessageType = (typeof ServerMessageType)[keyof typeof ServerMessageType];

/** `trade` is that of what they carry from their next life on, if not now already. */
export type RosterEntry = { id: number; name: string; team: Team; trade: Trade; isBot: boolean };

/** What a player is told when they join: who they are, what they carry, and where they start. */
export type Welcome = {
  mode: Mode;
  map: MapId;
  hour: Hour;
  playerId: number;
  tick: number;
  team: Team;
  loadout: Loadout;
  feet: Position;
  yaw: number;
};

/** Someone else has fired. */
export type ShotNews = {
  tick: number;
  shooterId: number;
  weapon: Weapon;
  from: Position;
  yaw: number;
  pitch: number;
  /** Metres per second. */
  speed: number;
};

/** `armour` is any part of a tank or an aircraft. */
export const HitPart = { body: 0, head: 1, armour: 2 } as const;
export type HitPart = (typeof HitPart)[keyof typeof HitPart];

/**
 * The receiver has hit someone, or a vehicle. `isKill` is true for the last hit that either could take. Only the dead
 * tell how much `damage` it did.
 */
export type HitNews = { part: HitPart; isKill: boolean; damage?: number };

/** `downed` is an aircraft shot down with its pilot, and `crash` one that hit the ground by itself. The dead have `mauled` someone. */
export const KillMeans = {
  shot: 0,
  headshot: 1,
  blast: 2,
  crush: 3,
  downed: 4,
  crash: 5,
  blade: 6,
  fall: 7,
  mauled: 8,
} as const;
export type KillMeans = (typeof KillMeans)[keyof typeof KillMeans];

/** Stands in for the shooter of what leaves nobody's hand, as bombs do that somebody has called for. */
export const NO_SHOOTER = 0xff;

/** Stands for all the dead where someone is named who has killed. */
export const THE_DEAD = NO_SHOOTER;

/** `weapon` is what they were killed with, null for no weapon at all. */
export type KillNews = { killerId: number; victimId: number; means: KillMeans; weapon: Weapon | null };

/** A tank or an aircraft has been destroyed. */
export type WreckNews = { killerId: number; vehicleId: number; vehicle: VehicleModel; weapon: Weapon | null };

/**
 * A rocket, shell, bomb or grenade has burst. Every world breaks by this alone, so it is worked out from
 * `place` as it is sent.
 */
export type BurstNews = { tick: number; shooterId: number; weapon: Weapon; place: Position };

/** A tank has driven through these blocks. What falls because of that every world works out for itself. */
export type CrushNews = { tick: number; tankId: number; places: readonly BlockPlace[] };

/**
 * Where a shot of the receiver has hit a tank, and what it did inside. `place` and `way` are as seen from its hull.
 * `health` is what the tank has left.
 */
export type StrikeNews = Breakthrough & {
  tank: TankType;
  weapon: Weapon;
  side: ArmourSide;
  damage: number;
  health: number;
  isGlancing: boolean;
  organs: readonly TankOrgan[];
};

/** The bomb on the pitch at one tick. */
export type FootballNews = { tick: number } & FootballState;

/** The dead of a last stand at one tick. */
export type HordeNews = { tick: number; zombies: ZombiePose[] };

/** What a chunk's blocks add up to, right after everything that was sent before. */
export type ChunkChecksum = { chunk: number; checksum: number };

/** The match at one tick, as one player is told it. */
export type Snapshot = {
  tick: number;
  /** The last of the receiver's commands that `self` includes, 0 for none. */
  lastCommand: number;
  self: Actor;
  health: number;
  /** Ticks until the receiver may be back in the match. 0 while they live, and while it is theirs to ask for it. */
  respawnTicks: number;
  /** What is left of the plates from an armoury. */
  plates: number;
  others: PlayerPose[];
  /** All of them and the wrecks of tanks, the receiver's own too. */
  vehicles: VehiclePoses;
  crates: readonly CratePose[];
};

export type ServerMessage =
  | ({ type: typeof ServerMessageType.welcome } & Welcome)
  /** Everyone in the room, sent whenever someone joins, leaves or takes another loadout. */
  | { type: typeof ServerMessageType.roster; players: RosterEntry[] }
  | { type: typeof ServerMessageType.pong; sentAt: number; tick: number }
  | ({ type: typeof ServerMessageType.snapshot } & Snapshot)
  | ({ type: typeof ServerMessageType.shot } & ShotNews)
  | ({ type: typeof ServerMessageType.hit } & HitNews)
  /** The receiver was hit, by someone who fired from here. */
  | { type: typeof ServerMessageType.hurt; from: Position }
  | ({ type: typeof ServerMessageType.kill } & KillNews)
  | ({ type: typeof ServerMessageType.wreck } & WreckNews)
  | ({ type: typeof ServerMessageType.burst } & BurstNews)
  /** Sent to whoever joins later, or whose blocks differ. */
  | ({ type: typeof ServerMessageType.chunkChanges } & ChunkChanges)
  | ({ type: typeof ServerMessageType.chunkChecksum } & ChunkChecksum)
  /** Someone has built with these blocks, or taken them away. */
  | { type: typeof ServerMessageType.blocks; blocks: Block[] }
  | ({ type: typeof ServerMessageType.crush } & CrushNews)
  | ({ type: typeof ServerMessageType.strike } & StrikeNews)
  /** The receiver has earned these with one deed. */
  | { type: typeof ServerMessageType.medals; medals: Medal[] }
  /** Sent whenever it changes. The first word of a room to whoever has joined it. */
  | ({ type: typeof ServerMessageType.plan } & PlanNews)
  /** Sent whenever it changes, but not for every kill. */
  | ({ type: typeof ServerMessageType.standings } & Standings)
  /** All of the dead that are up, several times a second. */
  | ({ type: typeof ServerMessageType.horde } & HordeNews)
  | ({ type: typeof ServerMessageType.fall } & FallNews)
  /** Sent whenever it changes. */
  | ({ type: typeof ServerMessageType.stand } & StandState)
  /** The vehicles of the receiver's team. Sent whenever they change. */
  | { type: typeof ServerMessageType.stock; stocks: Stock[] }
  /** All zones of the map, in its order. Sent whenever one changes. */
  | { type: typeof ServerMessageType.zones; zones: ZoneState[] }
  /** The same for the strongholds. */
  | { type: typeof ServerMessageType.strongholds; strongholds: ZoneState[] }
  /** All weapons that lie on the ground. Sent whenever that changes. */
  | { type: typeof ServerMessageType.droppedWeapons; weapons: DroppedWeapon[] }
  /** Sent with every snapshot of a match of football. */
  | ({ type: typeof ServerMessageType.football } & FootballNews)
  | ({ type: typeof ServerMessageType.goal } & GoalNews)
  /** Somebody on the receiver's team points something out. */
  | ({ type: typeof ServerMessageType.beacon } & Beacon)
  /** The match is over, and the next one will be on this map. */
  | { type: typeof ServerMessageType.nextMap; map: MapId }
  /** The next match has begun, in a world that is whole again. */
  | { type: typeof ServerMessageType.restart; map: MapId; hour: Hour }
  /** The receiver is back in the match and looks towards `yaw`. */
  | { type: typeof ServerMessageType.spawn; yaw: number };

/** By their numbers, between which those of weapons that are gone stay free. */
const WEAPONS: ReadonlyMap<number, Weapon> = new Map(Object.values(Weapon).map((weapon) => [weapon, weapon]));
const HIT_PARTS: readonly HitPart[] = Object.values(HitPart);
const KILL_MEANS: readonly KillMeans[] = Object.values(KillMeans);
const VEHICLE_KINDS: readonly VehicleKind[] = Object.values(VehicleKind);

/** Speeds are told to a fiftieth of a metre per second. */
const SPEED_STEPS = 50;

const ARMOUR_SIDES: readonly ArmourSide[] = ["front", "side", "rear", "top"];

const SCORE_BYTES = 8;
const STOCK_BYTES = 9;
/** Stands for no weapon, and for no tick. */
const NO_WEAPON = 0xff;
const NEVER = 0xffff_ffff;
const NO_TITLE = 0xff;
const ZONE_BYTES = 3;
const DROPPED_BYTES = 9;
/** Stands for nobody. */
const NO_PLAYER = 0xff;
/** Stands for no flag. */
const NO_TEAM = 0xff;
/** A zone is held, and it is contested. */
const ZONE_BITS = { held: 1, contested: 2 } as const;
const SNAPSHOT_BYTES = 16 + MOST_ACTOR_BYTES;

export function encodeWelcome({
  mode,
  map,
  hour,
  playerId,
  tick,
  team,
  loadout,
  feet,
  yaw,
}: Welcome): Uint8Array<ArrayBuffer> {
  const writer = new ByteWriter(28).uint8(ServerMessageType.welcome).uint8(MODES.indexOf(mode));
  writer.uint8(map).uint8(hour).uint8(playerId).uint32(tick);
  writeLoadout(writer.uint8(team), loadout);
  writeExact(writer, feet);
  writeAngle(writer, yaw);
  return writer.finish();
}

export function encodePlan(news: PlanNews): Uint8Array<ArrayBuffer> {
  const writer = new ByteWriter(planBytes(news)).uint8(ServerMessageType.plan);
  writePlan(writer, news);
  return writer.finish();
}

export function encodeRoster(players: readonly RosterEntry[]): Uint8Array<ArrayBuffer> {
  const size = players.reduce((total, { name }) => total + 5 + name.length * 2, 2);
  const writer = new ByteWriter(size).uint8(ServerMessageType.roster).uint8(players.length);
  for (const { id, name, team, trade, isBot } of players) {
    writer
      .uint8(id)
      .uint8(team)
      .uint8(trade)
      .uint8(isBot ? 1 : 0)
      .text(name);
  }
  return writer.finish();
}

export function encodePong(sentAt: number, tick: number): Uint8Array<ArrayBuffer> {
  return new ByteWriter(9).uint8(ServerMessageType.pong).uint32(sentAt).uint32(tick).finish();
}

export function encodeSnapshot(snapshot: Snapshot): Uint8Array<ArrayBuffer> {
  const { tick, lastCommand, self, health, respawnTicks, plates, others, vehicles, crates } = snapshot;
  const posesBytes = others.length * PLAYER_POSE_BYTES + vehiclesBytes(vehicles) + crates.length * CRATE_POSE_BYTES;
  const size = SNAPSHOT_BYTES + posesBytes;
  const writer = new ByteWriter(size).uint8(ServerMessageType.snapshot).uint32(tick).uint32(lastCommand);
  writeActor(writer, self);
  writer.uint8(health).uint16(respawnTicks).uint8(plates).uint8(others.length);
  for (const pose of others) {
    writePlayerPose(writer, pose);
  }
  writeVehicles(writer, vehicles);
  writer.uint8(crates.length);
  for (const crate of crates) {
    writeCratePose(writer, crate);
  }
  return writer.finish();
}

export function encodeShot({ tick, shooterId, weapon, from, yaw, pitch, speed }: ShotNews): Uint8Array<ArrayBuffer> {
  const writer = new ByteWriter(19).uint8(ServerMessageType.shot).uint32(tick).uint8(shooterId).uint8(weapon);
  writePlace(writer, from);
  writeAngle(writer, yaw);
  writeAngle(writer, pitch);
  return writer.uint16(Math.round(speed * SPEED_STEPS)).finish();
}

const MOST_DAMAGE_TOLD = 0xffff;

export function encodeHit({ part, isKill, damage = 0 }: HitNews): Uint8Array<ArrayBuffer> {
  return new ByteWriter(5)
    .uint8(ServerMessageType.hit)
    .uint8(part)
    .uint8(isKill ? 1 : 0)
    .uint16(Math.min(MOST_DAMAGE_TOLD, Math.round(damage)))
    .finish();
}

export function encodeHurt(from: Position): Uint8Array<ArrayBuffer> {
  const writer = new ByteWriter(7).uint8(ServerMessageType.hurt);
  writePlace(writer, from);
  return writer.finish();
}

export function encodeKill({ killerId, victimId, means, weapon }: KillNews): Uint8Array<ArrayBuffer> {
  const writer = new ByteWriter(5).uint8(ServerMessageType.kill).uint8(killerId).uint8(victimId).uint8(means);
  return writer.uint8(weapon ?? NO_WEAPON).finish();
}

export function encodeWreck({ killerId, vehicleId, vehicle, weapon }: WreckNews): Uint8Array<ArrayBuffer> {
  const writer = new ByteWriter(7).uint8(ServerMessageType.wreck).uint8(killerId).uint8(vehicleId);
  writeModel(writer, vehicle);
  return writer.uint8(weapon ?? NO_WEAPON).finish();
}

export function encodeStock(stocks: readonly Stock[]): Uint8Array<ArrayBuffer> {
  const writer = new ByteWriter(2 + stocks.length * STOCK_BYTES).uint8(ServerMessageType.stock).uint8(stocks.length);
  for (const { model, ready, total, nextAt } of stocks) {
    writeModel(writer, model);
    writer
      .uint8(ready)
      .uint8(total)
      .uint32(nextAt ?? NEVER);
  }
  return writer.finish();
}

export function encodeZones(zones: readonly ZoneState[]): Uint8Array<ArrayBuffer> {
  return encodeFlags(ServerMessageType.zones, zones);
}

export function encodeStrongholds(strongholds: readonly ZoneState[]): Uint8Array<ArrayBuffer> {
  return encodeFlags(ServerMessageType.strongholds, strongholds);
}

export function encodeDroppedWeapons(weapons: readonly DroppedWeapon[]): Uint8Array<ArrayBuffer> {
  const writer = new ByteWriter(2 + weapons.length * DROPPED_BYTES);
  writer.uint8(ServerMessageType.droppedWeapons).uint8(weapons.length);
  for (const { weapon, place, yaw } of weapons) {
    writer.uint8(HAND_WEAPONS.indexOf(weapon));
    writePlace(writer, place);
    writeAngle(writer, yaw);
  }
  return writer.finish();
}

function readDropped(reader: ByteReader): DroppedWeapon {
  return { weapon: readMember(reader, HAND_WEAPONS), place: readPlace(reader), yaw: readAngle(reader) };
}

function encodeFlags(
  type: typeof ServerMessageType.zones | typeof ServerMessageType.strongholds,
  zones: readonly ZoneState[],
): Uint8Array<ArrayBuffer> {
  const writer = new ByteWriter(2 + zones.length * ZONE_BYTES).uint8(type).uint8(zones.length);
  for (const { flag, raised, isHeld, isContested } of zones) {
    writer
      .uint8(flag ?? NO_TEAM)
      .uint8(Math.round(raised * 0xff))
      .uint8((isHeld ? ZONE_BITS.held : 0) + (isContested ? ZONE_BITS.contested : 0));
  }
  return writer.finish();
}

export function encodeBurst({ tick, shooterId, weapon, place }: BurstNews): Uint8Array<ArrayBuffer> {
  const writer = new ByteWriter(13).uint8(ServerMessageType.burst).uint32(tick).uint8(shooterId).uint8(weapon);
  writePlace(writer, place);
  return writer.finish();
}

export function encodeChunkChanges(changes: ChunkChanges): Uint8Array<ArrayBuffer> {
  const writer = new ByteWriter(1 + chunkChangesBytes(changes)).uint8(ServerMessageType.chunkChanges);
  writeChunkChanges(writer, changes);
  return writer.finish();
}

export function encodeChunkChecksum({ chunk, checksum }: ChunkChecksum): Uint8Array<ArrayBuffer> {
  return new ByteWriter(7).uint8(ServerMessageType.chunkChecksum).uint16(chunk).uint32(checksum).finish();
}

export function encodeBlocks(blocks: readonly Block[]): Uint8Array<ArrayBuffer> {
  const writer = new ByteWriter(2 + blocks.length * BLOCK_BYTES).uint8(ServerMessageType.blocks).uint8(blocks.length);
  for (const block of blocks) {
    writeBlock(writer, block);
  }
  return writer.finish();
}

export function encodeCrush({ tick, tankId, places }: CrushNews): Uint8Array<ArrayBuffer> {
  const writer = new ByteWriter(8 + places.length * BLOCK_PLACE_BYTES).uint8(ServerMessageType.crush).uint32(tick);
  writer.uint8(tankId).uint16(places.length);
  for (const place of places) {
    writeBlockPlace(writer, place);
  }
  return writer.finish();
}

export function encodeStrike(news: StrikeNews): Uint8Array<ArrayBuffer> {
  const { tank, weapon, side, place, way, turretYaw, damage, health, isGlancing, organs } = news;
  const writer = new ByteWriter(23).uint8(ServerMessageType.strike).uint8(tank.kind).uint8(tank.make);
  writer.uint8(weapon).uint8(ARMOUR_SIDES.indexOf(side));
  writePlace(writer, place);
  const { yaw, pitch } = lookAlong(way);
  for (const angle of [yaw, pitch, turretYaw]) {
    writeAngle(writer, angle);
  }
  writer.uint16(Math.round(damage)).uint16(health);
  writer.uint8(isGlancing ? 1 : 0).uint8(organs.reduce((bits: number, organ) => bits | (1 << organ), 0));
  return writer.finish();
}

export function encodeMedals(medals: readonly Medal[]): Uint8Array<ArrayBuffer> {
  const writer = new ByteWriter(2 + medals.length).uint8(ServerMessageType.medals).uint8(medals.length);
  for (const medal of medals) {
    writer.uint8(medal);
  }
  return writer.finish();
}

export function encodeStandings({ isOver, endsAt, points, goal, scores }: Standings): Uint8Array<ArrayBuffer> {
  const writer = new ByteWriter(9 + TEAMS.length * 2 + scores.length * SCORE_BYTES)
    .uint8(ServerMessageType.standings)
    .uint8(isOver ? 1 : 0)
    .uint32(endsAt)
    .uint16(goal);
  for (const team of TEAMS) {
    writer.uint16(points[team]);
  }
  writer.uint8(scores.length);
  for (const { playerId, points: own, kills, deaths, title } of scores) {
    writer.uint8(playerId).uint16(own).uint16(kills).uint16(deaths);
    writer.uint8(title ?? NO_TITLE);
  }
  return writer.finish();
}

export function encodeBeacon({ playerId, place }: Beacon): Uint8Array<ArrayBuffer> {
  const writer = new ByteWriter(8).uint8(ServerMessageType.beacon).uint8(playerId);
  writePlace(writer, place);
  return writer.finish();
}

export function encodeFootball({ tick, ball, strain, nextAt }: FootballNews): Uint8Array<ArrayBuffer> {
  const writer = new ByteWriter(35).uint8(ServerMessageType.football).uint32(tick).uint32(nextAt);
  writer.uint8(Math.round((strain / MOST_STRAIN) * 0xff)).uint8(ball === null ? 0 : 1);
  if (ball !== null) {
    writeExact(writer, ball.place);
    writeExact(writer, ball.velocity);
  }
  return writer.finish();
}

export function encodeGoal({ team, scorerId, isOwnGoal }: GoalNews): Uint8Array<ArrayBuffer> {
  const writer = new ByteWriter(4).uint8(ServerMessageType.goal).uint8(team);
  return writer
    .uint8(scorerId ?? NO_PLAYER)
    .uint8(isOwnGoal ? 1 : 0)
    .finish();
}

export function encodeNextMap(map: MapId): Uint8Array<ArrayBuffer> {
  return new ByteWriter(2).uint8(ServerMessageType.nextMap).uint8(map).finish();
}

export function encodeRestart(map: MapId, hour: Hour): Uint8Array<ArrayBuffer> {
  return new ByteWriter(3).uint8(ServerMessageType.restart).uint8(map).uint8(hour).finish();
}

export function encodeHorde(tick: number, zombies: readonly ZombiePose[]): Uint8Array<ArrayBuffer> {
  const writer = new ByteWriter(6 + zombies.length * ZOMBIE_POSE_BYTES).uint8(ServerMessageType.horde).uint32(tick);
  writer.uint8(zombies.length);
  for (const zombie of zombies) {
    writeZombiePose(writer, zombie);
  }
  return writer.finish();
}

export function encodeFall(news: FallNews): Uint8Array<ArrayBuffer> {
  const writer = new ByteWriter(1 + FALL_BYTES).uint8(ServerMessageType.fall);
  writeFall(writer, news);
  return writer.finish();
}

export function encodeStand(state: StandState): Uint8Array<ArrayBuffer> {
  const writer = new ByteWriter(1 + standStateBytes(state)).uint8(ServerMessageType.stand);
  writeStandState(writer, state);
  return writer.finish();
}

export function encodeSpawn(yaw: number): Uint8Array<ArrayBuffer> {
  const writer = new ByteWriter(3).uint8(ServerMessageType.spawn);
  writeAngle(writer, yaw);
  return writer.finish();
}

/** Throws a MalformedPacketError for anything a server of this protocol would not send. */
export function decodeServerMessage(packet: Uint8Array): ServerMessage {
  const reader = new ByteReader(packet);
  const message = readServerMessage(reader);
  reader.end();
  return message;
}

function readServerMessage(reader: ByteReader): ServerMessage {
  const type = reader.uint8();
  switch (type) {
    case ServerMessageType.welcome:
      return {
        type,
        mode: memberAt(MODES, reader.uint8()),
        map: readMember(reader, MAP_IDS),
        hour: readMember(reader, HOURS),
        playerId: reader.uint8(),
        tick: reader.uint32(),
        team: readMember(reader, TEAMS),
        loadout: readLoadout(reader),
        feet: readExact(reader),
        yaw: readAngle(reader),
      };
    case ServerMessageType.roster:
      return {
        type,
        players: Array.from({ length: reader.uint8() }, () => ({
          id: reader.uint8(),
          team: readMember(reader, TEAMS),
          trade: readMember(reader, TRADES),
          isBot: reader.uint8() === 1,
          name: reader.text(),
        })),
      };
    case ServerMessageType.pong:
      return { type, sentAt: reader.uint32(), tick: reader.uint32() };
    case ServerMessageType.snapshot:
      return {
        type,
        tick: reader.uint32(),
        lastCommand: reader.uint32(),
        self: readActor(reader),
        health: reader.uint8(),
        respawnTicks: reader.uint16(),
        plates: reader.uint8(),
        others: Array.from({ length: reader.uint8() }, () => readPlayerPose(reader)),
        vehicles: readVehicles(reader),
        crates: Array.from({ length: reader.uint8() }, () => readCratePose(reader)),
      };
    case ServerMessageType.shot:
      return {
        type,
        tick: reader.uint32(),
        shooterId: reader.uint8(),
        weapon: readWeapon(reader),
        from: readPlace(reader),
        yaw: readAngle(reader),
        pitch: readAngle(reader),
        speed: reader.uint16() / SPEED_STEPS,
      };
    case ServerMessageType.hit:
      return { type, part: readMember(reader, HIT_PARTS), isKill: reader.uint8() === 1, damage: reader.uint16() };
    case ServerMessageType.hurt:
      return { type, from: readPlace(reader) };
    case ServerMessageType.kill:
      return {
        type,
        killerId: reader.uint8(),
        victimId: reader.uint8(),
        means: readMember(reader, KILL_MEANS),
        weapon: readWeaponIfAny(reader),
      };
    case ServerMessageType.wreck:
      return {
        type,
        killerId: reader.uint8(),
        vehicleId: reader.uint8(),
        vehicle: readModel(reader),
        weapon: readWeaponIfAny(reader),
      };
    case ServerMessageType.burst:
      return {
        type,
        tick: reader.uint32(),
        shooterId: reader.uint8(),
        weapon: readWeapon(reader),
        place: readPlace(reader),
      };
    case ServerMessageType.chunkChanges:
      return { type, ...readChunkChanges(reader) };
    case ServerMessageType.chunkChecksum:
      return { type, chunk: readChunkNumber(reader), checksum: reader.uint32() };
    case ServerMessageType.blocks:
      return { type, blocks: Array.from({ length: reader.uint8() }, () => readBlock(reader)) };
    case ServerMessageType.crush:
      return {
        type,
        tick: reader.uint32(),
        tankId: reader.uint8(),
        places: Array.from({ length: reader.uint16() }, () => readBlockPlace(reader)),
      };
    case ServerMessageType.strike:
      return { type, ...readStrike(reader) };
    case ServerMessageType.medals:
      return { type, medals: Array.from({ length: reader.uint8() }, () => readMember(reader, MEDALS)) };
    case ServerMessageType.standings:
      return { type, ...readStandings(reader) };
    case ServerMessageType.horde:
      return {
        type,
        tick: reader.uint32(),
        zombies: Array.from({ length: reader.uint8() }, () => readZombiePose(reader)),
      };
    case ServerMessageType.fall:
      return { type, ...readFall(reader) };
    case ServerMessageType.stand:
      return { type, ...readStandState(reader) };
    case ServerMessageType.stock:
      return { type, stocks: Array.from({ length: reader.uint8() }, () => readStock(reader)) };
    case ServerMessageType.zones:
      return { type, zones: Array.from({ length: reader.uint8() }, () => readZone(reader)) };
    case ServerMessageType.strongholds:
      return { type, strongholds: Array.from({ length: reader.uint8() }, () => readZone(reader)) };
    case ServerMessageType.droppedWeapons:
      return { type, weapons: Array.from({ length: reader.uint8() }, () => readDropped(reader)) };
    case ServerMessageType.beacon:
      return { type, playerId: reader.uint8(), place: readPlace(reader) };
    case ServerMessageType.football:
      return { type, ...readFootball(reader) };
    case ServerMessageType.goal:
      return { type, ...readGoal(reader) };
    case ServerMessageType.nextMap:
      return { type, map: readMember(reader, MAP_IDS) };
    case ServerMessageType.restart:
      return { type, map: readMember(reader, MAP_IDS), hour: readMember(reader, HOURS) };
    case ServerMessageType.plan:
      return { type, ...readPlan(reader) };
    case ServerMessageType.spawn:
      return { type, yaw: readAngle(reader) };
    default:
      throw new MalformedPacketError(`No server message has type ${type}.`);
  }
}

function readFootball(reader: ByteReader): FootballNews {
  const [tick, nextAt] = [reader.uint32(), reader.uint32()];
  const strain = (reader.uint8() / 0xff) * MOST_STRAIN;
  const ball = reader.uint8() === 1 ? { place: readExact(reader), velocity: readExact(reader) } : null;
  return { tick, ball, strain, nextAt };
}

function readGoal(reader: ByteReader): GoalNews {
  const [team, scorerId] = [readMember(reader, TEAMS), reader.uint8()];
  return { team, scorerId: scorerId === NO_PLAYER ? null : scorerId, isOwnGoal: reader.uint8() === 1 };
}

function readClock(reader: ByteReader): Pick<Standings, "isOver" | "endsAt" | "goal"> {
  return { isOver: reader.uint8() === 1, endsAt: reader.uint32(), goal: reader.uint16() };
}

function readStandings(reader: ByteReader): Standings {
  return {
    ...readClock(reader),
    points: { [Team.allies]: reader.uint16(), [Team.axis]: reader.uint16(), [Team.comintern]: reader.uint16() },
    scores: Array.from({ length: reader.uint8() }, () => ({
      playerId: reader.uint8(),
      points: reader.uint16(),
      kills: reader.uint16(),
      deaths: reader.uint16(),
      title: readTitle(reader),
    })),
  };
}

function readTitle(reader: ByteReader): Title | null {
  const title = reader.uint8();
  return title === NO_TITLE ? null : memberAt(TITLES, title);
}

function readStrike(reader: ByteReader): StrikeNews {
  const tank = { kind: readMember(reader, TANK_KINDS), make: readMember(reader, TEAMS) };
  const [weapon, side] = [readWeapon(reader), readMember(reader, ARMOUR_SIDES)];
  const [place, way] = [readPlace(reader), directionOf(readAngle(reader), readAngle(reader))];
  const turretYaw = readAngle(reader);
  const [damage, health] = [reader.uint16(), reader.uint16()];
  const [isGlancing, organs] = [reader.uint8() === 1, reader.uint8()];
  const isHit = (organ: TankOrgan): boolean => (organs & (1 << organ)) !== 0;
  return { tank, weapon, side, place, way, turretYaw, damage, health, isGlancing, organs: TANK_ORGANS.filter(isHit) };
}

function readZone(reader: ByteReader): ZoneState {
  const [flag, raised, bits] = [reader.uint8(), reader.uint8() / 0xff, reader.uint8()];
  return {
    flag: flag === NO_TEAM ? null : memberAt(TEAMS, flag),
    raised,
    isHeld: bits % ZONE_BITS.contested === ZONE_BITS.held,
    isContested: bits >= ZONE_BITS.contested,
  };
}

function readStock(reader: ByteReader): Stock {
  const stock = { model: readModel(reader), ready: reader.uint8(), total: reader.uint8() };
  const nextAt = reader.uint32();
  return { ...stock, nextAt: nextAt === NEVER ? null : nextAt };
}

function readWeapon(reader: ByteReader): Weapon {
  const weapon = readWeaponIfAny(reader);
  if (weapon === null) {
    throw new MalformedPacketError("Something was fired without a weapon.");
  }
  return weapon;
}

function readWeaponIfAny(reader: ByteReader): Weapon | null {
  const number = reader.uint8();
  const weapon = number === NO_WEAPON ? null : WEAPONS.get(number);
  if (weapon === undefined) {
    throw new MalformedPacketError(`No weapon has the number ${number}.`);
  }
  return weapon;
}

function writeModel(writer: ByteWriter, { type, kind, make }: VehicleModel): void {
  writer.uint8(type).uint8(kind).uint8(make);
}

function readModel(reader: ByteReader): VehicleModel {
  const type = readMember(reader, VEHICLE_KINDS);
  switch (type) {
    case VehicleKind.tank:
      return tankModel({ kind: readMember(reader, TANK_KINDS), make: readMember(reader, TEAMS) });
    case VehicleKind.plane:
      return planeModel({ kind: readMember(reader, PLANE_KINDS), make: readMember(reader, TEAMS) });
  }
}
