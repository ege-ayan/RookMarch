/** Writes a packet, little-endian. A value its field cannot hold throws rather than wraps around. */
export class ByteWriter {
  readonly #view: DataView<ArrayBuffer>;
  #offset = 0;

  constructor(capacity: number) {
    this.#view = new DataView(new ArrayBuffer(capacity));
  }

  uint8(value: number): this {
    this.#view.setUint8(this.#advance(1), within(value, 0xff));
    return this;
  }

  uint16(value: number): this {
    this.#view.setUint16(this.#advance(2), within(value, 0xffff), true);
    return this;
  }

  uint32(value: number): this {
    this.#view.setUint32(this.#advance(4), within(value, 0xffffffff), true);
    return this;
  }

  float32(value: number): this {
    this.#view.setFloat32(this.#advance(4), value, true);
    return this;
  }

  /** At most 255 UTF-16 code units. */
  text(value: string): this {
    this.uint8(value.length);
    for (let index = 0; index < value.length; index += 1) {
      this.uint16(value.charCodeAt(index));
    }
    return this;
  }

  finish(): Uint8Array<ArrayBuffer> {
    return new Uint8Array(this.#view.buffer, 0, this.#offset);
  }

  #advance(size: number): number {
    const start = this.#offset;
    this.#offset += size;
    return start;
  }
}

function within(value: number, max: number): number {
  if (!Number.isInteger(value) || value < 0 || value > max) {
    throw new RangeError(`${value} is not a whole number from 0 to ${max}.`);
  }
  return value;
}
