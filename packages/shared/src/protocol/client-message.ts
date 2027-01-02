import type { LoadoutSet } from "../combat/loadouts.ts";
import { DEVICE_KINDS } from "../last-stand/devices.ts";
import { FINDS, type Find } from "../last-stand/finds.ts";
import type { BuildOrder } from "../last-stand/placing.ts";
import type { Position } from "../movement/collision.ts";
import { type PlayerCommand, type PlayerInput, Slot } from "../movement/player.ts";
import type { Arrival } from "../vehicles/arrival.ts";
import { PLANE_KINDS } from "../vehicles/plane-kinds.ts";
import { VehicleKind } from "../vehicles/seats.ts";
import { TANK_KINDS } from "../vehicles/tank-kinds.ts";
import { ByteReader, MalformedPacketError } from "./byte-reader.ts";
import { ByteWriter } from "./byte-writer.ts";
import { readChunkNumber } from "./chunk-changes.ts";
import { LOADOUTS_BYTES, readLoadouts, writeLoadouts } from "./loadout-bytes.ts";
import { readAngle, readMember, readMoment, readPlace, writeAngle, writeMoment, writePlace } from "./quantities.ts";
import { MOST_ORDER_BYTES, type RoomOrder, readOrder, writeOrder } from "./room-messages.ts";
import { PROTOCOL_VERSION } from "./version.ts";

export const ClientMessageType = {
  hello: 1,
  /** A hello of another protocol version. Only its version is read, as the rest may have changed. */
  outdatedHello: 2,
  ping: 3,
  commands: 4,
  chunkRequest: 5,
  loadout: 6,
  arrival: 7,
  purchase: 8,
  order: 9,
  respawn: 10,
  spawnPoint: 11,
  beacon: 12,
  build: 13,
  vote: 14,
  take: 15,
} as const;
export type ClientMessageType = (typeof ClientMessageType)[keyof typeof ClientMessageType];

export type ClientMessage =
  | { type: typeof ClientMessageType.hello; name: string; loadouts: LoadoutSet }
  | { type: typeof ClientMessageType.outdatedHello; version: number }
  /** `sentAt` is the client's own clock in milliseconds. The server only sends it back. */
  | { type: typeof ClientMessageType.ping; sentAt: number }
  | ({ type: typeof ClientMessageType.commands } & PlayedCommands)
  /** The blocks of this chunk are not what the server says they are. */
  | { type: typeof ClientMessageType.chunkRequest; chunk: number }
  /** The player wants to carry this, at once if they are at their base and else from their next life on. */
  | { type: typeof ClientMessageType.loadout; loadouts: LoadoutSet }
  /** The player wants to come back in this vehicle, once. At their base they get it at once. */
  | { type: typeof ClientMessageType.arrival; arrival: Arrival }
  | ({ type: typeof ClientMessageType.purchase } & Purchase)
  /** The player wants to come in, or back, as soon as they may. Nobody does so before they ask. */
  | { type: typeof ClientMessageType.respawn }
  /** The player wants to come back at this point, for as long as it is open to their team. */
  | { type: typeof ClientMessageType.spawnPoint; point: number }
  /** The player points this out to their team. */
  | { type: typeof ClientMessageType.beacon; place: Position }
  /** The player sets this up in a last stand. */
  | ({ type: typeof ClientMessageType.build } & BuildOrder)
  /** The player wants the choice with this number at a crossroads. */
  | { type: typeof ClientMessageType.vote; choice: number }
  /** The player takes this one of the finds that are offered to them. */
  | { type: typeof ClientMessageType.take; find: Find }
  | ({ type: typeof ClientMessageType.order } & RoomOrder);

/** What someone wants to buy at night, by the numbers of the store on the map and of the offer there. */
export type Purchase = { store: number; offer: number };

export type PlayedCommands = {
  /** The tick at which the player saw the others while playing, with a fraction. */
  seenTick: number;
  /** The ticks the player has played since the last message, oldest first. */
  commands: readonly PlayerCommand[];
};

const Button = {
  forward: 1,
  back: 2,
  right: 4,
  left: 8,
  jump: 16,
  sprint: 32,
  crouch: 64,
  fire: 128,
  aim: 256,
  reload: 512,
  use: 1024,
  firstSlot: 2048,
  secondSlot: 4096,
  utility: 8192,
  blade: 16_384,
  melee: 32_768,
  leanRight: 65_536,
  leanLeft: 131_072,
  light: 262_144,
  prone: 524_288,
} as const;

const SLOT_BUTTONS: Readonly<Record<Slot, number>> = {
  [Slot.none]: 0,
  [Slot.first]: Button.firstSlot,
  [Slot.second]: Button.secondSlot,
  [Slot.blade]: Button.blade,
};

