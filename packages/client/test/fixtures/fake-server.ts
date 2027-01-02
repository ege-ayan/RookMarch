import { type ClientMessage, decodeClientMessage } from "@rookmarch/shared/protocol/client-message";
import { vi } from "vitest";

/** The other end of the sockets that a test opens. */
export class FakeServer {
  /** Everything that it was told, in order. */
  readonly heard: ClientMessage[] = [];
  #socket: FakeSocket | null = null;

  /** Takes the place of every server until the test lets go of its globals. */
  constructor() {
    const { heard } = this;
    const connect = (socket: FakeSocket): void => {
      this.#socket = socket;
    };
    vi.stubGlobal(
      "WebSocket",
      class extends FakeSocket {
        constructor(url: string) {
          super(url, (packet) => heard.push(decodeClientMessage(packet)));
          connect(this);
        }
      },
    );
    vi.stubGlobal("window", globalThis);
  }

  get address(): string | undefined {
    return this.#socket?.url;
  }

  letIn(): void {
    this.#socket?.open();
  }

  say(...packets: readonly Uint8Array<ArrayBuffer>[]): void {
    for (const packet of packets) {
      this.#socket?.dispatchEvent(new MessageEvent("message", { data: packet.slice().buffer }));
    }
  }

  hangUp(code: number): void {
    this.#socket?.dispatchEvent(Object.assign(new Event("close"), { code }));
  }
}

class FakeSocket extends EventTarget {
  static readonly OPEN = 1;
  readonly url: string;
  readyState = 0;
  readonly #hear: (packet: Uint8Array) => void;

  constructor(url: string, hear: (packet: Uint8Array) => void) {
    super();
    this.url = url;
    this.#hear = hear;
  }

  open(): void {
    this.readyState = FakeSocket.OPEN;
    this.dispatchEvent(new Event("open"));
  }

  send(packet: Uint8Array): void {
    this.#hear(packet);
  }

  close(): void {
    this.readyState = 0;
  }
}
