import { parsePlayerName } from "@rookmarch/shared/player-name";
import { MalformedPacketError } from "@rookmarch/shared/protocol/byte-reader";
import {
  type ClientMessage,
  ClientMessageType,
  decodeClientMessage,
  type PlayedCommands,
} from "@rookmarch/shared/protocol/client-message";
import { CloseCode } from "@rookmarch/shared/protocol/close-code";
import {
  encodeBurst,
  encodeChunkChecksum,
  encodeChunkDamage,
  encodeHit,
  encodeHurt,
  encodeKill,
  encodePong,
  encodeRoster,
  encodeShot,
  encodeSnapshot,
  encodeSpawn,
  encodeWelcome,
  encodeWreck,
} from "@rookmarch/shared/protocol/server-message";
import { MAX_PLAYERS, TICKS_PER_SNAPSHOT } from "@rookmarch/shared/rules";
import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";

import { Battle } from "./battle.ts";
import type { Fighter } from "./fighter.ts";

type Packet = Uint8Array<ArrayBuffer>;

/** One player's line to the match, whatever carries it. */
export type Connection = {
  send(packet: Packet): void;
  close(code: CloseCode): void;
};

type Player = { name: string; fighter: Fighter };

/** Every so often everyone is told what one of the damaged chunks adds up to, each in its turn. */
const TICKS_PER_CHECKSUM = 15;

/** One match and the players in it. Knows nothing of the platform it runs on. */
export class MatchRoom {
  readonly #world: VoxelWorld;
  readonly #battle: Battle;
  readonly #players = new Map<Connection, Player>();

  constructor(world: VoxelWorld) {
    this.#world = world;
    this.#battle = new Battle(world, {
      fired: (shot) => {
        this.#sendTo((id) => id !== shot.shooterId, encodeShot(shot));
      },
      hit: (shooterId, news) => {
        this.#sendTo((id) => id === shooterId, encodeHit(news));
      },
      hurt: (victimId, from) => {
        this.#sendTo((id) => id === victimId, encodeHurt(from));
      },
      killed: (news) => {
        this.#sendTo(() => true, encodeKill(news));
      },
      wrecked: (news) => {
        this.#sendTo(() => true, encodeWreck(news));
      },
      burst: (news) => {
        this.#sendTo(() => true, encodeBurst(news));
      },
      respawned: (playerId, { yaw }) => {
        this.#sendTo((id) => id === playerId, encodeSpawn(yaw));
      },
    });
  }

  get playerCount(): number {
    return this.#players.size;
  }

  /** Runs one tick. Call it `TICKS_PER_SECOND` times a second. */
  step(): void {
    this.#battle.step();
    if (this.#battle.tick % TICKS_PER_SNAPSHOT === 0) {
      this.#sendSnapshots();
    }
    if (this.#battle.tick % TICKS_PER_CHECKSUM === 0) {
      this.#sendChecksum();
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
    const player = this.#players.get(connection);
    if (player !== undefined) {
      this.#players.delete(connection);
      this.#battle.discharge(player.fighter);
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
        connection.send(encodePong(message.sentAt, this.#battle.tick));
        break;
      case ClientMessageType.commands:
        this.#queue(connection, message);
        break;
      case ClientMessageType.chunkRequest:
        this.#sendDamage(connection, message.chunk);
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
    const { fighter, spawn } = this.#battle.enlist(this.#freeId());
    this.#players.set(connection, { name, fighter });
    connection.send(encodeWelcome({ playerId: fighter.id, tick: this.#battle.tick, ...spawn }));
    for (const chunk of this.#world.damagedChunks) {
      this.#sendDamage(connection, chunk);
    }
    this.#sendRoster();
  }

  #queue(connection: Connection, commands: PlayedCommands): void {
    const player = this.#players.get(connection);
    if (player === undefined || !player.fighter.commands.add(commands)) {
      this.#dismiss(connection, CloseCode.malformedPacket);
    }
  }

  #dismiss(connection: Connection, code: CloseCode): void {
    connection.close(code);
    this.leave(connection);
  }

  #freeId(): number {
    const taken = new Set(Array.from(this.#players.values(), ({ fighter }) => fighter.id));
    let id = 0;
    while (taken.has(id)) {
      id += 1;
    }
    return id;
  }

  #sendTo(isMeant: (playerId: number) => boolean, packet: Packet): void {
    for (const [connection, { fighter }] of this.#players) {
      if (isMeant(fighter.id)) {
        connection.send(packet);
      }
    }
  }

  #sendDamage(connection: Connection, chunk: number): void {
    connection.send(encodeChunkDamage({ chunk, runs: this.#world.damageTo(chunk) }));
  }

  #sendChecksum(): void {
    const { damagedChunks } = this.#world;
    const chunk = damagedChunks[(this.#battle.tick / TICKS_PER_CHECKSUM) % damagedChunks.length];
    if (chunk !== undefined) {
      this.#sendTo(() => true, encodeChunkChecksum({ chunk, checksum: this.#world.checksum(chunk) }));
    }
  }

  #sendSnapshots(): void {
    const { tick, poses, vehicles } = this.#battle;
    for (const [connection, { fighter }] of this.#players) {
      const { id, commands, health, respawnTicks } = fighter;
      const self = this.#battle.actorOf(fighter);
      const others = poses.filter((pose) => pose.id !== id);
      connection.send(
        encodeSnapshot({ tick, lastCommand: commands.lastCommand, self, health, respawnTicks, others, vehicles }),
      );
    }
  }

  #sendRoster(): void {
    const roster = Array.from(this.#players.values(), ({ name, fighter: { id, team } }) => ({ id, name, team }));
    this.#sendTo(() => true, encodeRoster(roster));
  }
}
