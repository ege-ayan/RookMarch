import { Kit, MOST_SNIPERS } from "@rookmarch/shared/combat/kits";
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
  encodeBlocks,
  encodeBurst,
  encodeChunkChanges,
  encodeChunkChecksum,
  encodeHit,
  encodeHurt,
  encodeKill,
  encodePong,
  encodeRestart,
  encodeRoster,
  encodeShot,
  encodeSnapshot,
  encodeSpawn,
  encodeStandings,
  encodeWelcome,
  encodeWreck,
  type RosterEntry,
} from "@rookmarch/shared/protocol/server-message";
import { MAX_PLAYERS, TICKS_PER_SNAPSHOT } from "@rookmarch/shared/rules";
import type { Standings } from "@rookmarch/shared/standings";
import { TEAMS, Team } from "@rookmarch/shared/team";
import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";

import type { Random } from "../bots/aim.ts";
import { Squad } from "../bots/squad.ts";
import type { WalkGrid } from "../bots/walk-grid.ts";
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
/** The score is told at most this often. */
const TICKS_PER_STANDINGS = 12;

const TEAM_SIZE = MAX_PLAYERS / TEAMS.length;

/** One match and the players in it. Knows nothing of the platform it runs on. */
export class MatchRoom {
  readonly #world: VoxelWorld;
  readonly #battle: Battle;
  readonly #players = new Map<Connection, Player>();
  /** Null in a room for people only. */
  #squad: Squad | null = null;
  #toldStandings: Standings | null = null;

