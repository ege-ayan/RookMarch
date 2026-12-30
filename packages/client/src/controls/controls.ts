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
  pointOut: "KeyT",
  light: "KeyL",
} as const;

const SLOT_KEYS = [
  [Key.firstSlot, Slot.first],
  [Key.secondSlot, Slot.second],
  [Key.bladeSlot, Slot.blade],
] as const;

/** What a player could light now. */
export const Lamp = {
  /** By day, and in the seat of a gunner. */
  none: "none",
  torch: "torch",
  /** The same torch among the dead, who find everybody anyway. */
  nightTorch: "nightTorch",
  headlamps: "headlamps",
} as const;
export type Lamp = (typeof Lamp)[keyof typeof Lamp];

/** Named like keys, so that both are held in one set. */
const Button = { fire: "Mouse0", pointOut: "Mouse1", aim: "Mouse2" } as const;

const GAME_KEYS: ReadonlySet<string> = new Set(Object.values(Key));

const DIGIT = /^Digit([1-9])$/;

const RADIANS_PER_PIXEL = 0.0022;
/** A shot throws the view up. This share of it comes back down by itself. */
const RECOVERED_SHARE = 0.65;
/** This share of what is to come back is left after a second. */
const RECOVERY_LEFT_PER_SECOND = 1e-5;

/** Just short of straight up, where left and right lose their meaning. */
const MAX_PITCH = Math.PI / 2 - 0.01;

/** Browsers use it to end a lock, and do not count it as a wish to get one back. */
const ESCAPE = "Escape";
/** What browsers call it when the system cannot tell how the mouse itself moves. */
const NOT_SUPPORTED = "NotSupportedError";
/** Says that the page is being played on, so that the pointer of the browser is not to be seen. */
const STEERING = "data-steering";

/**
 * Keyboard and mouse. They steer from `steer` on until the lock of the pointer ends. For about a second after that no
 * browser grants another lock. Whoever is back sooner steers without one until they press something.
 */
