import { PRESETS, TRADES, Trade } from "@rookmarch/shared/combat/loadouts";
import { type PlayerInput, Slot } from "@rookmarch/shared/movement/player";
import {
  encodeArrival,
  encodeCommands,
  encodeHello,
  encodeOrder,
  encodePing,
  encodeRespawn,
} from "@rookmarch/shared/protocol/client-message";
import { OrderType } from "@rookmarch/shared/protocol/room-messages";
import { decodeServerMessage, ServerMessageType } from "@rookmarch/shared/protocol/server-message";
import { Difficulty, SIDES } from "@rookmarch/shared/room-plan";
import { TEAM_SIZE, TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import type { Arrival } from "@rookmarch/shared/vehicles/arrival";
import { PlaneKind } from "@rookmarch/shared/vehicles/plane-kinds";
import { Seat, VehicleKind } from "@rookmarch/shared/vehicles/seats";
import { TankKind } from "@rookmarch/shared/vehicles/tank-kinds";

const PING_INTERVAL_MS = 500;

/** What one after the other goes into battle in. Whoever finds none ready goes on foot. */
const ARRIVALS: readonly Arrival[] = [
  null,
  { type: VehicleKind.tank, kind: TankKind.medium },
  null,
  { type: VehicleKind.plane, kind: PlaneKind.fighter },
  null,
];

/** A browser shows the others 100 ms in the past. */
const INTERPOLATION_TICKS = TICKS_PER_SECOND / 10;

/** Joins a room over a real connection and runs around in it, sending what a browser would. */
export class FakePlayer {
  /** Milliseconds to the server and back, for every ping. */
  roundTrips: number[] = [];
  /** Milliseconds between one snapshot and the next. */
  snapshotGaps: number[] = [];
  bytesReceived = 0;
  readonly #socket: WebSocket;
  readonly #seed: number;
  readonly #timers: NodeJS.Timeout[] = [];
  #isLeaving = false;
  #commandsSent = 0;
  #startedAt = 0;
  #lastSnapshotAt: number | null = null;
  #shownTick = 0;
  #isFlying = false;

  private constructor(socket: WebSocket, seed: number) {
    this.#socket = socket;
    this.#seed = seed;
  }

  /** Settles once the player is in the room. Rejects when they are refused or lose the connection. */
  static join(origin: string, code: string, seed: number): Promise<FakePlayer> {
    const socket = new WebSocket(`${origin.replace(/^http/, "ws")}/api/rooms/${code}/socket`);
    socket.binaryType = "arraybuffer";
    const player = new FakePlayer(socket, seed);
    return new Promise((resolve, reject) => {
      socket.addEventListener("open", () => {
        socket.send(encodeHello(`Fake ${seed}`, PRESETS[TRADES[seed % TRADES.length] ?? Trade.rifleman]));
        socket.send(encodeArrival(ARRIVALS[seed % ARRIVALS.length] ?? null));
        socket.send(encodeRespawn());
      });
      socket.addEventListener("message", ({ data }) => {
        if (data instanceof ArrayBuffer && player.#receive(new Uint8Array(data))) {
          resolve(player);
        }
      });
      socket.addEventListener("close", ({ code: closeCode }) => {
        player.#stop();
        if (!player.#isLeaving) {
          reject(new Error(`Player ${seed} lost the connection with code ${closeCode}.`));
        }
      });
    });
  }

  /** Lets bots take every free place, then begins. Only a host is obeyed. */
  startMatch(): void {
    for (const side of SIDES) {
      const order = { order: OrderType.addBot, bot: { side, trade: null, difficulty: Difficulty.regular } };
      for (let place = 0; place < TEAM_SIZE; place += 1) {
        this.#socket.send(encodeOrder(order));
      }
    }
    this.#socket.send(encodeOrder({ order: OrderType.start }));
  }

  /** Starts the measurements over. */
  forget(): void {
    this.roundTrips = [];
    this.snapshotGaps = [];
    this.bytesReceived = 0;
  }

  leave(): void {
    this.#isLeaving = true;
    this.#stop();
    this.#socket.close();
  }

  /** True when the packet lets the player in. */
  #receive(packet: Uint8Array): boolean {
    const now = performance.now();
    this.bytesReceived += packet.byteLength;
    const message = decodeServerMessage(packet);
    switch (message.type) {
      case ServerMessageType.plan:
        return true;
      case ServerMessageType.welcome:
        this.#start(now);
        return false;
      case ServerMessageType.pong:
        this.roundTrips.push(now - message.sentAt);
        return false;
      case ServerMessageType.snapshot:
        this.#isFlying = message.self.ride?.seat === Seat.pilot;
        if (this.#lastSnapshotAt !== null) {
          this.snapshotGaps.push(now - this.#lastSnapshotAt);
        }
        this.#lastSnapshotAt = now;
        this.#shownTick = message.tick - INTERPOLATION_TICKS;
        return false;
      case ServerMessageType.shot:
      case ServerMessageType.hit:
      case ServerMessageType.hurt:
      case ServerMessageType.kill:
      case ServerMessageType.wreck:
      case ServerMessageType.burst:
      case ServerMessageType.crush:
      case ServerMessageType.strike:
      case ServerMessageType.medals:
      case ServerMessageType.blocks:
      case ServerMessageType.strongholds:
      case ServerMessageType.droppedWeapons:
      case ServerMessageType.chunkChanges:
      case ServerMessageType.chunkChecksum:
      case ServerMessageType.spawn:
      case ServerMessageType.roster:
      case ServerMessageType.standings:
      case ServerMessageType.nextMap:
      case ServerMessageType.restart:
      case ServerMessageType.horde:
      case ServerMessageType.fall:
      case ServerMessageType.stand:
      case ServerMessageType.stock:
      case ServerMessageType.zones:
      case ServerMessageType.football:
      case ServerMessageType.goal:
      case ServerMessageType.beacon:
        return false;
    }
  }

  #start(now: number): void {
    this.#startedAt = now;
    const command = setInterval(() => {
      this.#sendCommands();
    }, 1000 / TICKS_PER_SECOND);
    const ping = setInterval(() => {
      this.#socket.send(encodePing(Math.floor(performance.now())));
    }, PING_INTERVAL_MS);
    this.#timers.push(command, ping);
  }

  #sendCommands(): void {
    const due = Math.floor(((performance.now() - this.#startedAt) * TICKS_PER_SECOND) / 1000);
    const commands = Array.from({ length: Math.min(255, due - this.#commandsSent) }, (_, index) => {
      const sequence = this.#commandsSent + index + 1;
      return { sequence, input: this.#inputAt(sequence / TICKS_PER_SECOND) };
    });
    if (commands.length > 0) {
      this.#commandsSent += commands.length;
      this.#socket.send(encodeCommands({ seenTick: this.#shownTick, commands }));
    }
  }

  #inputAt(seconds: number): PlayerInput {
    const input = this.#inputOnTheGround(seconds);
    // Pilots stay in the air, and shoot longer.
    return this.#isFlying
      ? { ...input, yaw: seconds * 0.2, pitch: 0.1, use: false, fire: (seconds + this.#seed) % 3 < 1 }
      : input;
  }

  #inputOnTheGround(seconds: number): PlayerInput {
    return {
      forward: 1,
      right: Math.round(Math.sin(seconds + this.#seed)),
      yaw: Math.sin(seconds * 0.7 + this.#seed) * 3,
      pitch: Math.sin(seconds) * 0.5,
      jump: (seconds + this.#seed) % 4 < 0.2,
      sprint: seconds % 5 < 3,
      crouch: (seconds + this.#seed) % 9 > 8,
      prone: (seconds + this.#seed) % 23 > 20,
      fire: (seconds + this.#seed) % 3 < 0.1,
      aim: false,
      reload: false,
      utility: (seconds + this.#seed) % 15 < 0.5,
      melee: (seconds + this.#seed) % 11 < 0.1,
      lean: 0,
      // Gets out of a vehicle now and then, and into whatever is near.
      use: (seconds + this.#seed) % 40 > 39.9,
      slot: (seconds + this.#seed) % 20 < 14 ? Slot.first : Slot.second,
      light: (seconds + this.#seed) % 30 < 15,
    };
  }

  #stop(): void {
    for (const timer of this.#timers) {
      clearInterval(timer);
    }
  }
}
