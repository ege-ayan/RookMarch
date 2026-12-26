import { VILLAGE_SPAWN_YAW, villageSpawn } from "@rookmarch/shared/maps/village";
import type { PlayerCommand } from "@rookmarch/shared/movement/player";
import { parsePlayerName } from "@rookmarch/shared/player-name";
import { MalformedPacketError } from "@rookmarch/shared/protocol/byte-reader";
import { type ClientMessage, ClientMessageType, decodeClientMessage } from "@rookmarch/shared/protocol/client-message";
import { CloseCode } from "@rookmarch/shared/protocol/close-code";
import {
  encodePong,
  encodeRoster,
  encodeSnapshot,
  encodeWelcome,
  type PlayerPose,
} from "@rookmarch/shared/protocol/server-message";
import { MAX_PLAYERS, TICKS_PER_SNAPSHOT } from "@rookmarch/shared/rules";
import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";

import { Pawn } from "./pawn.ts";

/** One player's line to the match, whatever carries it. */
export type Connection = {
  send(packet: Uint8Array<ArrayBuffer>): void;
  close(code: CloseCode): void;
};

type Player = { id: number; name: string; pawn: Pawn };

/** One match and the players in it. Knows nothing of the platform it runs on. */
export class MatchRoom {
  readonly #world: VoxelWorld;
  readonly #players = new Map<Connection, Player>();
  #tick = 0;

  constructor(world: VoxelWorld) {
    this.#world = world;
  }

  get playerCount(): number {
    return this.#players.size;
  }

  /** Runs one tick. Call it `TICKS_PER_SECOND` times a second. */
  step(): void {
    this.#tick += 1;
    for (const { pawn } of this.#players.values()) {
      pawn.step(this.#world);
    }
    if (this.#tick % TICKS_PER_SNAPSHOT === 0) {
      this.#sendSnapshots();
    }
  }

  /** A packet that breaks the protocol ends its sender's connection and touches nobody else. */
  receive(connection: Connection, packet: Uint8Array): void {
    try {
      this.#handle(connection, decodeClientMessage(packet));
    } catch (error) {
      if (!(error instanceof MalformedPacketError)) {
        throw error;
      }
      this.#dismiss(connection, CloseCode.malformedPacket);
    }
  }

  /** Safe to call for a connection that never joined or has already left. */
  leave(connection: Connection): void {
    if (this.#players.delete(connection)) {
      this.#sendRoster();
    }
  }

  #handle(connection: Connection, message: ClientMessage): void {
    switch (message.type) {
      case ClientMessageType.hello:
        this.#join(connection, message.name);
        break;
      case ClientMessageType.outdatedHello:
        this.#dismiss(connection, CloseCode.outdatedClient);
        break;
      case ClientMessageType.ping:
        connection.send(encodePong(message.sentAt, this.#tick));
        break;
      case ClientMessageType.commands:
        this.#queue(connection, message.commands);
        break;
    }
  }

  #join(connection: Connection, typedName: string): void {
    const name = parsePlayerName(typedName);
    if (name === null || this.#players.has(connection)) {
      this.#dismiss(connection, CloseCode.malformedPacket);
      return;
    }
    if (this.#players.size >= MAX_PLAYERS) {
      this.#dismiss(connection, CloseCode.roomFull);
      return;
    }
    const id = this.#freeId();
    const feet = villageSpawn(id);
    this.#players.set(connection, { id, name, pawn: new Pawn(feet, VILLAGE_SPAWN_YAW) });
    connection.send(encodeWelcome({ playerId: id, tick: this.#tick, feet, yaw: VILLAGE_SPAWN_YAW }));
    this.#sendRoster();
  }

  #queue(connection: Connection, commands: readonly PlayerCommand[]): void {
    const player = this.#players.get(connection);
    if (player === undefined || !player.pawn.queue(commands)) {
      this.#dismiss(connection, CloseCode.malformedPacket);
    }
  }

  #dismiss(connection: Connection, code: CloseCode): void {
    connection.close(code);
    this.leave(connection);
  }

  #freeId(): number {
    const taken = new Set(Array.from(this.#players.values(), (player) => player.id));
    let id = 0;
    while (taken.has(id)) {
      id += 1;
    }
    return id;
  }

  #sendSnapshots(): void {
    const poses = Array.from(this.#players.values(), poseOf);
    for (const [connection, { id, pawn }] of this.#players) {
      const others = poses.filter((pose) => pose.id !== id);
      connection.send(encodeSnapshot({ tick: this.#tick, lastCommand: pawn.lastCommand, self: pawn.state, others }));
    }
  }

  #sendRoster(): void {
    const packet = encodeRoster([...this.#players.values()]);
    for (const connection of this.#players.keys()) {
      connection.send(packet);
    }
  }
}

function poseOf({ id, pawn }: Player): PlayerPose {
  return { id, feet: pawn.state.feet, isCrouched: pawn.state.isCrouched, ...pawn.look };
}
