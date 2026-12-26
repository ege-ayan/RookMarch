import type { CloseCode } from "@rookmarch/shared/protocol/close-code";

import type { Connection } from "../match/match-room.ts";

export class WebSocketConnection implements Connection {
  readonly #socket: WebSocket;

  constructor(socket: WebSocket) {
    this.#socket = socket;
  }

  send(packet: Uint8Array<ArrayBuffer>): void {
    // A socket that is closing has not told the match yet; what it would miss no longer matters.
    if (this.#socket.readyState === WebSocket.OPEN) {
      this.#socket.send(packet);
    }
  }

  close(code: CloseCode): void {
    this.#socket.close(code);
  }
}
