import { Kit, MOST_SNIPERS } from "@rookmarch/shared/combat/kits";
import type { MapId } from "@rookmarch/shared/maps/game-map";
import { atNight, type Stage, teamsOf } from "@rookmarch/shared/maps/stage";
import type { NightState } from "@rookmarch/shared/night/night-state";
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
  encodeFall,
  encodeHit,
  encodeHorde,
  encodeHurt,
  encodeKill,
  encodeNextMap,
  encodeNight,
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
import { Mode, ROOM_FOR, TEAM_SIZE, TICKS_PER_SNAPSHOT } from "@rookmarch/shared/rules";
import type { Standings } from "@rookmarch/shared/standings";
import type { Team } from "@rookmarch/shared/team";
import type { Arrival } from "@rookmarch/shared/vehicles/arrival";
import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";

import type { Random } from "../bots/aim.ts";
import { Squad } from "../bots/squad.ts";
import { Night } from "../night/night.ts";
import type { Arena } from "./arena.ts";
import { Battle, type BattleEvents } from "./battle.ts";
import { isDecentName } from "./decent-name.ts";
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
/** The dead do not move as suddenly as people do. */
const TICKS_PER_HORDE = 4;
const TICKS_PER_NIGHT_NEWS = 6;

/** What does not change about a room for as long as it is open. */
export type RoomSetup = {
  mode: Mode;
  /** Matches take place on these in turns. */
  maps: readonly MapId[];
  arenaOf: (map: MapId) => Arena;
  /** Whether bots take every place that no player has. */
  hasBots: boolean;
  /** Whether weapons and tanks hurt friends too. */
  hasFriendlyFire: boolean;
  random: Random;
};

/** One match and the players in it. Knows nothing of the platform it runs on. */
export class MatchRoom {
  readonly #setup: RoomSetup;
  /** How many matches have begun before this one. */
  #round = 0;
  /** Kept for as long as it is in use, so that no other room has to build it again. */
  #arena: Arena;
  /** That of the next match once this one is over. */
  #nextArena: Arena | null = null;
  readonly #battle: Battle;
  readonly #players = new Map<Connection, Player>();
  /** Null in a room for people only. */
  readonly #squad: Squad | null;
  /** Null in a match between two teams. */
  readonly #night: Night | null;
  #toldNight: NightState | null = null;
  #toldStandings: Standings | null = null;

  constructor(setup: RoomSetup) {
    this.#setup = setup;
    this.#arena = setup.arenaOf(this.#mapIn(0));
    const events: BattleEvents = {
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
        this.#squad?.restart(this.#arena);
        this.#night?.restart();
        this.#sendTo(() => true, encodeRestart(this.#battle.stage.map.id));
        this.#sendRoster();
        this.#sendStandings();
      },
    };
    this.#battle = new Battle(this.#open(), events, (last) => this.#nextStage(last));
    this.#battle.hasFriendlyFire = setup.hasFriendlyFire;
    this.#night = setup.mode === Mode.night ? this.#nightOn(this.#battle) : null;
    this.#squad =
      setup.hasBots && setup.mode === Mode.battle ? new Squad(this.#battle, this.#arena, setup.random) : null;
  }

