import type { Kit } from "@rookmarch/shared/combat/kits";
import type { Medal } from "@rookmarch/shared/honours";
import type { MapId } from "@rookmarch/shared/maps/game-map";
import type { Hour } from "@rookmarch/shared/maps/hour";
import type { Position } from "@rookmarch/shared/movement/collision";
import type { NightState } from "@rookmarch/shared/night/night-state";
import type { ChunkChanges } from "@rookmarch/shared/protocol/chunk-changes";
import {
  encodeArrival,
  encodeAutoRespawn,
  encodeChunkRequest,
  encodeCommands,
  encodeHello,
  encodeLoadout,
  encodeOrder,
  encodePing,
  encodePurchase,
  encodeRespawn,
  type PlayedCommands,
  type Purchase,
} from "@rookmarch/shared/protocol/client-message";
import type { FallNews } from "@rookmarch/shared/protocol/night-messages";
import type { PlanNews, RoomOrder } from "@rookmarch/shared/protocol/room-messages";
import {
  type BurstNews,
  type ChunkChecksum,
  type CrushNews,
  decodeServerMessage,
  type HitNews,
  type HordeNews,
  type KillNews,
  type RosterEntry,
  type ServerMessage,
  ServerMessageType,
  type ShotNews,
  type Snapshot,
  type StrikeNews,
  type Welcome,
  type WreckNews,
} from "@rookmarch/shared/protocol/server-message";
import type { Standings } from "@rookmarch/shared/standings";
import type { Arrival, Stock } from "@rookmarch/shared/vehicles/arrival";
import type { Block } from "@rookmarch/shared/world/voxel-world";
import type { ZoneState } from "@rookmarch/shared/zones";

import { deliveredOver, type NetworkConditions } from "../network/simulated-network.ts";

const PING_INTERVAL_MS = 1000;

export type RoomEvents = {
  /** Comes first, and whenever something about the room changes. */
  planChanged: (plan: PlanNews) => void;
  /** The player is in a match from now on. */
  welcomed: (welcome: Welcome) => void;
  rosterChanged: (players: RosterEntry[]) => void;
  snapshotArrived: (snapshot: Snapshot) => void;
  othersFired: (shot: ShotNews) => void;
  /** The player has hit someone. */
  hit: (news: HitNews) => void;
  /** The player was hit by someone who fired from there. */
  hurt: (from: Position) => void;
  killed: (news: KillNews) => void;
  wrecked: (news: WreckNews) => void;
  burst: (news: BurstNews) => void;
  /** A tank has driven through blocks. */
  crushed: (news: CrushNews) => void;
  /** A shot of the player has hit a tank. */
  struck: (news: StrikeNews) => void;
  /** The player is praised for a deed. */
  honoured: (medals: readonly Medal[]) => void;
  /** Someone has built with these blocks, or taken them away. */
  built: (blocks: readonly Block[]) => void;
  chunkChanged: (changes: ChunkChanges) => void;
  chunkChecked: (checksum: ChunkChecksum) => void;
  /** The player is back in the match, looking towards `yaw`. */
  spawned: (yaw: number) => void;
  standingsChanged: (standings: Standings) => void;
  hordeMoved: (news: HordeNews) => void;
  zombieFell: (news: FallNews) => void;
  nightChanged: (state: NightState) => void;
  zonesChanged: (zones: readonly ZoneState[]) => void;
  /** What the player's team has of its vehicles now. */
  stockChanged: (stocks: readonly Stock[]) => void;
  /** The match is over, and the next one will be on this map. */
  nextMapKnown: (map: MapId) => void;
  /** The next match begins in a world that is whole again. */
  restarted: (map: MapId, hour: Hour) => void;
  /** The time a packet takes to the server and back, in milliseconds. */
  latencyMeasured: (roundTrip: number) => void;
  /** The other side ended the connection, or it broke. Not called after `leave`. */
  closed: (code: number) => void;
};

/** Who enters a room, what they want to carry, and whether they come back as soon as they may. */
export type Entrant = { name: string; kit: Kit; respawnsAutomatically: boolean };

/** The line to one room, open from construction until `leave`. */
export class RoomConnection {
  readonly #socket: WebSocket;
  readonly #events: RoomEvents;
  readonly #ended = new AbortController();
  readonly #send: (packet: Uint8Array<ArrayBuffer>) => void;
  #kit: Kit;
  #respawnsAutomatically: boolean;
  #pinging: number | null = null;

