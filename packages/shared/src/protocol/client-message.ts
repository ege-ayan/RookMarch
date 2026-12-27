import { KITS, type Kit } from "../combat/kits.ts";
import { type PlayerCommand, type PlayerInput, Slot } from "../movement/player.ts";
import type { Arrival } from "../vehicles/arrival.ts";
import { PLANE_KINDS } from "../vehicles/plane-kinds.ts";
import { VehicleKind } from "../vehicles/seats.ts";
import { TANK_KINDS } from "../vehicles/tank-kinds.ts";
import { ByteReader, MalformedPacketError } from "./byte-reader.ts";
import { ByteWriter } from "./byte-writer.ts";
import { readChunkNumber } from "./chunk-changes.ts";
import { readAngle, readMember, readMoment, writeAngle, writeMoment } from "./quantities.ts";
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
  autoRespawn: 10,
  respawn: 11,
} as const;
export type ClientMessageType = (typeof ClientMessageType)[keyof typeof ClientMessageType];

export type ClientMessage =
  | { type: typeof ClientMessageType.hello; name: string; kit: Kit }
  | { type: typeof ClientMessageType.outdatedHello; version: number }
  /** `sentAt` is the client's own clock in milliseconds. The server only sends it back. */
  | { type: typeof ClientMessageType.ping; sentAt: number }
  | ({ type: typeof ClientMessageType.commands } & PlayedCommands)
  /** The blocks of this chunk are not what the server says they are. */
  | { type: typeof ClientMessageType.chunkRequest; chunk: number }
  /** The player wants this kit, at once if they are at their base and else from their next life on. */
  | { type: typeof ClientMessageType.loadout; kit: Kit }
  /** The player wants to come back in this vehicle, once. At their base they get it at once. */
  | { type: typeof ClientMessageType.arrival; arrival: Arrival }
  | ({ type: typeof ClientMessageType.purchase } & Purchase)
  /** Whether the player comes back as soon as they may, or only once they ask for it. They do until they say no. */
  | { type: typeof ClientMessageType.autoRespawn; isOn: boolean }
  /** The player has seen enough, and wants to come in as soon as they may. */
  | { type: typeof ClientMessageType.respawn }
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
  grenade: 8192,
  build: 16_384,
  melee: 32_768,
} as const;

const SLOT_BUTTONS: Readonly<Record<Slot, number>> = {
  [Slot.none]: 0,
  [Slot.first]: Button.firstSlot,
  [Slot.second]: Button.secondSlot,
};

const COMMAND_BYTES = 6;

const ON_FOOT = 0xff;

export function encodeHello(name: string, kit: Kit): Uint8Array<ArrayBuffer> {
  return new ByteWriter(5 + name.length * 2)
    .uint8(ClientMessageType.hello)
    .uint16(PROTOCOL_VERSION)
    .uint8(kit)
    .text(name)
    .finish();
}

export function encodePing(sentAt: number): Uint8Array<ArrayBuffer> {
  return new ByteWriter(5).uint8(ClientMessageType.ping).uint32(sentAt).finish();
}

export function encodeLoadout(kit: Kit): Uint8Array<ArrayBuffer> {
  return new ByteWriter(2).uint8(ClientMessageType.loadout).uint8(kit).finish();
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

export function encodeAutoRespawn(isOn: boolean): Uint8Array<ArrayBuffer> {
  return new ByteWriter(2).uint8(ClientMessageType.autoRespawn).uint8(Number(isOn)).finish();
}

export function encodeRespawn(): Uint8Array<ArrayBuffer> {
  return new ByteWriter(1).uint8(ClientMessageType.respawn).finish();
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
    writer.uint16(buttonsOf(input));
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
      const kit = readMember(reader, KITS);
      reader.end();
      return { type, kit };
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
    case ClientMessageType.autoRespawn: {
      const isOn = readMember(reader, [false, true]);
      reader.end();
      return { type, isOn };
    }
    case ClientMessageType.respawn:
      reader.end();
      return { type };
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
  const kit = readMember(reader, KITS);
  const name = reader.text();
  reader.end();
  return { type: ClientMessageType.hello, name, kit };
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
    (input.fire ? Button.fire : 0) |
    (input.aim ? Button.aim : 0) |
    (input.reload ? Button.reload : 0) |
    (input.use ? Button.use : 0) |
    (input.grenade ? Button.grenade : 0) |
    (input.build ? Button.build : 0) |
    (input.melee ? Button.melee : 0) |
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
  const buttons = reader.uint16();
  const isDown = (button: number): boolean => (buttons & button) !== 0;
  return {
    forward: Number(isDown(Button.forward)) - Number(isDown(Button.back)),
    right: Number(isDown(Button.right)) - Number(isDown(Button.left)),
    jump: isDown(Button.jump),
    sprint: isDown(Button.sprint),
    crouch: isDown(Button.crouch),
    fire: isDown(Button.fire),
    aim: isDown(Button.aim),
    reload: isDown(Button.reload),
    use: isDown(Button.use),
    grenade: isDown(Button.grenade),
    build: isDown(Button.build),
    melee: isDown(Button.melee),
    slot: slotOf(buttons),
    yaw: readAngle(reader),
    pitch: readAngle(reader),
  };
}

function slotOf(buttons: number): Slot {
  if ((buttons & Button.firstSlot) !== 0) {
    return Slot.first;
  }
  return (buttons & Button.secondSlot) === 0 ? Slot.none : Slot.second;
}
