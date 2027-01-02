import { type PlayerInput, Slot } from "@rookmarch/shared/movement/player";

import { RADIANS_PER_STEP } from "../settings/sensitivity.ts";
import type { Settings } from "../settings/settings.ts";
import { Action, buttonCode, type KeyBindings } from "./key-bindings.ts";
import type { Pointer } from "./pointer.ts";
import { SteadyMouse } from "./steady-mouse.ts";

const SLOT_KEYS = [
  ["Digit1", Slot.first],
  ["Digit2", Slot.second],
  ["Digit3", Slot.blade],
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

const LEFT_BUTTON = 0;
/** Shows the team something too, unless the player has another use for it. */
const SPARE_BUTTON = buttonCode(1);

const DIGIT = /^Digit([1-9])$/;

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

export type Handling = Pick<Settings, "sensitivity" | "aimSensitivity" | "keys">;

/**
 * Keyboard and mouse. They steer from `steer` on until the lock of the pointer ends. For about a second after that no
 * browser grants another lock. Whoever is back sooner steers without one until they press something.
 */
export class Controls {
  yaw = 0;
  pitch = 0;
  /** How much the view is magnified. The mouse turns it that much slower. */
  zoom = 1;
  /** The number keys mean something else than weapons. */
  isChoosing = false;
  /** The player has no weapon in their hands, and a click means something else than a shot. */
  isBuilding = false;
  lamp: Lamp = Lamp.none;
  /** A torch gives away whoever does not expect it. Nobody gets far without headlamps. */
  readonly #lit: Record<Lamp, boolean> = {
    [Lamp.none]: false,
    [Lamp.torch]: false,
    [Lamp.nightTorch]: true,
    [Lamp.headlamps]: true,
  };
  #handling: Handling;
  readonly #pointer: Pointer;
  readonly #mouse = new SteadyMouse();
  /** Whether the mouse last moved the pointer, and not the view. */
  #movesPointer = false;
  readonly #canvas: HTMLCanvasElement;
  readonly #held = new Set<string>();
  /** What was pressed since `taken`, even if it was let go at once. */
  readonly #pressed = new Set<string>();
  /** The last number that was pressed and not asked for yet. */
  #number: number | null = null;
  /** Keys that were pressed since they were last asked for, however long ago. */
  readonly #tapped = new Set<string>();
  #isLying = false;
  /** Radians that the view still sinks after shots. */
  #recovery = 0;
  readonly #onSteering: (isSteering: boolean) => void;
  #isSteering = false;
  readonly #ended = new AbortController();

  constructor(
    { canvas, pointer }: { canvas: HTMLCanvasElement; pointer: Pointer },
    handling: Handling,
    onSteering: (isSteering: boolean) => void,
  ) {
    this.#canvas = canvas;
    this.#pointer = pointer;
    this.#handling = handling;
    pointer.haste = Math.min(1, handling.sensitivity);
    this.#onSteering = onSteering;
    const { signal } = this.#ended;
    document.addEventListener(
      "pointerlockchange",
      () => {
        this.#mouse.lose();
        this.#setSteering(this.#isLocked);
      },
      { signal },
    );
    // Without a lock the mouse can leave the page, and comes back somewhere else.
    document.documentElement.addEventListener(
      "mouseleave",
      () => {
        this.#mouse.lose();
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
      (event) => {
        if (this.#isSteering) {
          this.#hearButton(event);
        }
      },
      { signal },
    );
    document.addEventListener(
      "mouseup",
      (event) => {
        this.#held.delete(buttonCode(event.button));
        if (this.#isSteering) {
          // Some browsers go back a page with one of the buttons at the side.
          event.preventDefault();
        }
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

  /** Goes by these settings from now on. */
  apply(handling: Handling): void {
    this.#handling = handling;
    this.#pointer.haste = Math.min(1, handling.sensitivity);
  }

  get #keys(): KeyBindings {
    return this.#handling.keys;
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
    return this.#held.has(this.#keys.scores);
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
    return this.#tapped.delete(this.#keys.use);
  }

  /** Whether the player wanted to fire, or to load, since this was last asked. */
  takeClicks(): { fire: boolean; reload: boolean } {
    return { fire: this.#tapped.delete(this.#keys.fire), reload: this.#tapped.delete(this.#keys.reload) };
  }

  /** Whether the key for the map was pressed since this was last asked. */
  takeMap(): boolean {
    return this.#tapped.delete(this.#keys.map);
  }

  /** Whether a pilot wanted to look out of their cockpit, or to leave it again, since this was last asked. */
  takeViewChange(): boolean {
    return this.#tapped.delete(this.#keys.melee);
  }

  /** Whether the player wanted to show their team something since this was last asked. */
  takePointingOut(): boolean {
    return this.#tapped.delete(this.#keys.pointOut);
  }

  /** Whether the key to come back at night was pressed since this was last asked. */
  takeRespawn(): boolean {
    return this.#tapped.delete(this.#keys.jump);
  }

  /** Stands from now on, until the player wants to lie down again. */
  getUp(): void {
    this.#isLying = false;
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
      forward: this.#axis(Action.forward, Action.back),
      right: this.#axis(Action.right, Action.left),
      yaw: this.yaw,
      pitch: this.pitch,
      jump: this.#isAsked(Action.jump),
      sprint: this.#isHeld(Action.sprint),
      crouch: this.#isHeld(Action.crouch),
      prone: this.#isLying,
      fire: !this.isBuilding && this.#isAsked(Action.fire),
      aim: !this.isBuilding && this.#isHeld(Action.aim),
      reload: !this.isBuilding && this.#isAsked(Action.reload),
      use: this.#isAsked(Action.use),
      utility: this.#isAsked(Action.utility),
      melee: this.#isAsked(Action.melee),
      lean: this.#axis(Action.leanRight, Action.leanLeft),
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
    return SLOT_KEYS.find(([code]) => this.#held.has(code) || this.#pressed.has(code))?.[1] ?? Slot.none;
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
    const { isShown } = this.#pointer;
    if (isShown !== this.#movesPointer) {
      this.#movesPointer = isShown;
      this.#mouse.turnToAnother();
    }
    const movement = this.#mouse.follow({ right: movementX, down: movementY, at: timeStamp });
    if (movement === null) {
      return;
    }
    if (isShown) {
      this.#pointer.follow(movement);
      return;
    }
    const { sensitivity, aimSensitivity } = this.#handling;
    const share = this.#isHeld(Action.aim) ? aimSensitivity : 1;
    const scale = (RADIANS_PER_STEP * sensitivity * share) / this.zoom;
    this.yaw -= movement.right * scale;
    this.pitch = withinReach(this.pitch - movement.down * scale);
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
    const isOfGame = digit !== undefined || Object.values(this.#keys).includes(code);
    if (!isOfGame) {
      return;
    }
    event.preventDefault();
    if (!repeat) {
      this.#tapped.add(code);
      this.#light(code);
    }
    // A number that has chosen a vehicle is still held once its driver sits in it, and must not move them.
    const isSpent = digit !== undefined && (this.isChoosing || repeat);
    if (!(isSpent || this.#changesPosture(code, repeat))) {
      this.#press(code);
    }
  }

  #hearButton(event: MouseEvent): void {
    const code = buttonCode(event.button);
    event.preventDefault();
    this.#regainLock();
    const isSpare = code === SPARE_BUTTON && !Object.values(this.#keys).includes(code);
    if (this.#pointer.isShown && event.button === LEFT_BUTTON) {
      this.#click();
      return;
    }
    this.#tapped.add(isSpare ? this.#keys.pointOut : code);
    if (!this.#pointer.isShown) {
      this.#light(code);
      if (!this.#changesPosture(code, false)) {
        this.#press(code);
      }
    }
  }

  #click(): void {
    // On the map itself there is nothing else that a click could mean.
    if (!this.#pointer.click()) {
      this.#tapped.add(this.#keys.pointOut);
    }
  }

  #light(code: string): void {
    if (code === this.#keys.light && this.lamp !== Lamp.none) {
      this.#lit[this.lamp] = !this.isLit;
    }
  }

  /** Whoever lies gets up by any key that only makes sense on their feet. A jump means nothing else until it is let go. */
  #changesPosture(code: string, isRepeated: boolean): boolean {
    const { prone, jump, crouch, sprint } = this.#keys;
    if (code === prone) {
      this.#isLying = isRepeated ? this.#isLying : !this.#isLying;
      return true;
    }
    const wasLying = this.#isLying;
    this.#isLying &&= ![jump, crouch, sprint].includes(code);
    return code === jump && (wasLying || (isRepeated && !this.#held.has(code)));
  }

  #press(key: string): void {
    this.#held.add(key);
    this.#pressed.add(key);
  }

  #release(): void {
    this.#held.clear();
    this.#pressed.clear();
  }

  /** Whether it is done for as long as the key is down. */
  #isHeld(action: Action): boolean {
    return this.#held.has(this.#keys[action]);
  }

  /** The same, or whether the key was pressed for a moment. */
  #isAsked(action: Action): boolean {
    return this.#isHeld(action) || this.#pressed.has(this.#keys[action]);
  }

  #axis(positive: Action, negative: Action): number {
    return Number(this.#isHeld(positive)) - Number(this.#isHeld(negative));
  }
}

function withinReach(pitch: number): number {
  return Math.min(MAX_PITCH, Math.max(-MAX_PITCH, pitch));
}
