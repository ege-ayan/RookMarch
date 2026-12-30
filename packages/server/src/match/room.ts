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
} from "@rookmarch/shared/room-plan";
import { Mode, ROOM_FOR, TEAM_SIZE } from "@rookmarch/shared/rules";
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
};

export type RoomSetup = {
  /** Whether a host prepares each match. Else one begins as soon as somebody comes. */
  hasHost: boolean;
  settings: RoomSettings;
  /** The bots at first. */
  bots: readonly BotPlan[];
  arenaOf: (map: MapId) => Arena;
  random: Random;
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
    this.#match?.step();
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
    if (this.#people.delete(connection)) {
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
      case ClientMessageType.purchase:
      case ClientMessageType.respawn:
      case ClientMessageType.spawnPoint:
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
    const side = this.#emptierSide();
    const person = { id: this.#freeId(), name, side, loadouts: issued(wanted), isSettling: false };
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
    } else if (person.id === this.#hostId) {
      this.#obeyHost(person, order);
    }
    this.#announce();
  }

  #obeyHost(host: Person, order: Exclude<RoomOrder, { order: typeof OrderType.move }>): void {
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
    const { mode, nightHour, matchMinutes, pointsToWin, hasFriendlyFire } = this.#settings;
    const length = { matchMinutes, pointsToWin };
    const [maps, hours] = [this.#maps, this.#hours];
    const bots = this.#botPlans;
    return new Match({ mode, maps, hours, nightHour, length, arenaOf, bots, hasFriendlyFire, random });
  }

  #move(connection: Connection, person: Person, side: Side): void {
    if (this.mode === Mode.night || person.side === side || !this.#mayMoveTo(side)) {
      return;
    }
    person.side = side;
    this.#match?.move(connection, person);
  }

  /** Strangers may only move to where fewer people are, friends as they like. */
  #mayMoveTo(side: Side): boolean {
    const [here, there] = [this.#peopleOn(side === Side.west ? Side.east : Side.west), this.#peopleOn(side)];
    return there.length < TEAM_SIZE && (this.#setup.hasHost || there.length < here.length);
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
    return this.mode === Mode.night ? Side.west : side;
  }

  #peopleOn(side: Side): Person[] {
    return Array.from(this.#people.values()).filter((person) => this.#sideOf(person) === side);
  }

  /** The bots of a side for which its people leave a place. */
  #botsOn(side: Side): [id: number, bot: BotPlan][] {
    const places = this.mode === Mode.night ? 0 : TEAM_SIZE - this.#peopleOn(side).length;
    return Array.from(this.#bots)
      .filter(([, bot]) => bot.side === side)
      .slice(0, places);
  }

  #hasPlaceOn(side: Side): boolean {
    return this.mode !== Mode.night && this.#peopleOn(side).length + this.#botsOn(side).length < TEAM_SIZE;
  }

  /** Where whoever comes next is needed most. */
  #emptierSide(): Side {
    const [west, east] = SIDES.map((side) => {
      const people = this.#peopleOn(side).length;
      const bots = this.#botPlans.filter((bot) => bot.side === side).length;
      return people >= TEAM_SIZE ? Number.POSITIVE_INFINITY : people + bots;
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
    return this.#peopleOn(side).map(({ id, name, loadouts }) => {
      return { id, side, trade: tradeOf(loadouts[team]), name, difficulty: null };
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
    for (const [connection, { id }] of this.#people) {
      connection.send(encodePlan({ ...plan, selfId: id }));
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
