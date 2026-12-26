import type { PlayerInput } from "@rookmarch/shared/movement/player";

/** Physical keys, so that they stay in place on every keyboard layout. */
const Key = {
  forward: "KeyW",
  back: "KeyS",
  left: "KeyA",
  right: "KeyD",
  jump: "Space",
  sprint: "ShiftLeft",
  // Not Control, as Control and W together close the tab.
  crouch: "KeyC",
} as const;

const GAME_KEYS: ReadonlySet<string> = new Set(Object.values(Key));

const RADIANS_PER_PIXEL = 0.0022;
/** Just short of straight up, where left and right lose their meaning. */
const MAX_PITCH = Math.PI / 2 - 0.01;

/** Keyboard and mouse. They steer only while the pointer is locked to the canvas. */
export class Controls {
  yaw: number;
  pitch = 0;
  /** Multiplies how far the view turns with the mouse. */
  sensitivity: number;
  readonly #canvas: HTMLCanvasElement;
  readonly #held = new Set<string>();
  readonly #ended = new AbortController();

  constructor(canvas: HTMLCanvasElement, yaw: number, sensitivity: number, onLockChange: (isLocked: boolean) => void) {
    this.#canvas = canvas;
    this.yaw = yaw;
    this.sensitivity = sensitivity;
    const { signal } = this.#ended;
    document.addEventListener(
      "pointerlockchange",
      () => {
        this.#held.clear();
        onLockChange(this.isLocked);
      },
      { signal },
    );
    document.addEventListener(
      "mousemove",
      (event) => {
        this.#turn(event);
      },
      { signal },
    );
    window.addEventListener(
      "keydown",
      (event) => {
        if (this.isLocked && GAME_KEYS.has(event.code)) {
          event.preventDefault();
          this.#held.add(event.code);
        }
      },
      { signal },
    );
    window.addEventListener(
      "keyup",
      (event) => {
        this.#held.delete(event.code);
      },
      { signal },
    );
    // Keys let go in another window are never reported.
    window.addEventListener(
      "blur",
      () => {
        this.#held.clear();
      },
      { signal },
    );
  }

  get isLocked(): boolean {
    return document.pointerLockElement === this.#canvas;
  }

  /** Must follow a click or a key press, or the browser refuses. */
  async lock(): Promise<void> {
    await this.#canvas.requestPointerLock();
  }

  unlock(): void {
    if (this.isLocked) {
      document.exitPointerLock();
    }
  }

  read(): PlayerInput {
    return {
      forward: this.#axis(Key.forward, Key.back),
      right: this.#axis(Key.right, Key.left),
      yaw: this.yaw,
      pitch: this.pitch,
      jump: this.#held.has(Key.jump),
      sprint: this.#held.has(Key.sprint),
      crouch: this.#held.has(Key.crouch),
    };
  }

  dispose(): void {
    this.#ended.abort();
    this.unlock();
  }

  #turn({ movementX, movementY }: MouseEvent): void {
    if (!this.isLocked) {
      return;
    }
    const scale = RADIANS_PER_PIXEL * this.sensitivity;
    this.yaw -= movementX * scale;
    this.pitch = Math.min(MAX_PITCH, Math.max(-MAX_PITCH, this.pitch - movementY * scale));
  }

  #axis(positive: string, negative: string): number {
    return Number(this.#held.has(positive)) - Number(this.#held.has(negative));
  }
}
