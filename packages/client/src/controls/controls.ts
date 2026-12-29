import { type PlayerInput, Slot } from "@rookmarch/shared/movement/player";

import type { Pointer } from "./pointer.ts";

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
  reload: "KeyR",
  use: "KeyF",
  utility: "KeyG",
  melee: "KeyV",
  leanLeft: "KeyQ",
  leanRight: "KeyE",
  firstSlot: "Digit1",
  secondSlot: "Digit2",
  bladeSlot: "Digit3",
  scores: "Tab",
  map: "KeyM",
} as const;

const SLOT_KEYS = [
  [Key.firstSlot, Slot.first],
  [Key.secondSlot, Slot.second],
  [Key.bladeSlot, Slot.blade],
] as const;

/** Named like keys, so that both are held in one set. */
const Button = { fire: "Mouse0", aim: "Mouse2" } as const;

const GAME_KEYS: ReadonlySet<string> = new Set(Object.values(Key));

const DIGIT = /^Digit([1-9])$/;

const RADIANS_PER_PIXEL = 0.0022;
/** A shot throws the view up. This share of it comes back down by itself. */
const RECOVERED_SHARE = 0.65;
/** This share of what is to come back is left after a second. */
const RECOVERY_LEFT_PER_SECOND = 1e-5;

/** Just short of straight up, where left and right lose their meaning. */
const MAX_PITCH = Math.PI / 2 - 0.01;

/** Keyboard and mouse. They steer only while the pointer is locked to the canvas. */
export class Controls {
  yaw = 0;
  pitch = 0;
  /** Multiplies how far the view turns with the mouse. */
  sensitivity: number;
  /** How much the view is magnified. The mouse turns it that much slower. */
  zoom = 1;
  /** The number keys mean something else than weapons. */
  isChoosing = false;
  readonly #pointer: Pointer;
  readonly #canvas: HTMLCanvasElement;
  readonly #held = new Set<string>();
  /** What was pressed since `taken`, even if it was let go at once. */
  readonly #pressed = new Set<string>();
  /** The last number that was pressed and not asked for yet. */
  #number: number | null = null;
  /** Keys that were pressed since they were last asked for, however long ago. */
  readonly #tapped = new Set<string>();
  /** Radians that the view still sinks after shots. */
  #recovery = 0;
  readonly #ended = new AbortController();

  constructor(
    { canvas, pointer }: { canvas: HTMLCanvasElement; pointer: Pointer },
    sensitivity: number,
    onLockChange: (isLocked: boolean) => void,
  ) {
    this.#canvas = canvas;
    this.#pointer = pointer;
    this.sensitivity = sensitivity;
    const { signal } = this.#ended;
    document.addEventListener(
      "pointerlockchange",
      () => {
        this.#release();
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
          if (!event.repeat) {
            this.#tapped.add(event.code);
          }
          // A number that has chosen a vehicle is still held once its driver sits in it, and must not move them.
          const isSpent = DIGIT.test(event.code) && (this.isChoosing || event.repeat);
          if (!isSpent) {
            this.#press(event.code);
          }
        }
        const digit = DIGIT.exec(event.code)?.[1];
        if (this.isLocked && digit !== undefined) {
          this.#number = Number(digit);
        }
      },
      { signal },
    );
    document.addEventListener(
      "mousedown",
      ({ button }) => {
        if (this.#pointer.isShown) {
          this.#click(button);
        } else if (this.isLocked) {
          this.#press(`Mouse${button}`);
        }
      },
      { signal },
    );
    document.addEventListener(
      "mouseup",
      ({ button }) => {
        this.#held.delete(`Mouse${button}`);
      },
      { signal },
    );
    canvas.addEventListener(
      "contextmenu",
      (event) => {
        event.preventDefault();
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
        this.#release();
      },
      { signal },
    );
  }

  get isLocked(): boolean {
    return document.pointerLockElement === this.#canvas;
  }

  get wantsScores(): boolean {
    return this.#held.has(Key.scores);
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

  /** Call when what was read has been played, so that short presses are played exactly once. */
  taken(): void {
    this.#pressed.clear();
  }

  /** The number key that was pressed since this was last asked, or null. */
  takeNumber(): number | null {
    const number = this.#number;
    this.#number = null;
    return number;
  }

  /** Whether the key to use something was pressed since this was last asked. */
  takeUse(): boolean {
    return this.#tapped.delete(Key.use);
  }

  /** Whether the key for the map was pressed since this was last asked. */
  takeMap(): boolean {
    return this.#tapped.delete(Key.map);
  }

  /** Whether the key to go on was pressed since this was last asked. */
  takeSkip(): boolean {
    return this.#tapped.delete(Key.jump);
  }

  /** Looks that way from now on. */
  face(yaw: number, pitch: number): void {
    this.yaw = yaw;
    this.pitch = pitch;
    this.#recovery = 0;
  }

  /** Keeps the view to what the player's gun allows. */
  hold(yaw: number, pitch: number): void {
    this.yaw = yaw;
    this.pitch = pitch;
  }

  /** Throws the view up and aside, in radians. */
  kick(up: number, aside: number): void {
    this.yaw += aside;
    this.pitch = withinReach(this.pitch + up);
    this.#recovery += up * RECOVERED_SHARE;
  }

  /** Lets the view sink back after shots. */
  settle(seconds: number): void {
    const left = this.#recovery * RECOVERY_LEFT_PER_SECOND ** seconds;
    this.pitch = withinReach(this.pitch - (this.#recovery - left));
    this.#recovery = left;
  }

  read(): PlayerInput {
    return {
      forward: this.#axis(Key.forward, Key.back),
      right: this.#axis(Key.right, Key.left),
      yaw: this.yaw,
      pitch: this.pitch,
      jump: this.#isAsked(Key.jump),
      sprint: this.#held.has(Key.sprint),
      crouch: this.#held.has(Key.crouch),
      fire: this.#isAsked(Button.fire),
      aim: this.#held.has(Button.aim),
      reload: this.#isAsked(Key.reload),
      use: this.#isAsked(Key.use),
      utility: this.#isAsked(Key.utility),
      melee: this.#isAsked(Key.melee),
      lean: this.#axis(Key.leanRight, Key.leanLeft),
      slot: this.#slot(),
    };
  }

  dispose(): void {
    this.#ended.abort();
    this.unlock();
  }

  #slot(): Slot {
    if (this.isChoosing) {
      return Slot.none;
    }
    return SLOT_KEYS.find(([key]) => this.#isAsked(key))?.[1] ?? Slot.none;
  }

  #turn({ movementX, movementY }: MouseEvent): void {
    if (!this.isLocked) {
      return;
    }
    if (this.#pointer.isShown) {
      this.#pointer.move(movementX, movementY);
      return;
    }
    const scale = (RADIANS_PER_PIXEL * this.sensitivity) / this.zoom;
    this.yaw -= movementX * scale;
    this.pitch = withinReach(this.pitch - movementY * scale);
  }

  #click(button: number): void {
    if (`Mouse${button}` === Button.fire) {
      this.#pointer.click();
    }
  }

  #press(key: string): void {
    this.#held.add(key);
    this.#pressed.add(key);
  }

  #release(): void {
    this.#held.clear();
    this.#pressed.clear();
  }

  #isAsked(key: string): boolean {
    return this.#held.has(key) || this.#pressed.has(key);
  }

  #axis(positive: string, negative: string): number {
    return Number(this.#held.has(positive)) - Number(this.#held.has(negative));
  }
}

function withinReach(pitch: number): number {
  return Math.min(MAX_PITCH, Math.max(-MAX_PITCH, pitch));
}
