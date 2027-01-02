import type { Beacon } from "@rookmarch/shared/beacons";
import type { DroppedWeapon } from "@rookmarch/shared/combat/dropped-weapons";
import type { LoadoutSet } from "@rookmarch/shared/combat/loadouts";
import type { GoalNews } from "@rookmarch/shared/football/football-state";
import type { Medal } from "@rookmarch/shared/honours";
import type { Find } from "@rookmarch/shared/last-stand/finds";
import type { BuildOrder } from "@rookmarch/shared/last-stand/placing";
import type { StandState } from "@rookmarch/shared/last-stand/stand-state";
import type { MapId } from "@rookmarch/shared/maps/game-map";
import type { Hour } from "@rookmarch/shared/maps/hour";
import type { Position } from "@rookmarch/shared/movement/collision";
import type { ChunkChanges } from "@rookmarch/shared/protocol/chunk-changes";
import {
  encodeArrival,
  encodeBeacon,
  encodeBuild,
  encodeChunkRequest,
  encodeCommands,
  encodeHello,
  encodeLoadout,
  encodeOrder,
  encodePing,
  encodeRespawn,
  encodeSpawnPoint,
  encodeTake,
  encodeVote,
  type PlayedCommands,
} from "@rookmarch/shared/protocol/client-message";
import type { FallNews } from "@rookmarch/shared/protocol/horde-messages";
import type { PlanNews, RoomOrder } from "@rookmarch/shared/protocol/room-messages";
import {
  type BurstNews,
  type ChunkChecksum,
  type CrushNews,
  decodeServerMessage,
  type FootballNews,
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
  /** The player is in a match from now on. No more is told until this settles, as all of it is about that match. */
  welcomed: (welcome: Welcome) => Promise<void>;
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
  standChanged: (state: StandState) => void;
  zonesChanged: (zones: readonly ZoneState[]) => void;
  strongholdsChanged: (strongholds: readonly ZoneState[]) => void;
  /** How the bomb rolls in a match of football. Comes before the snapshot of the same tick. */
  footballMoved: (news: FootballNews) => void;
  /** Somebody has scored in it. */
  scored: (news: GoalNews) => void;
  /** Somebody of the team has pointed something out, the player included. */
  pointedOut: (beacon: Beacon) => void;
  /** These are the weapons that lie on the ground now. */
  weaponsDropped: (weapons: readonly DroppedWeapon[]) => void;
  /** What the player's team has of its vehicles now. */
  stockChanged: (stocks: readonly Stock[]) => void;
  /** The match is over, and the next one will be on this map. */
  nextMapKnown: (map: MapId) => void;
  /** The next match begins in a world that is whole again. No more is told until this settles either. */
  restarted: (map: MapId, hour: Hour) => Promise<void>;
  /** The time a packet takes to the server and back, in milliseconds. */
  latencyMeasured: (roundTrip: number) => void;
  /** The other side ended the connection, or it broke. Not called after `leave`. */
  closed: (code: number) => void;
};

/** Who enters a room, and what they want to carry. */
export type Entrant = { name: string; loadouts: LoadoutSet };

/** The line to one room, open from construction until `leave`. */
export class RoomConnection {
  readonly #socket: WebSocket;
  readonly #events: RoomEvents;
  readonly #ended = new AbortController();
  readonly #send: (packet: Uint8Array<ArrayBuffer>) => void;
  #loadouts: LoadoutSet;
  #pinging: number | null = null;
  /** What has arrived while all news has to wait. Null while they do not. */
  #held: ServerMessage[] | null = null;

  constructor(code: string, entrant: Entrant, conditions: NetworkConditions | null, events: RoomEvents) {
    this.#events = events;
    this.#loadouts = entrant.loadouts;
    this.#socket = new WebSocket(`/api/rooms/${code}/socket`);
    this.#socket.binaryType = "arraybuffer";
    this.#send = deliveredOver(conditions, (packet) => {
      this.#socket.send(packet);
    });
    const receive = deliveredOver(conditions, (packet: Uint8Array) => {
      if (!this.#ended.signal.aborted) {
        this.#hear(decodeServerMessage(packet));
      }
    });
    const { signal } = this.#ended;
    this.#socket.addEventListener(
      "open",
      () => {
        this.#send(encodeHello(entrant.name, this.#loadouts));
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

  /** Asks to carry something else. Before the line is open, the hello will ask for it. */
  choose(loadouts: LoadoutSet): void {
    this.#loadouts = loadouts;
    if (this.#socket.readyState === WebSocket.OPEN) {
      this.#send(encodeLoadout(loadouts));
    }
  }

  /** Asks to come in as soon as that is allowed. */
  respawn(): void {
    this.#send(encodeRespawn());
  }

  /** Asks to come back in a vehicle. */
  book(arrival: Arrival): void {
    this.#send(encodeArrival(arrival));
  }

  /** Asks to come back at one of the points of the map. */
  comeInAt(point: number): void {
    this.#send(encodeSpawnPoint(point));
  }

  pointOut(place: Position): void {
    this.#send(encodeBeacon(place));
  }

  order(order: RoomOrder): void {
    this.#send(encodeOrder(order));
  }

  build(order: BuildOrder): void {
    this.#send(encodeBuild(order));
  }

  take(find: Find): void {
    this.#send(encodeTake(find));
  }

  vote(choice: number): void {
    this.#send(encodeVote(choice));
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

  #hear(message: ServerMessage): void {
    if (this.#held === null) {
      this.#tell(message);
    } else {
      this.#held.push(message);
    }
  }

  /** Lets all further news wait until something is done, and then tells them in their order. */
  async #holdUntil(done: Promise<void>): Promise<void> {
    const held: ServerMessage[] = [];
    this.#held = held;
    await done;
    this.#held = null;
    for (const message of held) {
      // One of them may let the rest wait once more.
      this.#hear(message);
    }
  }

  #tell(message: ServerMessage): void {
    switch (message.type) {
      case ServerMessageType.plan:
        this.#events.planChanged(message);
        break;
      case ServerMessageType.welcome:
        void this.#holdUntil(this.#events.welcomed(message));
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
      case ServerMessageType.stand:
        this.#events.standChanged(message);
        break;
      case ServerMessageType.zones:
        this.#events.zonesChanged(message.zones);
        break;
      case ServerMessageType.strongholds:
        this.#events.strongholdsChanged(message.strongholds);
        break;
      case ServerMessageType.football:
        this.#events.footballMoved(message);
        break;
      case ServerMessageType.goal:
        this.#events.scored(message);
        break;
      case ServerMessageType.droppedWeapons:
        this.#events.weaponsDropped(message.weapons);
        break;
      case ServerMessageType.beacon:
        this.#events.pointedOut(message);
        break;
      case ServerMessageType.stock:
        this.#events.stockChanged(message.stocks);
        break;
      case ServerMessageType.nextMap:
        this.#events.nextMapKnown(message.map);
        break;
      case ServerMessageType.restart:
        void this.#holdUntil(this.#events.restarted(message.map, message.hour));
        break;
      case ServerMessageType.pong:
        this.#events.latencyMeasured(Math.max(0, Math.round(performance.now() - message.sentAt)));
        break;
    }
  }
}
