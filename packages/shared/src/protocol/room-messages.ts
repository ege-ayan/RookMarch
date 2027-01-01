import { TRADES } from "../combat/loadouts.ts";
import { HOURS } from "../maps/hour.ts";
import { MAP_IDS } from "../maps/maps.ts";
import { ACTS } from "../night/waves.ts";
import {
  type BotPlan,
  DIFFICULTIES,
  MATCH_MINUTES,
  type RoomMember,
  type RoomPlan,
  type RoomSettings,
  SIDES,
  type Side,
  WINNING_GOALS,
  WINNING_POINTS,
} from "../room-plan.ts";
import { MODES } from "../rules.ts";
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
  vote: 7,
} as const;
export type OrderType = (typeof OrderType)[keyof typeof OrderType];
const ORDER_TYPES: readonly OrderType[] = Object.values(OrderType);

/**
 * What someone wants to change about their room. Only the host may do most of it. A change names nothing
 * but what is new, or two quick ones would undo each other.
 */
export type RoomOrder =
  | { order: typeof OrderType.settle; settings: Partial<RoomSettings> }
  | { order: typeof OrderType.addBot; bot: BotPlan }
  | { order: typeof OrderType.changeBot; id: number; bot: Partial<BotPlan> }
  /** Takes out a bot, or sends a person away. */
  | { order: typeof OrderType.remove; id: number }
  /** Whoever sends this wants to play on that side. */
  | { order: typeof OrderType.move; side: Side }
  | { order: typeof OrderType.start }
  /** Ends the match, and brings everyone back to where it was prepared. */
  | { order: typeof OrderType.gather }
  /** Where there is no host: wants a person gone, and nobody else any more. Null takes that back. */
  | { order: typeof OrderType.vote; id: number | null };

export const MOST_ORDER_BYTES = 11;

/** Stands for no map, no trade, no host, and for a person where a bot has its difficulty. */
const NONE = 0xff;
const LENGTHS: readonly number[] = MATCH_MINUTES;
const GOALS: readonly number[] = [...WINNING_POINTS, ...WINNING_GOALS];
/** Stands for whatever a change leaves as it is. */
const SAME = 0xfe;

const PLAN_BYTES = 16;
const MEMBER_BYTES = 6;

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
    case OrderType.vote:
      writer.uint8(order.id ?? NONE);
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
      return { order, settings: readSettingsChange(reader) };
    case OrderType.addBot:
      return { order, bot: readBot(reader) };
    case OrderType.changeBot:
      return { order, id: reader.uint8(), bot: readBotChange(reader) };
    case OrderType.remove:
      return { order, id: reader.uint8() };
    case OrderType.move:
      return { order, side: readMember(reader, SIDES) };
    case OrderType.vote: {
      const id = reader.uint8();
      return { order, id: id === NONE ? null : id };
    }
    case OrderType.start:
    case OrderType.gather:
      return { order };
  }
}

/** A room as one of its people is told of it. */
export type PlanNews = RoomPlan & {
  /** Which of the members the receiver is. */
  selfId: number;
  /** Whom the receiver wants gone. */
  votedId: number | null;
};

/** Together with the type of the message. */
export function planBytes({ members }: RoomPlan): number {
  return members.reduce((total, { name }) => total + MEMBER_BYTES + (name ?? "").length * 2, PLAN_BYTES);
}

export function writePlan(writer: ByteWriter, news: PlanNews): void {
  const { selfId, votedId, hostId, isPlaying, settings, firstMap, firstHour, members } = news;
  writer
    .uint8(selfId)
    .uint8(votedId ?? NONE)
    .uint8(hostId ?? NONE)
    .uint8(isPlaying ? 1 : 0);
  writeSettings(writer, settings);
  writer.uint8(firstMap).uint8(firstHour).uint8(members.length);
  for (const member of members) {
    writer
      .uint8(member.id)
      .uint8(member.side)
      .uint8(member.trade ?? NONE)
      .uint8(member.difficulty ?? NONE)
      .uint8(member.name === null ? 0 : member.votes)
      .text(member.name ?? "");
  }
}

export function readPlan(reader: ByteReader): PlanNews {
  const [selfId, votedId, hostId] = [reader.uint8(), reader.uint8(), reader.uint8()];
  return {
    selfId,
    votedId: votedId === NONE ? null : votedId,
    hostId: hostId === NONE ? null : hostId,
    isPlaying: reader.uint8() === 1,
    settings: readSettings(reader),
    firstMap: readMember(reader, MAP_IDS),
    firstHour: readMember(reader, HOURS),
    members: Array.from({ length: reader.uint8() }, () => readRoomMember(reader)),
  };
}

