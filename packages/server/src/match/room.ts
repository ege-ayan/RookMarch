import { isIssued, type LoadoutSet, PRESETS, Trade, tradeOf } from "@rookmarch/shared/combat/loadouts";
import type { MapId } from "@rookmarch/shared/maps/game-map";
import { mapOf } from "@rookmarch/shared/maps/maps";
import { teamsOf } from "@rookmarch/shared/maps/stage";
import { parsePlayerName } from "@rookmarch/shared/player-name";
import { MalformedPacketError } from "@rookmarch/shared/protocol/byte-reader";
import { type ClientMessage, ClientMessageType, decodeClientMessage } from "@rookmarch/shared/protocol/client-message";
import { CloseCode } from "@rookmarch/shared/protocol/close-code";
import { OrderType, type RoomOrder } from "@rookmarch/shared/protocol/room-messages";
import { encodePlan, encodePong } from "@rookmarch/shared/protocol/server-message";
import {
  type BotPlan,
  type RoomMember,
  type RoomPlan,
  type RoomSettings,
  SIDES,
  Side,
  votesNeeded,
} from "@rookmarch/shared/room-plan";
import { isAgainstTheDead, type Mode, ROOM_FOR, SIDE_FOR, TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import { Team } from "@rookmarch/shared/team";

import type { Random } from "../bots/aim.ts";
import type { Arena } from "./arena.ts";
import { isDecentName } from "./decent-name.ts";
import { type Connection, Match, type MatchMessage } from "./match.ts";
import { changedSettings, type Hours, hoursFor, mapsFor, type Rotation } from "./rotation.ts";

type Person = {
  id: number;
  name: string;
  side: Side;
  loadouts: LoadoutSet;
  /** Whether what they send may still be meant for a match that has ended. */
  isSettling: boolean;
  /** For how many ticks nothing has come from them. */
  silentTicks: number;
  /** The one whom they want gone, in a room without a host. */
  votedId: number | null;
  visit: Visit;
};

/** What is counted of somebody's time in a room. It says nothing about who they are. */
export type Visit = {
  seconds: number;
  /** How long it took until they asked to go into battle, null if they never did. */
  secondsToBattle: number | null;
  /** How many matches ended while they were there. */
  matches: number;
};

/**
 * Even a page that nobody sees says something once a minute. A computer that has gone to sleep does not, and its
 * connection may last for many minutes more.
 */
const MOST_SILENT_TICKS = TICKS_PER_SECOND * 90;

/** What only the host of a room may ask for. */
type HostOrder = Exclude<RoomOrder, { order: typeof OrderType.move | typeof OrderType.vote }>;

export type RoomSetup = {
  /** Whether a host prepares each match. Else one begins as soon as somebody comes. */
  hasHost: boolean;
  settings: RoomSettings;
  /** The bots at first. */
  bots: readonly BotPlan[];
  arenaOf: (map: MapId) => Arena;
  random: Random;
  /** Hears of everybody who leaves. */
  visited: (visit: Visit) => void;
};

/** The people in a room, what they plan, and their match. Knows nothing of the platform it runs on. */
export class Room {
  readonly #setup: RoomSetup;
  #settings: RoomSettings;
  /** Matches take place on these in turns. */
  #maps: Rotation;
  #hours: Hours;
  /** In the order in which they came. */
  readonly #people = new Map<Connection, Person>();
  readonly #bots = new Map<number, BotPlan>();
  /** On which side those were who have left, by their names. Whoever was cut off comes back to their friends. */
  readonly #formerSides = new Map<string, Side>();
  /** The names of those whom the others have sent away. */
  readonly #unwanted = new Set<string>();
  /** Null while the host prepares one, and while nobody is here. */
  #match: Match | null = null;

  constructor(setup: RoomSetup) {
    this.#setup = setup;
    this.#settings = setup.settings;
    this.#maps = mapsFor(setup.settings, setup.random);
    this.#hours = hoursFor(setup.settings, setup.random);
    for (const bot of setup.bots) {
      this.#bots.set(this.#freeId(), bot);
    }
  }

  get match(): Match | null {
    return this.#match;
  }

  get mode(): Mode {
    return this.#settings.mode;
  }

  get playerCount(): number {
    return this.#people.size;
  }

  /** Whether quick play may send people here. */
  get isOpen(): boolean {
    return !this.#setup.hasHost || (this.#settings.isOpen && this.#match !== null);
  }

  /** Runs one tick. Call it `TICKS_PER_SECOND` times a second. */
  step(): void {
    for (const [connection, person] of this.#people) {
      person.silentTicks += 1;
      person.visit.seconds += 1 / TICKS_PER_SECOND;
      if (person.silentTicks > MOST_SILENT_TICKS) {
        this.#dismiss(connection, CloseCode.silent);
      }
    }
    const wasOver = this.#match?.isOver === true;
    this.#match?.step();
    if (this.#match?.isOver === true && !wasOver) {
      for (const { visit } of this.#people.values()) {
        visit.matches += 1;
      }
    }
  }

  /** A packet that breaks the protocol ends its sender's connection and touches nobody else. */
  receive(connection: Connection, packet: Uint8Array): void {
    const person = this.#people.get(connection);
    if (person !== undefined) {
      person.silentTicks = 0;
    }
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
    const person = this.#people.get(connection);
    if (person !== undefined) {
      this.#people.delete(connection);
      this.#formerSides.set(person.name, person.side);
      for (const other of this.#people.values()) {
        // Somebody else may get the number.
        other.votedId = other.votedId === person.id ? null : other.votedId;
      }
      this.#setup.visited(person.visit);
      this.#match?.leave(connection);
      if (this.#people.size === 0) {
        // Whoever comes next begins a match of their own.
        this.#match = null;
      }
      this.#announce();
    }
  }

  #handle(connection: Connection, message: ClientMessage): void {
    switch (message.type) {
      case ClientMessageType.hello:
        this.#join(connection, message.name, message.loadouts);
        break;
      case ClientMessageType.outdatedHello:
        this.#dismiss(connection, CloseCode.outdatedClient);
        break;
      case ClientMessageType.ping:
        connection.send(encodePong(message.sentAt, this.#match?.tick ?? 0));
        break;
      case ClientMessageType.loadout:
        this.#equip(connection, message.loadouts);
        break;
      case ClientMessageType.order:
        this.#obey(connection, message);
        break;
      case ClientMessageType.commands:
      case ClientMessageType.chunkRequest:
      case ClientMessageType.arrival:
      case ClientMessageType.respawn:
      case ClientMessageType.spawnPoint:
      case ClientMessageType.build:
      case ClientMessageType.vote:
      case ClientMessageType.take:
      case ClientMessageType.beacon:
        this.#play(connection, message);
        break;
    }
  }

  #join(connection: Connection, typedName: string, wanted: LoadoutSet): void {
    const name = parsePlayerName(typedName);
    if (name === null || this.#people.has(connection)) {
      this.#dismiss(connection, CloseCode.malformedPacket);
      return;
    }
    if (!isDecentName(name)) {
      this.#dismiss(connection, CloseCode.nameRefused);
      return;
    }
    if (this.#people.size >= ROOM_FOR[this.mode]) {
      this.#dismiss(connection, CloseCode.roomFull);
      return;
    }
    if (this.#unwanted.has(name)) {
      this.#dismiss(connection, CloseCode.votedOut);
      return;
    }
    const person = {
      ...{ id: this.#freeId(), name, side: this.#sideFor(name), loadouts: issued(wanted) },
      ...{ isSettling: false, silentTicks: 0, votedId: null },
      visit: { seconds: 0, secondsToBattle: null, matches: 0 },
    };
    this.#people.set(connection, person);
    if (!this.#setup.hasHost) {
      this.#match ??= this.#newMatch();
    }
    this.#announce();
    this.#match?.admit(connection, { ...person, side: this.#sideOf(person) });
  }

  #play(connection: Connection, message: MatchMessage): void {
    const person = this.#people.get(connection);
    if (person === undefined) {
      this.#dismiss(connection, CloseCode.malformedPacket);
      return;
    }
    const isCommand = message.type === ClientMessageType.commands;
    if (person.isSettling && isCommand && message.commands[0]?.sequence === 1) {
      person.isSettling = false;
    }
    if (message.type === ClientMessageType.respawn) {
      person.visit.secondsToBattle ??= person.visit.seconds;
    }
    const isLate = this.#match === null || person.isSettling;
    if (!isLate && this.#match?.handle(connection, message) === false) {
      this.#dismiss(connection, CloseCode.malformedPacket);
    }
  }

  #equip(connection: Connection, wanted: LoadoutSet): void {
    const person = this.#people.get(connection);
    if (person !== undefined) {
      person.loadouts = issued(wanted);
      this.#match?.equip(connection, person.loadouts);
      this.#announce();
    }
  }

  /** Does what someone wants if they may. An honest client may ask for what has just become impossible. */
  #obey(connection: Connection, order: RoomOrder): void {
    const person = this.#people.get(connection);
    if (person === undefined) {
      this.#dismiss(connection, CloseCode.malformedPacket);
      return;
    }
    if (order.order === OrderType.move) {
      this.#move(connection, person, order.side);
    } else if (order.order === OrderType.vote) {
      this.#vote(person, order.id);
    } else if (person.id === this.#hostId) {
      this.#obeyHost(person, order);
    }
    this.#announce();
  }

  #obeyHost(host: Person, order: HostOrder): void {
    switch (order.order) {
      case OrderType.settle:
        this.#settle(order.settings);
        break;
      case OrderType.addBot:
        if (this.#hasPlaceOn(order.bot.side)) {
          this.#bots.set(this.#freeId(), order.bot);
          this.#match?.employ(this.#botPlans);
        }
        break;
      case OrderType.changeBot:
        this.#changeBot(order.id, order.bot);
        break;
      case OrderType.remove:
        this.#remove(host, order.id);
        break;
      case OrderType.clearBots:
        this.#clearBots(order.side);
        break;
      case OrderType.start:
        this.#start();
        break;
      case OrderType.gather:
        this.#match = null;
        break;
    }
  }

  /** The rules stay as they are during a match. */
  #settle(change: Partial<RoomSettings>): void {
    const { mode, map, hour } = this.#settings;
    const settings = changedSettings(this.#settings, change);
    if (this.#match !== null || this.#people.size > ROOM_FOR[settings.mode]) {
      return;
    }
    this.#settings = settings;
    if (settings.mode !== mode || settings.map !== map) {
      this.#maps = mapsFor(settings, this.#setup.random);
    }
    if (settings.mode !== mode || settings.hour !== hour) {
      this.#hours = hoursFor(settings, this.#setup.random);
    }
    this.#evenOut();
  }

  /** Lets those who came last change sides where a side has fewer places than before. */
  #evenOut(): void {
    for (const side of SIDES) {
      for (const person of this.#peopleOn(side).slice(this.#sideSize)) {
        person.side = side === Side.west ? Side.east : Side.west;
      }
    }
  }

  #changeBot(id: number, change: Partial<BotPlan>): void {
    const before = this.#bots.get(id);
    const { side = before?.side } = change;
    if (before !== undefined && side !== undefined && (before.side === side || this.#hasPlaceOn(side))) {
      this.#bots.set(id, { ...before, ...change });
      this.#match?.employ(this.#botPlans);
    }
  }

  #remove(host: Person, id: number): void {
    if (this.#bots.delete(id)) {
      this.#match?.employ(this.#botPlans);
      return;
    }
    for (const [connection, person] of this.#people) {
      if (person.id === id && person !== host) {
        this.#dismiss(connection, CloseCode.sentAway);
      }
    }
  }

  #clearBots(side: Side): void {
    for (const [id, bot] of this.#bots) {
      if (bot.side === side) {
        this.#bots.delete(id);
      }
    }
    this.#match?.employ(this.#botPlans);
  }

  /** Only strangers vote. Friends have a host. */
  #vote(voter: Person, id: number | null): void {
    if (this.#setup.hasHost || voter.id === id) {
      return;
    }
    voter.votedId = id;
    for (const [connection, person] of this.#people) {
      if (person.id === id && this.#votesAgainst(person) >= votesNeeded(this.#people.size)) {
        this.#unwanted.add(person.name);
        this.#dismiss(connection, CloseCode.votedOut);
      }
    }
  }

  #votesAgainst({ id }: Person): number {
    return Array.from(this.#people.values()).filter(({ votedId }) => votedId === id).length;
  }

  #start(): void {
    if (this.#match === null) {
      this.#match = this.#newMatch();
      this.#announce();
      for (const [connection, person] of this.#people) {
        this.#match.admit(connection, { ...person, side: this.#sideOf(person) });
        person.isSettling = true;
      }
    }
  }

  #newMatch(): Match {
    const { arenaOf, random } = this.#setup;
    const { mode, matchMinutes, pointsToWin, hasFriendlyFire } = this.#settings;
    const length = { matchMinutes, pointsToWin };
    const [maps, hours] = [this.#maps, this.#hours];
    const bots = this.#botPlans;
    return new Match({ mode, maps, hours, length, arenaOf, bots, hasFriendlyFire, random });
  }

  #move(connection: Connection, person: Person, side: Side): void {
    if (isAgainstTheDead(this.mode) || person.side === side || !this.#mayMoveTo(side)) {
      return;
    }
    person.side = side;
    this.#match?.move(connection, person);
  }

  /** Strangers may only move to where fewer people are, friends as they like. */
  #mayMoveTo(side: Side): boolean {
    const [here, there] = [this.#peopleOn(side === Side.west ? Side.east : Side.west), this.#peopleOn(side)];
    return there.length < this.#sideSize && (this.#setup.hasHost || there.length < here.length);
  }

  /** How many play on a side. */
  get #sideSize(): number {
    return SIDE_FOR[this.mode];
  }

  get #hostId(): number | null {
    const [first] = this.#people.values();
    return this.#setup.hasHost ? (first?.id ?? null) : null;
  }

  get #botPlans(): BotPlan[] {
    return Array.from(this.#bots.values());
  }

  /** Against the dead everybody is on the same side. */
  #sideOf({ side }: Person): Side {
    return isAgainstTheDead(this.mode) ? Side.west : side;
  }

  #peopleOn(side: Side): Person[] {
    return Array.from(this.#people.values()).filter((person) => this.#sideOf(person) === side);
  }

  /** The bots of a side for which its people leave a place. */
  #botsOn(side: Side): [id: number, bot: BotPlan][] {
    const places = isAgainstTheDead(this.mode) ? 0 : this.#sideSize - this.#peopleOn(side).length;
    return Array.from(this.#bots)
      .filter(([, bot]) => bot.side === side)
      .slice(0, places);
  }

  #hasPlaceOn(side: Side): boolean {
    return !isAgainstTheDead(this.mode) && this.#peopleOn(side).length + this.#botsOn(side).length < this.#sideSize;
  }

  /** Where somebody was before, as long as that is fair, and else where they are needed most. */
  #sideFor(name: string): Side {
    const former = this.#formerSides.get(name);
    return former !== undefined && this.#mayComeBackTo(former) ? former : this.#emptierSide();
  }

  #mayComeBackTo(side: Side): boolean {
    const [here, there] = [this.#peopleOn(side), this.#peopleOn(side === Side.west ? Side.east : Side.west)];
    return here.length < this.#sideSize && (this.#setup.hasHost || here.length <= there.length);
  }

  /** Where whoever comes next is needed most. */
  #emptierSide(): Side {
    const [west, east] = SIDES.map((side) => {
      const people = this.#peopleOn(side).length;
      const bots = this.#botPlans.filter((bot) => bot.side === side).length;
      return people >= this.#sideSize ? Number.POSITIVE_INFINITY : people + bots;
    });
    return (west ?? 0) <= (east ?? 0) ? Side.west : Side.east;
  }

  #dismiss(connection: Connection, code: CloseCode): void {
    connection.close(code);
    this.leave(connection);
  }

  #freeId(): number {
    const taken = new Set([...this.#bots.keys(), ...Array.from(this.#people.values(), ({ id }) => id)]);
    let free = 0;
    while (taken.has(free)) {
      free += 1;
    }
    return free;
  }

  /** The people of a side, and what each is for the country that the first match gives it. */
  #membersOn(side: Side): RoomMember[] {
    const team = teamsOf(mapOf(this.#maps[0]))[side];
    return this.#peopleOn(side).map((person) => {
      const { id, name, loadouts } = person;
      const votes = this.#votesAgainst(person);
      return { id, side, trade: tradeOf(loadouts[team]), name, difficulty: null, votes };
    });
  }

  get #plan(): RoomPlan {
    const members = SIDES.flatMap((side): RoomMember[] => [
      ...this.#membersOn(side),
      ...this.#botsOn(side).map(([id, bot]) => ({ id, ...bot, name: null })),
    ]);
    return {
      hostId: this.#hostId,
      isPlaying: this.#match !== null,
      settings: this.#settings,
      firstMap: this.#maps[0],
      firstHour: this.#hours[0],
      members,
    };
  }

  #announce(): void {
    const plan = this.#plan;
    for (const [connection, { id, votedId }] of this.#people) {
      connection.send(encodePlan({ ...plan, selfId: id, votedId }));
    }
  }
}

/** What of this each country really has. No honest client asks for anything else. */
function issued(wanted: LoadoutSet): LoadoutSet {
  const usual = PRESETS[Trade.rifleman];
  const ifIssued = (team: Team): LoadoutSet[Team] => (isIssued(team, wanted[team]) ? wanted[team] : usual[team]);
  return {
    [Team.allies]: ifIssued(Team.allies),
    [Team.axis]: ifIssued(Team.axis),
    [Team.comintern]: ifIssued(Team.comintern),
  };
}
