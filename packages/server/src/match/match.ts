import type { DroppedWeapon } from "@rookmarch/shared/combat/dropped-weapons";
import type { LoadoutSet } from "@rookmarch/shared/combat/loadouts";
import { atLastStand } from "@rookmarch/shared/last-stand/positions";
import type { StandState } from "@rookmarch/shared/last-stand/stand-state";
import type { MapId } from "@rookmarch/shared/maps/game-map";
import { Hour } from "@rookmarch/shared/maps/hour";
import { atNight, type Stage, teamsOf } from "@rookmarch/shared/maps/stage";
import type { Position } from "@rookmarch/shared/movement/collision";
import type { NightState } from "@rookmarch/shared/night/night-state";
import { type ClientMessage, ClientMessageType } from "@rookmarch/shared/protocol/client-message";
import type { CloseCode } from "@rookmarch/shared/protocol/close-code";
import {
  encodeBeacon,
  encodeBlocks,
  encodeBurst,
  encodeChunkChanges,
  encodeChunkChecksum,
  encodeCrush,
  encodeDroppedWeapons,
  encodeFall,
  encodeHit,
  encodeHorde,
  encodeHurt,
  encodeKill,
  encodeMedals,
  encodeNextMap,
  encodeNight,
  encodeRestart,
  encodeRoster,
  encodeShot,
  encodeSnapshot,
  encodeSpawn,
  encodeStand,
  encodeStandings,
  encodeStock,
  encodeStrike,
  encodeStrongholds,
  encodeWelcome,
  encodeWreck,
  encodeZones,
  type RosterEntry,
} from "@rookmarch/shared/protocol/server-message";
import { type BotPlan, SIDES, type Side } from "@rookmarch/shared/room-plan";
import { isAgainstTheDead, Mode, TEAM_SIZE, TICKS_PER_SNAPSHOT } from "@rookmarch/shared/rules";
import type { Standings } from "@rookmarch/shared/standings";
import type { Team } from "@rookmarch/shared/team";
import { CHUNK_BLOCKS, chunkPlaceOf } from "@rookmarch/shared/world/dimensions";
import type { BlockPlace, VoxelWorld } from "@rookmarch/shared/world/voxel-world";
import type { ZoneState } from "@rookmarch/shared/zones";

import type { Random } from "../bots/aim.ts";
import { Squad } from "../bots/squad.ts";
import { LastStand } from "../last-stand/last-stand.ts";
import { Night } from "../night/night.ts";
import type { NightEvents } from "../night/shift.ts";
import type { Arena } from "./arena.ts";
import { Battle, type BattleEvents } from "./battle.ts";
import type { Fighter } from "./fighter.ts";
import type { MatchLength } from "./scoreboard.ts";

type Packet = Uint8Array<ArrayBuffer>;

/** One player's line to the match, whatever carries it. */
export type Connection = {
  send(packet: Packet): void;
  close(code: CloseCode): void;
};

/** `toldStock` is what they have heard last of the vehicles of their team. */
type Player = { name: string; fighter: Fighter; toldStock: string };

/** Someone who comes into a match. */
export type Entrant = { name: string; loadouts: LoadoutSet; side: Side };

/** What the players of a match send while it lasts. */
export type MatchMessage = Extract<
  ClientMessage,
  {
    type:
      | typeof ClientMessageType.commands
      | typeof ClientMessageType.chunkRequest
      | typeof ClientMessageType.arrival
      | typeof ClientMessageType.purchase
      | typeof ClientMessageType.respawn
      | typeof ClientMessageType.spawnPoint
      | typeof ClientMessageType.beacon
      | typeof ClientMessageType.build
      | typeof ClientMessageType.vote
      | typeof ClientMessageType.take;
  }
>;

/** Every so often everyone is told what one of the damaged chunks adds up to, each in its turn. */
const TICKS_PER_CHECKSUM = 15;
/** The score is told at most this often. */
const TICKS_PER_STANDINGS = 12;
/** The dead do not move as suddenly as people do. */
const TICKS_PER_HORDE = 4;
const TICKS_PER_NIGHT_NEWS = 6;
const TICKS_PER_STOCK_NEWS = 6;
const TICKS_PER_ZONE_NEWS = 6;

