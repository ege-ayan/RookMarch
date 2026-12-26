/** The other side sent bytes that are not a packet of this protocol. */
export class MalformedPacketError extends Error {
  override readonly name = "MalformedPacketError";
}

/** Reads a packet, little-endian. Reading past its end throws a MalformedPacketError. */
export class ByteReader {
  readonly #view: DataView;
  #offset = 0;

  constructor(packet: Uint8Array) {
    this.#view = new DataView(packet.buffer, packet.byteOffset, packet.byteLength);
  }

  uint8(): number {
    return this.#view.getUint8(this.#advance(1));
  }

  uint16(): number {
    return this.#view.getUint16(this.#advance(2), true);
  }

  uint32(): number {
    return this.#view.getUint32(this.#advance(4), true);
  }

  /** Always a finite number. */
  float32(): number {
    const value = this.#view.getFloat32(this.#advance(4), true);
    if (!Number.isFinite(value)) {
      throw new MalformedPacketError(`${value} is not a finite number.`);
    }
    return value;
  }

  text(): string {
    const units = Array.from({ length: this.uint8() }, () => this.uint16());
    return String.fromCharCode(...units);
  }

  /** Call after the last field: bytes left over mean the packet was not what it seemed. */
  end(): void {
    if (this.#offset !== this.#view.byteLength) {
      throw new MalformedPacketError(`${this.#view.byteLength - this.#offset} bytes left over.`);
    }
  }

  #advance(size: number): number {
    const start = this.#offset;
    if (start + size > this.#view.byteLength) {
      throw new MalformedPacketError(`The packet ends at byte ${this.#view.byteLength}.`);
    }
    this.#offset += size;
    return start;
  }
}