const SLOTS: readonly Slot[] = Object.values(Slot);

const COMMAND_BYTES = 8;

const ON_FOOT = 0xff;

export function encodeHello(name: string, loadouts: LoadoutSet): Uint8Array<ArrayBuffer> {
  const writer = new ByteWriter(4 + LOADOUTS_BYTES + name.length * 2)
    .uint8(ClientMessageType.hello)
    .uint16(PROTOCOL_VERSION);
  writeLoadouts(writer, loadouts);
  return writer.text(name).finish();
}

export function encodePing(sentAt: number): Uint8Array<ArrayBuffer> {
  return new ByteWriter(5).uint8(ClientMessageType.ping).uint32(sentAt).finish();
}

export function encodeLoadout(loadouts: LoadoutSet): Uint8Array<ArrayBuffer> {
  const writer = new ByteWriter(1 + LOADOUTS_BYTES).uint8(ClientMessageType.loadout);
  writeLoadouts(writer, loadouts);
  return writer.finish();
}

export function encodeArrival(arrival: Arrival): Uint8Array<ArrayBuffer> {
  return new ByteWriter(3)
    .uint8(ClientMessageType.arrival)
    .uint8(arrival?.type ?? ON_FOOT)
    .uint8(arrival?.kind ?? 0)
    .finish();
}

export function encodePurchase({ store, offer }: Purchase): Uint8Array<ArrayBuffer> {
  return new ByteWriter(3).uint8(ClientMessageType.purchase).uint8(store).uint8(offer).finish();
}

export function encodeRespawn(): Uint8Array<ArrayBuffer> {
  return new ByteWriter(1).uint8(ClientMessageType.respawn).finish();
}

export function encodeSpawnPoint(point: number): Uint8Array<ArrayBuffer> {
  return new ByteWriter(2).uint8(ClientMessageType.spawnPoint).uint8(point).finish();
}

export function encodeBeacon(place: Position): Uint8Array<ArrayBuffer> {
  const writer = new ByteWriter(7).uint8(ClientMessageType.beacon);
  writePlace(writer, place);
  return writer.finish();
}

export function encodeBuild({ kind, place, yaw }: BuildOrder): Uint8Array<ArrayBuffer> {
  const writer = new ByteWriter(10).uint8(ClientMessageType.build).uint8(kind);
  writePlace(writer, place);
  writeAngle(writer, yaw);
  return writer.finish();
}

export function encodeVote(choice: number): Uint8Array<ArrayBuffer> {
  return new ByteWriter(2).uint8(ClientMessageType.vote).uint8(choice).finish();
}

export function encodeTake(find: Find): Uint8Array<ArrayBuffer> {
  return new ByteWriter(2).uint8(ClientMessageType.take).uint8(find).finish();
}

export function encodeOrder(order: RoomOrder): Uint8Array<ArrayBuffer> {
  const writer = new ByteWriter(MOST_ORDER_BYTES).uint8(ClientMessageType.order);
  writeOrder(writer, order);
  return writer.finish();
}

export function encodeChunkRequest(chunk: number): Uint8Array<ArrayBuffer> {
  return new ByteWriter(3).uint8(ClientMessageType.chunkRequest).uint16(chunk).finish();
}

/** Takes at least one command. Their numbers must follow one another. */
export function encodeCommands({ seenTick, commands }: PlayedCommands): Uint8Array<ArrayBuffer> {
  const writer = new ByteWriter(10 + commands.length * COMMAND_BYTES)
    .uint8(ClientMessageType.commands)
    .uint32(commands[0]?.sequence ?? 0)
    .uint8(commands.length);
  writeMoment(writer, seenTick);
  for (const { input } of commands) {
    writer.uint32(buttonsOf(input));
    writeAngle(writer, input.yaw);
    writeAngle(writer, input.pitch);
  }
  return writer.finish();
}