  constructor(world: VoxelWorld) {
    this.#world = world;
    this.#battle = new Battle(world, {
      fired: (shot) => {
        this.#sendTo((id) => id !== shot.shooterId, encodeShot(shot));
        this.#squad?.heard(shot);
      },
      hit: (shooterId, news) => {
        this.#sendTo((id) => id === shooterId, encodeHit(news));
      },
      hurt: (victimId, from) => {
        this.#sendTo((id) => id === victimId, encodeHurt(from));
        this.#squad?.hurt(victimId, from);
      },
      killed: (news) => {
        this.#sendTo(() => true, encodeKill(news));
      },
      wrecked: (news) => {
        this.#sendTo(() => true, encodeWreck(news));
      },
      burst: (news, breach) => {
        this.#sendTo(() => true, encodeBurst(news));
        this.#squad?.changed([...breach.broken, ...breach.fallen]);
      },
      built: (blocks) => {
        this.#sendTo(() => true, encodeBlocks(blocks));
        this.#squad?.changed(blocks);
      },
      respawned: (playerId, { yaw }) => {
        this.#sendTo((id) => id === playerId, encodeSpawn(yaw));
      },
      restarted: () => {
        this.#squad?.restart();
        this.#sendTo(() => true, encodeRestart());
        this.#sendStandings();
      },
    });
  }

  /** How many people are here. Bots make room for them. */
  get playerCount(): number {
    return this.#players.size;
  }

  /** Whether weapons and tanks hurt friends too. */
  set hasFriendlyFire(isOn: boolean) {
    this.#battle.hasFriendlyFire = isOn;
  }

  /** From now on bots take every place that no player has. `grid` is that of the world as it was built. */
  fillWithBots(grid: WalkGrid, random: Random): void {
    this.#squad ??= new Squad(this.#battle, this.#world, grid, random);
  }

  /** Runs one tick. Call it `TICKS_PER_SECOND` times a second. */
  step(): void {
    this.#squad?.think();
    this.#battle.step();
    if (this.#battle.tick % TICKS_PER_SNAPSHOT === 0) {
      this.#sendSnapshots();
    }
    if (this.#battle.tick % TICKS_PER_CHECKSUM === 0) {
      this.#sendChecksum();
    }
    if (this.#battle.tick % TICKS_PER_STANDINGS === 0 && this.#toldStandings !== this.#battle.standings) {
      this.#sendStandings();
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
      this.#fillUp();
      this.#sendRoster();
      if (this.#players.size === 0) {
        // Whoever comes next begins a match of their own.
        this.#battle.restart();
      }
    }
  }

  #handle(connection: Connection, message: ClientMessage): void {
    switch (message.type) {
      case ClientMessageType.hello:
        this.#join(connection, message.name, message.kit);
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
      case ClientMessageType.loadout:
        this.#equip(connection, message.kit);
        break;
    }
  }

  #join(connection: Connection, typedName: string, wanted: Kit): void {
    const name = parsePlayerName(typedName);
    if (name === null || this.#players.has(connection)) {
      this.#dismiss(connection, CloseCode.malformedPacket);
      return;
    }
    if (this.#players.size >= MAX_PLAYERS) {
      this.#dismiss(connection, CloseCode.roomFull);
      return;
    }
    const team = this.#sizeOf(Team.allies) <= this.#sizeOf(Team.axis) ? Team.allies : Team.axis;
    if (this.#sizeOf(team) + (this.#squad?.sizeOf(team) ?? 0) >= TEAM_SIZE) {
      this.#squad?.dismiss(team);
    }
    const outfit = { team, kit: this.#kitFor(team, wanted) };
    const { fighter, spawn } = this.#battle.enlist(this.#freeId(), outfit);
    this.#players.set(connection, { name, fighter });
    connection.send(encodeWelcome({ playerId: fighter.id, tick: this.#battle.tick, outfit, ...spawn }));
    for (const chunk of this.#world.changedChunks) {
      this.#sendDamage(connection, chunk);
    }
    this.#fillUp();
    this.#sendRoster();
    this.#sendStandings();
  }

  #equip(connection: Connection, wanted: Kit): void {
    const fighter = this.#players.get(connection)?.fighter;
    if (fighter !== undefined && fighter.kit !== wanted) {
      fighter.choose(this.#kitFor(fighter.team, wanted));
      this.#sendRoster();
    }
  }

  /** What someone gets who wants this kit. Too many snipers would leave nobody to fight beside. */
  #kitFor(team: Team, wanted: Kit): Kit {
    const snipers = Array.from(this.#players.values()).filter(
      ({ fighter }) => fighter.team === team && fighter.kit === Kit.sniper,
    );
    return wanted === Kit.sniper && snipers.length >= MOST_SNIPERS ? Kit.boltRifleman : wanted;
  }

  /** Lets bots take every place that is free while there is someone to play with. */
  #fillUp(): void {
    const squad = this.#squad;
    for (const team of squad === null ? [] : TEAMS) {
      const wanted = this.#players.size === 0 ? 0 : TEAM_SIZE - this.#sizeOf(team);
      while ((squad?.sizeOf(team) ?? wanted) > wanted) {
        squad?.dismiss(team);
      }
      while ((squad?.sizeOf(team) ?? wanted) < wanted) {
        squad?.recruit(this.#freeId(), team);
      }
    }
  }

  /** How many people play for a team. */
  #sizeOf(team: Team): number {
    return Array.from(this.#players.values()).filter(({ fighter }) => fighter.team === team).length;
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
    const taken = new Set(this.#battle.fighters.map(({ id }) => id));
    let free = 0;
    while (taken.has(free)) {
      free += 1;
    }
    return free;
  }

  #sendTo(isMeant: (playerId: number) => boolean, packet: Packet): void {
    for (const [connection, { fighter }] of this.#players) {
      if (isMeant(fighter.id)) {
        connection.send(packet);
      }
    }
  }

  #sendDamage(connection: Connection, chunk: number): void {
    connection.send(encodeChunkChanges({ chunk, changes: this.#world.changesTo(chunk) }));
  }

  #sendChecksum(): void {
    const { changedChunks } = this.#world;
    const chunk = changedChunks[(this.#battle.tick / TICKS_PER_CHECKSUM) % changedChunks.length];
    if (chunk !== undefined) {
      this.#sendTo(() => true, encodeChunkChecksum({ chunk, checksum: this.#world.checksum(chunk) }));
    }
  }

  #sendSnapshots(): void {
    const { tick, poses, vehicles, crates } = this.#battle;
    const teams = new Map(this.#battle.fighters.map(({ id, team }) => [id, team]));
    for (const [connection, { fighter }] of this.#players) {
      const { id, team, commands, health, respawnTicks, sandbags } = fighter;
      const self = this.#battle.actorOf(fighter);
      const others = poses
        .filter((pose) => pose.id !== id)
        // Nobody is told that they or their friends are marked.
        .map((pose) => ({ ...pose, isMarked: pose.isMarked && teams.get(pose.id) !== team }));
      const own = { lastCommand: commands.lastCommand, self, health, respawnTicks, sandbags };
      connection.send(encodeSnapshot({ tick, ...own, others, vehicles, crates }));
    }
  }

  #sendRoster(): void {
    const entries = (members: Iterable<Player>, isBot: boolean): RosterEntry[] =>
      Array.from(members, ({ name, fighter: { id, team, kit } }) => ({ id, name, team, kit, isBot }));
    const roster = [...entries(this.#players.values(), false), ...entries(this.#squad?.bots ?? [], true)];
    this.#sendTo(() => true, encodeRoster(roster));
  }

  #sendStandings(): void {
    this.#toldStandings = this.#battle.standings;
    this.#sendTo(() => true, encodeStandings(this.#toldStandings));
  }
}