function writeSettings(writer: ByteWriter, settings: Partial<RoomSettings>): void {
  const { mode, map, hour, nightAct, matchMinutes, pointsToWin, hasFriendlyFire, isOpen } = settings;
  writer
    .uint8(mode === undefined ? SAME : MODES.indexOf(mode))
    .uint8(map === undefined ? SAME : (map ?? NONE))
    .uint8(hour === undefined ? SAME : (hour ?? NONE))
    .uint8(nightAct === undefined ? SAME : ACTS.indexOf(nightAct))
    .uint8(matchMinutes === undefined ? SAME : LENGTHS.indexOf(matchMinutes))
    .uint8(pointsToWin === undefined ? SAME : GOALS.indexOf(pointsToWin))
    .uint8(Number(hasFriendlyFire ?? SAME))
    .uint8(Number(isOpen ?? SAME));
}

function readSettings(reader: ByteReader): RoomSettings {
  return {
    mode: memberAt(MODES, reader.uint8()),
    map: readOptional(reader, MAP_IDS),
    hour: readOptional(reader, HOURS),
    nightAct: readMember(reader, ACTS),
    matchMinutes: memberAt(LENGTHS, reader.uint8()),
    pointsToWin: memberAt(GOALS, reader.uint8()),
    hasFriendlyFire: reader.uint8() === 1,
    isOpen: reader.uint8() === 1,
  };
}

function readSettingsChange(reader: ByteReader): Partial<RoomSettings> {
  const [mode, map, hour, nightAct] = [reader.uint8(), reader.uint8(), reader.uint8(), reader.uint8()];
  const [matchMinutes, pointsToWin] = [reader.uint8(), reader.uint8()];
  const [hasFriendlyFire, isOpen] = [reader.uint8(), reader.uint8()];
  return {
    ...(mode === SAME ? {} : { mode: memberAt(MODES, mode) }),
    ...(map === SAME ? {} : { map: optional(MAP_IDS, map) }),
    ...(hour === SAME ? {} : { hour: optional(HOURS, hour) }),
    ...(nightAct === SAME ? {} : { nightAct: memberAt(ACTS, nightAct) }),
    ...(matchMinutes === SAME ? {} : { matchMinutes: memberAt(LENGTHS, matchMinutes) }),
    ...(pointsToWin === SAME ? {} : { pointsToWin: memberAt(GOALS, pointsToWin) }),
    ...(hasFriendlyFire === SAME ? {} : { hasFriendlyFire: hasFriendlyFire === 1 }),
    ...(isOpen === SAME ? {} : { isOpen: isOpen === 1 }),
  };
}

function writeBot(writer: ByteWriter, { side, trade, difficulty }: Partial<BotPlan>): void {
  writer
    .uint8(side ?? SAME)
    .uint8(trade === undefined ? SAME : (trade ?? NONE))
    .uint8(difficulty ?? SAME);
}

function readBotChange(reader: ByteReader): Partial<BotPlan> {
  const [side, trade, difficulty] = [reader.uint8(), reader.uint8(), reader.uint8()];
  return {
    ...(side === SAME ? {} : { side: memberAt(SIDES, side) }),
    ...(trade === SAME ? {} : { trade: optional(TRADES, trade) }),
    ...(difficulty === SAME ? {} : { difficulty: memberAt(DIFFICULTIES, difficulty) }),
  };
}

function readBot(reader: ByteReader): BotPlan {
  return {
    side: readMember(reader, SIDES),
    trade: readOptional(reader, TRADES),
    difficulty: readMember(reader, DIFFICULTIES),
  };
}

function readRoomMember(reader: ByteReader): RoomMember {
  const [id, side] = [reader.uint8(), readMember(reader, SIDES)];
  const trade = reader.uint8();
  const difficulty = readOptional(reader, DIFFICULTIES);
  const votes = reader.uint8();
  const name = reader.text();
  return difficulty === null
    ? { id, side, trade: memberAt(TRADES, trade), name, difficulty, votes }
    : { id, side, trade: optional(TRADES, trade), name: null, difficulty };
}

function readOptional<Member>(reader: ByteReader, members: readonly Member[]): Member | null {
  return optional(members, reader.uint8());
}

/** One of a fixed set of values, or null for none of them. */
function optional<Member>(members: readonly Member[], index: number): Member | null {
  return index === NONE ? null : memberAt(members, index);
}