  #open(): Stage {
    const stage = this.#arena.open();
    return this.#setup.mode === Mode.night ? atNight(stage) : stage;
  }

  #nightOn(battle: Battle): Night {
    const { map } = battle.stage;
    if (map.night === null) {
      throw new RangeError(`There is no night on ${map.name}.`);
    }
    return new Night(battle, map.night, this.#setup.random, {
      fell: (news) => {
        this.#sendTo(() => true, encodeFall(news));
      },
    });
  }

  /** How many people are here. Bots make room for them. */
  get playerCount(): number {
    return this.#players.size;
  }

  /** That of the match which is played now. */
  get world(): VoxelWorld {
    return this.#battle.stage.world;
  }

  /** The map of the match after so many others. */
  #mapIn(rounds: number): MapId {
    const { maps } = this.#setup;
    const map = maps[(this.#round + rounds) % maps.length];
    if (map === undefined) {
      throw new RangeError("A room needs a map.");
    }
    return map;
  }

  #nextStage(last: Stage): Stage {
    this.#round += 1;
    const map = this.#mapIn(0);
    if (map === last.map.id) {
      last.world.repair();
      return last;
    }
    this.#arena = this.#nextArena ?? this.#setup.arenaOf(map);
    this.#nextArena = null;
    return this.#open();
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
    if (this.#night !== null) {
      this.#sendNight(this.#night);
    }
  }

  #sendNight(night: Night): void {
    const { tick } = this.#battle;
    if (tick % TICKS_PER_HORDE === 0) {
      this.#sendTo(() => true, encodeHorde(tick, night.poses));
    }
    if (tick % TICKS_PER_NIGHT_NEWS === 0 && this.#toldNight !== night.state) {
      this.#toldNight = night.state;
      this.#sendTo(() => true, encodeNight(night.state));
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
      case ClientMessageType.arrival:
        this.#book(connection, message.arrival);
        break;
      case ClientMessageType.purchase: {
        const fighter = this.#players.get(connection)?.fighter;
        if (fighter !== undefined) {
          this.#night?.sell(fighter, message);
        }
        break;
      }
    }
  }

  #join(connection: Connection, typedName: string, wanted: Kit): void {
    const name = parsePlayerName(typedName);
    if (name === null || this.#players.has(connection)) {
      this.#dismiss(connection, CloseCode.malformedPacket);
      return;
    }
    if (!isDecentName(name)) {
      this.#dismiss(connection, CloseCode.nameRefused);
      return;
    }
    if (this.#players.size >= ROOM_FOR[this.#setup.mode]) {
      this.#dismiss(connection, CloseCode.roomFull);
      return;
    }
    const [west, east] = teamsOf(this.#battle.stage.map);
    // Against the dead everybody is on the same side.
    const team = this.#night !== null || this.#sizeOf(west) <= this.#sizeOf(east) ? west : east;
    if (this.#sizeOf(team) + (this.#squad?.sizeOf(team) ?? 0) >= TEAM_SIZE) {
      this.#squad?.dismiss(team);
    }
    const outfit = { team, kit: this.#kitFor(team, wanted) };
    const { fighter, spawn } = this.#battle.enlist(this.#freeId(), outfit);
    this.#players.set(connection, { name, fighter });
    connection.send(
      encodeWelcome({
        mode: this.#setup.mode,
        map: this.#battle.stage.map.id,
        playerId: fighter.id,
        tick: this.#battle.tick,
        outfit,
        ...spawn,
      }),
    );
    for (const chunk of this.world.changedChunks) {
      this.#sendDamage(connection, chunk);
    }
    this.#fillUp();
    this.#sendRoster();
    this.#sendStandings();
    this.#toldNight = null;
  }

  #equip(connection: Connection, wanted: Kit): void {
    const fighter = this.#players.get(connection)?.fighter;
    if (fighter !== undefined && fighter.kit !== wanted) {
      fighter.choose(this.#kitFor(fighter.team, wanted));
      this.#sendRoster();
    }
  }

  #book(connection: Connection, arrival: Arrival): void {
    const fighter = this.#players.get(connection)?.fighter;
    if (fighter !== undefined) {
      fighter.arrival = arrival;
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
    for (const team of squad === null ? [] : teamsOf(this.#battle.stage.map)) {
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
    connection.send(encodeChunkChanges({ chunk, changes: this.world.changesTo(chunk) }));
  }

  #sendChecksum(): void {
    const { changedChunks } = this.world;
    const chunk = changedChunks[(this.#battle.tick / TICKS_PER_CHECKSUM) % changedChunks.length];
    if (chunk !== undefined) {
      this.#sendTo(() => true, encodeChunkChecksum({ chunk, checksum: this.world.checksum(chunk) }));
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
    const wasOver = this.#toldStandings?.isOver === true;
    this.#toldStandings = this.#battle.standings;
    this.#sendTo(() => true, encodeStandings(this.#toldStandings));
    if (this.#toldStandings.isOver && !wasOver) {
      // Everyone builds it while the result is shown, and so does this machine.
      const map = this.#mapIn(1);
      this.#nextArena = this.#setup.arenaOf(map);
      this.#sendTo(() => true, encodeNextMap(map));
    }
  }
}
