import { PRIMARY_WEAPONS, type PrimaryWeapon } from "../combat/soldier.ts";
import { type PlayerCommand, type PlayerInput, Slot } from "../movement/player.ts";
import { ByteReader, MalformedPacketError } from "./byte-reader.ts";
import { ByteWriter } from "./byte-writer.ts";
import { readChunkNumber } from "./chunk-damage.ts";
import { readAngle, readMember, readMoment, writeAngle, writeMoment } from "./quantities.ts";
import { PROTOCOL_VERSION } from "./version.ts";

export const ClientMessageType = {
  hello: 1,
  /** A hello of another protocol version. Only its version is read, as the rest may have changed. */
  outdatedHello: 2,
  ping: 3,
  commands: 4,
  chunkRequest: 5,
  loadout: 6,
} as const;
export type ClientMessageType = (typeof ClientMessageType)[keyof typeof ClientMessageType];

export type ClientMessage =
  | { type: typeof ClientMessageType.hello; name: string; primary: PrimaryWeapon }
  | { type: typeof ClientMessageType.outdatedHello; version: number }
  /** `sentAt` is the client's own clock in milliseconds. The server only sends it back. */
  | { type: typeof ClientMessageType.ping; sentAt: number }
  | ({ type: typeof ClientMessageType.commands } & PlayedCommands)
  /** The blocks of this chunk are not what the server says they are. */
  | { type: typeof ClientMessageType.chunkRequest; chunk: number }
  /** The player wants this weapon, at once if they are at their base and else from their next life on. */
  | { type: typeof ClientMessageType.loadout; primary: PrimaryWeapon };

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
} as const;

const SLOT_BUTTONS: Readonly<Record<Slot, number>> = {
  [Slot.none]: 0,
  [Slot.first]: Button.firstSlot,
  [Slot.second]: Button.secondSlot,
};

const COMMAND_BYTES = 6;

export function encodeHello(name: string, primary: PrimaryWeapon): Uint8Array<ArrayBuffer> {
  return new ByteWriter(5 + name.length * 2)
    .uint8(ClientMessageType.hello)
    .uint16(PROTOCOL_VERSION)
    .uint8(PRIMARY_WEAPONS.indexOf(primary))
    .text(name)
    .finish();
}

export function encodePing(sentAt: number): Uint8Array<ArrayBuffer> {
  return new ByteWriter(5).uint8(ClientMessageType.ping).uint32(sentAt).finish();
}

export function encodeLoadout(primary: PrimaryWeapon): Uint8Array<ArrayBuffer> {
  return new ByteWriter(2).uint8(ClientMessageType.loadout).uint8(PRIMARY_WEAPONS.indexOf(primary)).finish();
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
      const primary = readMember(reader, PRIMARY_WEAPONS);
      reader.end();
      return { type, primary };
    }
    default:
      throw new MalformedPacketError(`No client message has type ${type}.`);
  }
}

function decodeHello(reader: ByteReader): ClientMessage {
  const version = reader.uint16();
  if (version !== PROTOCOL_VERSION) {
    return { type: ClientMessageType.outdatedHello, version };
  }
  const primary = readMember(reader, PRIMARY_WEAPONS);
  const name = reader.text();
  reader.end();
  return { type: ClientMessageType.hello, name, primary };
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