/** By which rules matches are played one after the other. */
export type MatchSetup = {
  mode: Mode;
  /** Matches take place on these in turns. */
  maps: readonly MapId[];
  hours: readonly Hour[];
  /** The act of the night that a match against the dead begins with. */
  nightAct: number;
  arenaOf: (map: MapId) => Arena;
  /** The bots at first. */
  bots: readonly BotPlan[];
  length: MatchLength;
  /** Whether weapons and tanks hurt friends too. */
  hasFriendlyFire: boolean;
  random: Random;
};

/** Matches one after the other, and the people and bots in them. */
export class Match {
  readonly #setup: MatchSetup;
  /** How many matches have begun before this one. */
  #round = 0;
  /** Kept for as long as it is in use, so that no other room has to build it again. */
  #arena: Arena;
  /** That of the next match once this one is over. */
  #nextArena: Arena | null = null;
  readonly #battle: Battle;
  readonly #players = new Map<Connection, Player>();
  #bots: readonly BotPlan[];
  /** Null until there is a bot. */
  #squad: Squad | null = null;
  /** Each is null in every match that is about something else. */
  readonly #night: Night | null;
  #toldNight: NightState | null = null;
  readonly #stand: LastStand | null;
  #toldStand: StandState | null = null;
  #toldStandings: Standings | null = null;
  #toldZones: readonly ZoneState[] | null = null;
  #toldStrongholds: readonly ZoneState[] | null = null;
  #toldWeapons: readonly DroppedWeapon[] | null = null;