/** Throws a MalformedPacketError for anything a client of this protocol would not send. */
export function decodeClientMessage(packet: Uint8Array): ClientMessage {
  const reader = new ByteReader(packet);
  const type = reader.uint8();
  switch (type) {
    case ClientMessageType.hello:
      return decodeHello(reader);
    case ClientMessageType.ping: {
      const sentAt = reader.uint32();
      reader.end();
      return { type, sentAt };
    }
    case ClientMessageType.commands:
      return { type, ...readCommands(reader) };
    case ClientMessageType.chunkRequest: {
      const chunk = readChunkNumber(reader);
      reader.end();
      return { type, chunk };
    }
    case ClientMessageType.loadout: {
      const loadouts = readLoadouts(reader);
      reader.end();
      return { type, loadouts };
    }
    case ClientMessageType.arrival: {
      const arrival = readArrival(reader);
      reader.end();
      return { type, arrival };
    }
    case ClientMessageType.purchase: {
      const [store, offer] = [reader.uint8(), reader.uint8()];
      reader.end();
      return { type, store, offer };
    }
    case ClientMessageType.order: {
      const order = readOrder(reader);
      reader.end();
      return { type, ...order };
    }
    case ClientMessageType.respawn:
      reader.end();
      return { type };
    case ClientMessageType.spawnPoint: {
      const point = reader.uint8();
      reader.end();
      return { type, point };
    }
    case ClientMessageType.beacon: {
      const place = readPlace(reader);
      reader.end();
      return { type, place };
    }
    case ClientMessageType.build: {
      const order = { kind: readMember(reader, DEVICE_KINDS), place: readPlace(reader), yaw: readAngle(reader) };
      reader.end();
      return { type, ...order };
    }
    case ClientMessageType.vote: {
      const choice = reader.uint8();
      reader.end();
      return { type, choice };
    }
    case ClientMessageType.take: {
      const find = readMember(reader, FINDS);
      reader.end();
      return { type, find };
    }
    default:
      throw new MalformedPacketError(`No client message has type ${type}.`);
  }
}

function readArrival(reader: ByteReader): Arrival {
  const type = reader.uint8();
  switch (type) {
    case VehicleKind.tank:
      return { type, kind: readMember(reader, TANK_KINDS) };
    case VehicleKind.plane:
      return { type, kind: readMember(reader, PLANE_KINDS) };
    case ON_FOOT:
      reader.uint8();
      return null;
    default:
      throw new MalformedPacketError(`Nobody comes back in a vehicle of type ${type}.`);
  }
}

function decodeHello(reader: ByteReader): ClientMessage {
  const version = reader.uint16();
  if (version !== PROTOCOL_VERSION) {
    return { type: ClientMessageType.outdatedHello, version };
  }
  const loadouts = readLoadouts(reader);
  const name = reader.text();
  reader.end();
  return { type: ClientMessageType.hello, name, loadouts };
}

function readCommands(reader: ByteReader): PlayedCommands {
  const first = reader.uint32();
  const count = reader.uint8();
  const seenTick = readMoment(reader);
  const commands = Array.from({ length: count }, (_, index) => ({
    sequence: first + index,
    input: readInput(reader),
  }));
  reader.end();
  return { seenTick, commands };
}

function buttonsOf(input: PlayerInput): number {
  return (
    axisButtons(input.forward, Button.forward, Button.back) |
    axisButtons(input.right, Button.right, Button.left) |
    (input.jump ? Button.jump : 0) |
    (input.sprint ? Button.sprint : 0) |
    (input.crouch ? Button.crouch : 0) |
    (input.prone ? Button.prone : 0) |
    (input.fire ? Button.fire : 0) |
    (input.aim ? Button.aim : 0) |
    (input.reload ? Button.reload : 0) |
    (input.use ? Button.use : 0) |
    (input.utility ? Button.utility : 0) |
    axisButtons(input.lean, Button.leanRight, Button.leanLeft) |
    (input.melee ? Button.melee : 0) |
    (input.light ? Button.light : 0) |
    SLOT_BUTTONS[input.slot]
  );
}

function axisButtons(value: number, positive: number, negative: number): number {
  if (value === 0) {
    return 0;
  }
  return value > 0 ? positive : negative;
}

function readInput(reader: ByteReader): PlayerInput {
  const buttons = reader.uint32();
  const isDown = (button: number): boolean => (buttons & button) !== 0;
  return {
    forward: Number(isDown(Button.forward)) - Number(isDown(Button.back)),
    right: Number(isDown(Button.right)) - Number(isDown(Button.left)),
    jump: isDown(Button.jump),
    sprint: isDown(Button.sprint),
    crouch: isDown(Button.crouch),
    prone: isDown(Button.prone),
    fire: isDown(Button.fire),
    aim: isDown(Button.aim),
    reload: isDown(Button.reload),
    use: isDown(Button.use),
    utility: isDown(Button.utility),
    lean: Number(isDown(Button.leanRight)) - Number(isDown(Button.leanLeft)),
    melee: isDown(Button.melee),
    light: isDown(Button.light),
    slot: slotOf(buttons),
    yaw: readAngle(reader),
    pitch: readAngle(reader),
  };
}

function slotOf(buttons: number): Slot {
  return SLOTS.find((slot) => (buttons & SLOT_BUTTONS[slot]) !== 0) ?? Slot.none;
}
