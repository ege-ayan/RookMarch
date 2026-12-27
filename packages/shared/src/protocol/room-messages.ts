import { KITS } from "../combat/kits.ts";
import { MAP_IDS } from "../maps/maps.ts";
import {
  type BotPlan,
  DIFFICULTIES,
  type RoomMember,
  type RoomPlan,
  type RoomSettings,
  SIDES,
  type Side,
} from "../room-plan.ts";
import { Mode } from "../rules.ts";
import type { ByteReader } from "./byte-reader.ts";
import type { ByteWriter } from "./byte-writer.ts";
import { memberAt, readMember } from "./quantities.ts";

export const OrderType = {
  settle: 0,
  addBot: 1,
  changeBot: 2,
  remove: 3,
  move: 4,
  start: 5,
  gather: 6,
} as const;
export type OrderType = (typeof OrderType)[keyof typeof OrderType];
const ORDER_TYPES: readonly OrderType[] = Object.values(OrderType);

/** What someone wants to change about their room. Only the host may do most of it. */
export type RoomOrder =
  | { order: typeof OrderType.settle; settings: RoomSettings }
  | { order: typeof OrderType.addBot; bot: BotPlan }
  | { order: typeof OrderType.changeBot; id: number; bot: BotPlan }
  /** Takes out a bot, or sends a person away. */
  | { order: typeof OrderType.remove; id: number }
  /** Whoever sends this wants to play on that side. */
  | { order: typeof OrderType.move; side: Side }
  | { order: typeof OrderType.start }
  /** Ends the match, and brings everyone back to where it was prepared. */
  | { order: typeof OrderType.gather };

export const MOST_ORDER_BYTES = 8;

/** Stands for no map, no kit, no host, and for a person where a bot has its difficulty. */
const NONE = 0xff;

const PLAN_BYTES = 10;
const MEMBER_BYTES = 5;

export function writeOrder(writer: ByteWriter, order: RoomOrder): void {
  writer.uint8(order.order);
  switch (order.order) {
    case OrderType.settle:
      writeSettings(writer, order.settings);
      break;
    case OrderType.addBot:
      writeBot(writer, order.bot);
      break;
    case OrderType.changeBot:
      writeBot(writer.uint8(order.id), order.bot);
      break;
    case OrderType.remove:
      writer.uint8(order.id);
      break;
    case OrderType.move:
      writer.uint8(order.side);
      break;
    case OrderType.start:
    case OrderType.gather:
      break;
  }
}

export function readOrder(reader: ByteReader): RoomOrder {
  const order = readMember(reader, ORDER_TYPES);
  switch (order) {
    case OrderType.settle:
      return { order, settings: readSettings(reader) };
    case OrderType.addBot:
      return { order, bot: readBot(reader) };
    case OrderType.changeBot:
      return { order, id: reader.uint8(), bot: readBot(reader) };
    case OrderType.remove:
      return { order, id: reader.uint8() };
    case OrderType.move:
      return { order, side: readMember(reader, SIDES) };
    case OrderType.start:
    case OrderType.gather:
      return { order };
  }
}

/** A room as one of its people is told of it. */
export type PlanNews = RoomPlan & {
  /** Which of the members the receiver is. */
  selfId: number;
};

/** Together with the type of the message. */
export function planBytes({ members }: RoomPlan): number {
  return members.reduce((total, { name }) => total + MEMBER_BYTES + (name ?? "").length * 2, PLAN_BYTES);
}

export function writePlan(writer: ByteWriter, news: PlanNews): void {
  const { selfId, hostId, isPlaying, settings, firstMap, members } = news;
  writer
    .uint8(selfId)
    .uint8(hostId ?? NONE)
    .uint8(isPlaying ? 1 : 0);
  writeSettings(writer, settings);
  writer.uint8(firstMap).uint8(members.length);
  for (const { id, side, kit, name, difficulty } of members) {
    writer
      .uint8(id)
      .uint8(side)
      .uint8(kit ?? NONE)
      .uint8(difficulty ?? NONE)
      .text(name ?? "");
  }
}

export function readPlan(reader: ByteReader): PlanNews {
  const [selfId, hostId] = [reader.uint8(), reader.uint8()];
  return {
    selfId,
    hostId: hostId === NONE ? null : hostId,
    isPlaying: reader.uint8() === 1,
    settings: readSettings(reader),
    firstMap: readMember(reader, MAP_IDS),
    members: Array.from({ length: reader.uint8() }, () => readRoomMember(reader)),
  };
}

function writeSettings(writer: ByteWriter, { mode, map, hasFriendlyFire, isOpen }: RoomSettings): void {
  writer
    .uint8(mode === Mode.night ? 1 : 0)
    .uint8(map ?? NONE)
    .uint8(hasFriendlyFire ? 1 : 0)
    .uint8(isOpen ? 1 : 0);
}

function readSettings(reader: ByteReader): RoomSettings {
  return {
    mode: reader.uint8() === 1 ? Mode.night : Mode.battle,
    map: readOptional(reader, MAP_IDS),
    hasFriendlyFire: reader.uint8() === 1,
    isOpen: reader.uint8() === 1,
  };
}

function writeBot(writer: ByteWriter, { side, kit, difficulty }: BotPlan): void {
  writer
    .uint8(side)
    .uint8(kit ?? NONE)
    .uint8(difficulty);
}

function readBot(reader: ByteReader): BotPlan {
  return {
    side: readMember(reader, SIDES),
    kit: readOptional(reader, KITS),
    difficulty: readMember(reader, DIFFICULTIES),
  };
}

function readRoomMember(reader: ByteReader): RoomMember {
  const [id, side] = [reader.uint8(), readMember(reader, SIDES)];
  const kit = reader.uint8();
  const difficulty = readOptional(reader, DIFFICULTIES);
  const name = reader.text();
  return difficulty === null
    ? { id, side, kit: memberAt(KITS, kit), name, difficulty }
    : { id, side, kit: optional(KITS, kit), name: null, difficulty };
}

function readOptional<Member>(reader: ByteReader, members: readonly Member[]): Member | null {
  return optional(members, reader.uint8());
}

/** One of a fixed set of values, or null for none of them. */
function optional<Member>(members: readonly Member[], index: number): Member | null {
  return index === NONE ? null : memberAt(members, index);
}