  constructor(code: string, entrant: Entrant, conditions: NetworkConditions | null, events: RoomEvents) {
    this.#events = events;
    this.#kit = entrant.kit;
    this.#respawnsAutomatically = entrant.respawnsAutomatically;
    this.#socket = new WebSocket(`/api/rooms/${code}/socket`);
    this.#socket.binaryType = "arraybuffer";
    this.#send = deliveredOver(conditions, (packet) => {
      this.#socket.send(packet);
    });
    const receive = deliveredOver(conditions, (packet: Uint8Array) => {
      if (!this.#ended.signal.aborted) {
        this.#receive(decodeServerMessage(packet));
      }
    });
    const { signal } = this.#ended;
    this.#socket.addEventListener(
      "open",
      () => {
        this.#send(encodeHello(entrant.name, this.#kit));
        this.#send(encodeAutoRespawn(this.#respawnsAutomatically));
        this.#ping();
        this.#pinging = window.setInterval(() => {
          this.#ping();
        }, PING_INTERVAL_MS);
      },
      { signal },
    );
    this.#socket.addEventListener(
      "message",
      ({ data }) => {
        if (data instanceof ArrayBuffer) {
          receive(new Uint8Array(data));
        }
      },
      { signal },
    );
    this.#socket.addEventListener(
      "close",
      ({ code: closeCode }) => {
        this.#end();
        events.closed(closeCode);
      },
      { signal },
    );
  }

  /** Sends what the player did. Needs at least one command. */
  play(played: PlayedCommands): void {
    this.#send(encodeCommands(played));
  }

  /** Asks how a chunk has changed. The answer comes as `chunkChanged`. */
  requestChunk(chunk: number): void {
    this.#send(encodeChunkRequest(chunk));
  }

  /** Asks for another kit. Before the line is open, the hello will ask for it. */
  choose(kit: Kit): void {
    this.#kit = kit;
    if (this.#socket.readyState === WebSocket.OPEN) {
      this.#send(encodeLoadout(kit));
    }
  }

  /** Asks to come back as soon as possible, or only after `respawn`. */
  setAutoRespawn(isOn: boolean): void {
    this.#respawnsAutomatically = isOn;
    if (this.#socket.readyState === WebSocket.OPEN) {
      this.#send(encodeAutoRespawn(isOn));
    }
  }

  /** Asks to come in now. */
  respawn(): void {
    this.#send(encodeRespawn());
  }

  /** Asks to come back in a vehicle. */
  book(arrival: Arrival): void {
    this.#send(encodeArrival(arrival));
  }

  order(order: RoomOrder): void {
    this.#send(encodeOrder(order));
  }

  buy(purchase: Purchase): void {
    this.#send(encodePurchase(purchase));
  }

  leave(): void {
    this.#end();
    this.#socket.close();
  }

  #end(): void {
    this.#ended.abort();
    if (this.#pinging !== null) {
      window.clearInterval(this.#pinging);
    }
  }

  #ping(): void {
    this.#send(encodePing(Math.round(performance.now())));
  }

  #receive(message: ServerMessage): void {
    switch (message.type) {
      case ServerMessageType.plan:
        this.#events.planChanged(message);
        break;
      case ServerMessageType.welcome:
        this.#events.welcomed(message);
        break;
      case ServerMessageType.roster:
        this.#events.rosterChanged(message.players);
        break;
      case ServerMessageType.snapshot:
        this.#events.snapshotArrived(message);
        break;
      case ServerMessageType.shot:
        this.#events.othersFired(message);
        break;
      case ServerMessageType.hit:
        this.#events.hit(message);
        break;
      case ServerMessageType.hurt:
        this.#events.hurt(message.from);
        break;
      case ServerMessageType.kill:
        this.#events.killed(message);
        break;
      case ServerMessageType.wreck:
        this.#events.wrecked(message);
        break;
      case ServerMessageType.burst:
        this.#events.burst(message);
        break;
      case ServerMessageType.crush:
        this.#events.crushed(message);
        break;
      case ServerMessageType.strike:
        this.#events.struck(message);
        break;
      case ServerMessageType.medals:
        this.#events.honoured(message.medals);
        break;
      case ServerMessageType.blocks:
        this.#events.built(message.blocks);
        break;
      case ServerMessageType.chunkChanges:
        this.#events.chunkChanged(message);
        break;
      case ServerMessageType.chunkChecksum:
        this.#events.chunkChecked(message);
        break;
      case ServerMessageType.spawn:
        this.#events.spawned(message.yaw);
        break;
      case ServerMessageType.standings:
        this.#events.standingsChanged(message);
        break;
      case ServerMessageType.horde:
        this.#events.hordeMoved(message);
        break;
      case ServerMessageType.fall:
        this.#events.zombieFell(message);
        break;
      case ServerMessageType.night:
        this.#events.nightChanged(message);
        break;
      case ServerMessageType.zones:
        this.#events.zonesChanged(message.zones);
        break;
      case ServerMessageType.stock:
        this.#events.stockChanged(message.stocks);
        break;
      case ServerMessageType.nextMap:
        this.#events.nextMapKnown(message.map);
        break;
      case ServerMessageType.restart:
        this.#events.restarted(message.map, message.hour);
        break;
      case ServerMessageType.pong:
        this.#events.latencyMeasured(Math.max(0, Math.round(performance.now() - message.sentAt)));
        break;
    }
  }
}