  constructor(setup: MatchSetup) {
    this.#setup = setup;
    this.#bots = setup.bots;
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
        this.#squad?.changed([...breach.broken, ...breach.fallen].map(({ place }) => place));
      },
      crushed: (news, breach) => {
        this.#sendTo(() => true, encodeCrush(news));
        this.#squad?.changed([...breach.broken, ...breach.fallen].map(({ place }) => place));
      },
      struck: (shooterId, news) => {
        this.#sendTo((id) => id === shooterId, encodeStrike(news));
      },
      honoured: (playerId, medals) => {
        this.#sendTo((id) => id === playerId, encodeMedals(medals));
      },
      built: (blocks) => {
        this.#sendTo(() => true, encodeBlocks(blocks));
        this.#squad?.changed(blocks.map(({ place }) => place));
      },
      respawned: (playerId, { yaw }) => {
        this.#sendTo((id) => id === playerId, encodeSpawn(yaw));
      },
      restarted: () => {
        this.#squad?.restart(this.#arena);
        this.#night?.restart();
        this.#stand?.restart();
        this.#sendTo(() => true, encodeRestart(this.#battle.stage.map.id, this.#battle.hour));
        this.#sendRoster();
        this.#sendStandings();
      },
    };
    this.#battle = new Battle(this.#open(), events, (last) => this.#nextStage(last));
    this.#battle.hasFriendlyFire = setup.hasFriendlyFire;
    this.#battle.hour = this.#hour;
    this.#battle.limit(setup.length);
    if (setup.mode === Mode.zones) {
      this.#battle.contestZones();
    }
    this.#night = setup.mode === Mode.night ? this.#nightOn(this.#battle) : null;
    this.#stand =
      setup.mode === Mode.lastStand
        ? new LastStand({ battle: this.#battle, random: setup.random, events: this.#hordeEvents })
        : null;
  }

  #open(): Stage {
    const stage = this.#arena.open();
    switch (this.#setup.mode) {
      case Mode.zones:
      case Mode.battle:
        return stage;
      case Mode.night:
        return atNight(stage);
      case Mode.lastStand:
        return atLastStand(stage);
    }
  }

  get #hordeEvents(): NightEvents {
    return {
      fell: (news) => {
        this.#sendTo(() => true, encodeFall(news));
      },
    };
  }

  #nightOn(battle: Battle): Night {
    const { map } = battle.stage;
    if (map.night === null) {
      throw new RangeError(`There is no night on ${map.name}.`);
    }
    const { random, nightAct } = this.#setup;
    return new Night({ battle, plan: map.night, random, events: this.#hordeEvents }, nightAct);
  }

  get tick(): number {
    return this.#battle.tick;
  }

  /** Whether the result is shown. */
  get isOver(): boolean {
    return this.#battle.standings.isOver;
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

  /** The time of day of this match. */
  get #hour(): Hour {
    const { hours } = this.#setup;
    return hours[this.#round % hours.length] ?? Hour.day;
  }

  #nextStage(last: Stage): Stage {
    this.#round += 1;
    this.#battle.hour = this.#hour;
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
    if (this.#battle.tick % TICKS_PER_ZONE_NEWS === 0) {
      this.#sendStrongholds();
      this.#sendZones();
      this.#sendDroppedWeapons();
    }
    if (this.#night !== null) {
      this.#sendNight(this.#night);
    } else if (this.#stand !== null) {
      this.#sendStand(this.#stand);
    } else if (this.#battle.tick % TICKS_PER_STOCK_NEWS === 0) {
      this.#sendStocks();
    }
  }

  /** Tells everyone what their team has got, if that has changed. */
  #sendStocks(): void {
    for (const team of teamsOf(this.#battle.stage.map)) {
      const packet = encodeStock(this.#battle.stocksOf(team));
      const news = packet.join();
      for (const [connection, player] of this.#players) {
        if (player.fighter.team === team && player.toldStock !== news) {
          player.toldStock = news;
          connection.send(packet);
        }
      }
    }
  }

  #sendZones(): void {
    const { zones } = this.#battle;
    if (this.#setup.mode === Mode.zones && this.#toldZones !== zones) {
      this.#toldZones = zones;
      this.#sendTo(() => true, encodeZones(zones));
    }
  }

  #sendStrongholds(): void {
    const { strongholds } = this.#battle;
    if (strongholds.length > 0 && this.#toldStrongholds !== strongholds) {
      this.#toldStrongholds = strongholds;
      this.#sendTo(() => true, encodeStrongholds(strongholds));
    }
  }

  #sendDroppedWeapons(): void {
    const { droppedWeapons } = this.#battle;
    if (this.#toldWeapons !== droppedWeapons) {
      this.#toldWeapons = droppedWeapons;
      this.#sendTo(() => true, encodeDroppedWeapons(droppedWeapons));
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

  #sendStand(stand: LastStand): void {
    const { tick } = this.#battle;
    if (tick % TICKS_PER_HORDE === 0) {
      this.#sendTo(() => true, encodeHorde(tick, stand.poses));
    }
    if (tick % TICKS_PER_NIGHT_NEWS === 0 && this.#toldStand !== stand.state) {
      this.#toldStand = stand.state;
      this.#sendTo(() => true, encodeStand(stand.state));
    }
  }

  /** Lets someone in, who starts at the base of their team. */
  admit(connection: Connection, { name, loadouts, side }: Entrant): void {
    const team = this.#teamOn(side);
    this.#squad?.staff(team, this.#botsOn(side), TEAM_SIZE - this.#sizeOf(team) - 1, () => this.#freeId());
    const { fighter, spawn } = this.#battle.enlist(this.#freeId(), { team, loadouts });
    if (!isAgainstTheDead(this.#setup.mode)) {
      this.#battle.askFirst(fighter);
    }
    this.#players.set(connection, { name, fighter, toldStock: "" });
    connection.send(
      encodeWelcome({
        mode: this.#setup.mode,
        map: this.#battle.stage.map.id,
        hour: this.#battle.hour,
        playerId: fighter.id,
        tick: this.#battle.tick,
        team,
        loadout: fighter.loadout,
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
    this.#toldStand = null;
    this.#toldZones = null;
    this.#toldStrongholds = null;
    this.#toldWeapons = null;
  }

  leave(connection: Connection): void {
    const player = this.#players.get(connection);
    if (player !== undefined) {
      this.#players.delete(connection);
      this.#battle.discharge(player.fighter);
      this.#fillUp();
      this.#sendRoster();
    }
  }

  /** Lets someone go on for the other team. */
  move(connection: Connection, { side, loadouts }: Pick<Entrant, "side" | "loadouts">): void {
    const fighter = this.#players.get(connection)?.fighter;
    if (fighter !== undefined) {
      this.#battle.transfer(fighter, this.#teamOn(side));
      fighter.choose(loadouts);
      this.#fillUp();
      this.#sendRoster();
    }
  }

  equip(connection: Connection, loadouts: LoadoutSet): void {
    const fighter = this.#players.get(connection)?.fighter;
    if (fighter !== undefined) {
      const { trade } = fighter;
      fighter.choose(loadouts);
      if (fighter.trade !== trade) {
        this.#sendRoster();
      }
    }
  }

  /** From now on these are the bots, as far as people leave them a place. */
  employ(bots: readonly BotPlan[]): void {
    this.#bots = bots;
    this.#fillUp();
    this.#sendRoster();
  }

  /** Does what one of the players asks for. False for what no honest client sends. */
  handle(connection: Connection, message: MatchMessage): boolean {
    const fighter = this.#players.get(connection)?.fighter;
    if (fighter === undefined) {
      return false;
    }
    switch (message.type) {
      case ClientMessageType.commands:
        return fighter.commands.add(message);
      case ClientMessageType.chunkRequest:
        this.#sendDamage(connection, message.chunk);
        return true;
      case ClientMessageType.arrival:
        this.#battle.book(fighter, message.arrival);
        return true;
      case ClientMessageType.purchase:
        this.#night?.sell(fighter, message);
        return true;
      case ClientMessageType.respawn:
        fighter.ask();
        return true;
      case ClientMessageType.spawnPoint:
        fighter.spawnPoint = message.point;
        return true;
      case ClientMessageType.build:
        this.#stand?.build(fighter, message);
        return true;
      case ClientMessageType.vote:
        this.#stand?.vote(fighter, message.choice);
        return true;
      case ClientMessageType.take:
        this.#stand?.take(fighter, message.find);
        return true;
      case ClientMessageType.beacon:
        this.#pointOut(fighter, message.place);
        return true;
    }
  }

  /** Tells the friends of somebody what they point out. Whoever does so all the time is not heard. */
  #pointOut({ id, team }: Fighter, place: Position): void {
    if (this.#battle.beacons.add({ playerId: id, team, place }, this.#battle.tick)) {
      const friends = new Set(this.#battle.fighters.filter((one) => one.team === team).map((one) => one.id));
      this.#sendTo((playerId) => friends.has(playerId), encodeBeacon({ playerId: id, place }));
      this.#squad?.heed(team, place);
    }
  }

  #teamOn(side: Side): Team {
    return teamsOf(this.#battle.stage.map)[side];
  }

  #botsOn(side: Side): BotPlan[] {
    return this.#bots.filter((bot) => bot.side === side);
  }

  /** Lets bots take the places that people leave them. */
  #fillUp(): void {
    if (isAgainstTheDead(this.#setup.mode) || (this.#squad === null && this.#bots.length === 0)) {
      return;
    }
    this.#squad ??= this.#newSquad();
    for (const side of SIDES) {
      const team = this.#teamOn(side);
      this.#squad.staff(team, this.#botsOn(side), TEAM_SIZE - this.#sizeOf(team), () => this.#freeId());
    }
  }

  /** Bots that know the ground as it is by now. */
  #newSquad(): Squad {
    const squad = new Squad(this.#battle, this.#arena, this.#setup.random);
    squad.changed(this.world.changedChunks.flatMap(columnsOf));
    return squad;
  }

  /** How many people play for a team. */
  #sizeOf(team: Team): number {
    return Array.from(this.#players.values()).filter(({ fighter }) => fighter.team === team).length;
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
      const { id, team, commands, health, plates, respawnTicks } = fighter;
      const self = this.#battle.actorOf(fighter);
      const others = poses
        .filter((pose) => pose.id !== id)
        // Nobody is told that they or their friends are marked.
        .map((pose) => ({ ...pose, isMarked: pose.isMarked && teams.get(pose.id) !== team }));
      const own = { lastCommand: commands.lastCommand, self, health, plates, respawnTicks };
      connection.send(encodeSnapshot({ tick, ...own, others, vehicles, crates }));
    }
  }

  #sendRoster(): void {
    const entries = (members: Iterable<Omit<Player, "toldStock">>, isBot: boolean): RosterEntry[] =>
      Array.from(members, ({ name, fighter: { id, team, trade } }) => ({ id, name, team, trade, isBot }));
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

/** A block of every column of a chunk. */
function columnsOf(chunk: number): BlockPlace[] {
  const [chunkX, , chunkZ] = chunkPlaceOf(chunk);
  return Array.from({ length: CHUNK_BLOCKS ** 2 }, (_, index) => [
    chunkX * CHUNK_BLOCKS + (index % CHUNK_BLOCKS),
    0,
    chunkZ * CHUNK_BLOCKS + Math.floor(index / CHUNK_BLOCKS),
  ]);
}
