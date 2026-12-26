import { encodeHello, encodePing } from "@rookmarch/shared/protocol/client-message";
import {
  decodeServerMessage,
  type RosterEntry,
  type ServerMessage,
  ServerMessageType,
} from "@rookmarch/shared/protocol/server-message";

const PING_INTERVAL_MS = 1000;

export type RoomEvents = {
  welcomed(playerId: number): void;
  rosterChanged(players: RosterEntry[]): void;
  /** The time a packet takes to the server and back, in milliseconds. */
  latencyMeasured(roundTrip: number): void;
  /** The other side ended the connection, or it broke. Not called after `leave`. */
  closed(code: number): void;
};

/** The line to one room, open from construction until `leave`. */
export class RoomConnection {
  readonly #socket: WebSocket;
  readonly #events: RoomEvents;
  readonly #ended = new AbortController();
  #pinging: number | null = null;

  constructor(code: string, name: string, events: RoomEvents) {
    this.#events = events;
    this.#socket = new WebSocket(`/api/rooms/${code}/socket`);
    this.#socket.binaryType = "arraybuffer";
    const { signal } = this.#ended;
    this.#socket.addEventListener(
      "open",
      () => {
        this.#socket.send(encodeHello(name));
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
          this.#receive(decodeServerMessage(new Uint8Array(data)));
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
    this.#socket.send(encodePing(Math.round(performance.now())));
  }

  #receive(message: ServerMessage): void {
    switch (message.type) {
      case ServerMessageType.welcome:
        this.#events.welcomed(message.playerId);
        break;
      case ServerMessageType.roster:
        this.#events.rosterChanged(message.players);
        break;
      case ServerMessageType.pong:
        this.#events.latencyMeasured(Math.max(0, Math.round(performance.now() - message.sentAt)));
        break;
    }
  }
}
