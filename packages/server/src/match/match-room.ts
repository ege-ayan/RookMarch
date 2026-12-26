import { parsePlayerName } from "@rookmarch/shared/player-name";
import { MalformedPacketError } from "@rookmarch/shared/protocol/byte-reader";
import { type ClientMessage, ClientMessageType, decodeClientMessage } from "@rookmarch/shared/protocol/client-message";
import { CloseCode } from "@rookmarch/shared/protocol/close-code";
import { encodePong, encodeRoster, encodeWelcome, type RosterEntry } from "@rookmarch/shared/protocol/server-message";
import { MAX_PLAYERS } from "@rookmarch/shared/rules";

/** One player's line to the match, whatever carries it. */
export type Connection = {
  send(packet: Uint8Array<ArrayBuffer>): void;
  close(code: CloseCode): void;
};

/** One match and the players in it. Knows nothing of the platform it runs on. */
export class MatchRoom {
  readonly #players = new Map<Connection, RosterEntry>();
  #tick = 0;

  get playerCount(): number {
    return this.#players.size;
  }

  step(): void {
    this.#tick += 1;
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
    if (this.#players.delete(connection)) {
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
        connection.send(encodePong(message.sentAt, this.#tick));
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
    const id = this.#freeId();
    this.#players.set(connection, { id, name });
    connection.send(encodeWelcome(id, this.#tick));
    this.#sendRoster();
  }

  #dismiss(connection: Connection, code: CloseCode): void {
    connection.close(code);
    this.leave(connection);
  }

  #freeId(): number {
    const taken = new Set(Array.from(this.#players.values(), (player) => player.id));
    let id = 0;
    while (taken.has(id)) {
      id += 1;
    }
    return id;
  }

  #sendRoster(): void {
    const packet = encodeRoster([...this.#players.values()]);
    for (const connection of this.#players.keys()) {
      connection.send(packet);
    }
  }
}