export class Controls {
  yaw = 0;
  pitch = 0;
  /** Multiplies how far the view turns with the mouse. */
  sensitivity: number;
  /** How much the view is magnified. The mouse turns it that much slower. */
  zoom = 1;
  /** The number keys mean something else than weapons. */
  isChoosing = false;
  lamp: Lamp = Lamp.none;
  /** A torch gives away whoever does not expect it. Nobody gets far without headlamps. */
  readonly #lit: Record<Lamp, boolean> = {
    [Lamp.none]: false,
    [Lamp.torch]: false,
    [Lamp.nightTorch]: true,
    [Lamp.headlamps]: true,
  };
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
  readonly #onSteering: (isSteering: boolean) => void;
  #isSteering = false;
  readonly #ended = new AbortController();

  constructor(
    { canvas, pointer }: { canvas: HTMLCanvasElement; pointer: Pointer },
    sensitivity: number,
    onSteering: (isSteering: boolean) => void,
  ) {
    this.#canvas = canvas;
    this.#pointer = pointer;
    this.sensitivity = sensitivity;
    this.#onSteering = onSteering;
    const { signal } = this.#ended;
    document.addEventListener(
      "pointerlockchange",
      () => {
        this.#setSteering(this.#isLocked);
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
        if (this.#isSteering) {
          this.#hear(event);
        }
      },
      { signal },
    );
    document.addEventListener(
      "mousedown",
      ({ button }) => {
        if (!this.#isSteering) {
          return;
        }
        this.#regainLock();
        if (`Mouse${button}` === Button.pointOut) {
          this.#tapped.add(Key.pointOut);
        } else if (this.#pointer.isShown) {
          this.#click(button);
        } else {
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
    // Without a lock the browser's own pointer lies somewhere, unseen.
    window.addEventListener(
      "click",
      (event) => {
        if (this.#isSteering && event.isTrusted) {
          event.preventDefault();
          event.stopImmediatePropagation();
        }
      },
      { signal, capture: true },
    );
    // Keys let go in another window are never reported.
    window.addEventListener(
      "blur",
      () => {
        this.#release();
        if (!this.#isLocked) {
          this.#setSteering(false);
        }
      },
      { signal },
    );
  }

  get isSteering(): boolean {
    return this.#isSteering;
  }

  /** Whether the lamp that the player could light is lit. */
  get isLit(): boolean {
    return this.#lit[this.lamp];
  }

  /** What the player could light and has not. */
  get unlit(): Exclude<Lamp, "none"> | null {
    return this.lamp === Lamp.none || this.isLit ? null : this.lamp;
  }

  get wantsScores(): boolean {
    return this.#held.has(Key.scores);
  }

  steer(): void {
    this.#setSteering(true);
    this.#regainLock();
  }

  letGo(): void {
    this.#setSteering(false);
    if (this.#isLocked) {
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

  /** Whether a pilot wanted to look out of their cockpit, or to leave it again, since this was last asked. */
  takeViewChange(): boolean {
    return this.#tapped.delete(Key.melee);
  }

  /** Whether the player wanted to show their team something since this was last asked. */
  takePointingOut(): boolean {
    return this.#tapped.delete(Key.pointOut);
  }

  /** Whether the key to come back at night was pressed since this was last asked. */
  takeRespawn(): boolean {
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
      light: this.isLit,
    };
  }

  dispose(): void {
    this.#ended.abort();
    this.letGo();
  }

  #slot(): Slot {
    if (this.isChoosing) {
      return Slot.none;
    }
    return SLOT_KEYS.find(([key]) => this.#isAsked(key))?.[1] ?? Slot.none;
  }

  get #isLocked(): boolean {
    return document.pointerLockElement === this.#canvas;
  }

  #setSteering(isSteering: boolean): void {
    this.#release();
    if (isSteering !== this.#isSteering) {
      this.#isSteering = isSteering;
      document.documentElement.toggleAttribute(STEERING, isSteering);
      this.#onSteering(isSteering);
    }
  }

  #regainLock(): void {
    if (!this.#isLocked) {
      this.#lock().catch((error: unknown) => {
        // The next key or button asks again.
        console.warn(error);
      });
    }
  }

  /**
   * Follows the mouse itself and not the pointer that it moves. A browser keeps a locked pointer in place by putting it
   * back, and on Windows that now and then counts as a movement across half of the window. It is not accelerated either.
   */
  async #lock(): Promise<void> {
    try {
      await this.#canvas.requestPointerLock({ unadjustedMovement: true });
    } catch (error) {
      if (!(error instanceof DOMException) || error.name !== NOT_SUPPORTED) {
        throw error;
      }
      await this.#canvas.requestPointerLock();
    }
  }

  #turn({ movementX, movementY, timeStamp }: MouseEvent): void {
    if (!this.#isSteering) {
      return;
    }
    if (this.#pointer.isShown) {
      this.#pointer.follow({ right: movementX, down: movementY, at: timeStamp });
      return;
    }
    const scale = (RADIANS_PER_PIXEL * this.sensitivity) / this.zoom;
    this.yaw -= movementX * scale;
    this.pitch = withinReach(this.pitch - movementY * scale);
  }

  #hear(event: KeyboardEvent): void {
    const { code, repeat } = event;
    if (code === ESCAPE) {
      this.letGo();
      return;
    }
    this.#regainLock();
    const digit = DIGIT.exec(code)?.[1];
    if (digit !== undefined) {
      this.#number = Number(digit);
    }
    if (!GAME_KEYS.has(code)) {
      return;
    }
    event.preventDefault();
    if (!repeat) {
      this.#tapped.add(code);
    }
    if (code === Key.light && !repeat && this.lamp !== Lamp.none) {
      this.#lit[this.lamp] = !this.isLit;
    }
    // A number that has chosen a vehicle is still held once its driver sits in it, and must not move them.
    const isSpent = digit !== undefined && (this.isChoosing || repeat);
    if (!isSpent) {
      this.#press(code);
    }
  }

  #click(button: number): void {
    // On the map itself there is nothing else that a click could mean.
    if (`Mouse${button}` === Button.fire && !this.#pointer.click()) {
      this.#tapped.add(Key.pointOut);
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
