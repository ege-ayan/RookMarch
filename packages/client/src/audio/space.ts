import type { Position } from "@rookmarch/shared/movement/collision";

const METRES_PER_SECOND = 343;
/** Seconds in which the ears follow the player. */
const EARS_SMOOTHNESS = 0.02;
/** Air swallows high tones: after so many metres half of the pitch of a hiss is left. */
const MUFFLING_METRES = 110;
/** Higher than anyone hears, in hertz. */
const CLEAR_HERTZ = 20_000;
/** What comes through a wall: nothing above this pitch, and so much of the rest. */
const WALLED = { hertz: 1300, share: 0.55 } as const;

/** How much of a sound from the side also comes to the ear on the other one, which a browser leaves silent. */
const AROUND_HEAD = 0.24;

/** Whether something solid is between two places. */
export type Walls = (from: Position, to: Position) => boolean;

/** Where a sound goes. `loudness` is what is left of it at the ears, and `delay` how long it takes to them, in seconds. */
export type Outlet = { node: AudioNode; loudness: number; metres: number; delay: number };

/** Where the ears are, and what lies between them and a sound. */
export class Space {
  walls: Walls = () => false;
  readonly #context: AudioContext;
  #ears: Position = [0, 0, 0];

  constructor(context: AudioContext) {
    this.#context = context;
  }

  /** Hears from there from now on. */
  listenFrom(ears: Position, yaw: number): void {
    this.#ears = ears;
    const { listener, currentTime } = this.#context;
    // Firefox knows only the older way to place a listener.
    if (typeof listener.positionX === "undefined") {
      return;
    }
    const follow = (parameter: AudioParam, value: number): void => {
      parameter.setTargetAtTime(value, currentTime, EARS_SMOOTHNESS);
    };
    follow(listener.positionX, ears[0]);
    follow(listener.positionY, ears[1]);
    follow(listener.positionZ, ears[2]);
    follow(listener.forwardX, -Math.sin(yaw));
    follow(listener.forwardZ, -Math.cos(yaw));
  }

  metresTo([x, y, z]: Position): number {
    return Math.hypot(x - this.#ears[0], y - this.#ears[1], z - this.#ears[2]);
  }

  /** What is left of the pitch and the strength of a sound from there. */
  muffling(place: Position): { hertz: number; share: number } {
    const hertz = CLEAR_HERTZ / (1 + this.metresTo(place) / MUFFLING_METRES);
    return this.walls(this.#ears, place)
      ? { hertz: Math.min(hertz, WALLED.hertz), share: WALLED.share }
      : { hertz, share: 1 };
  }

  /** How loud a sound from there is at both ears alike, whichever side it comes from. */
  aroundHead(place: Position, reach: number): number {
    return (AROUND_HEAD * reach) / Math.max(reach, this.metresTo(place));
  }

  /** The way of a sound from there to the ears. It is as loud as it gets up to `reach`, in metres. */
  outlet(place: Position, reach: number, into: AudioNode): Outlet {
    const [positionX, positionY, positionZ] = place;
    const { hertz, share } = this.muffling(place);
    const filter = new BiquadFilterNode(this.#context, { type: "lowpass", frequency: hertz });
    const gain = new GainNode(this.#context, { gain: share });
    const panner = new PannerNode(this.#context, { positionX, positionY, positionZ, refDistance: reach });
    filter.connect(gain).connect(panner).connect(into);
    gain.connect(new GainNode(this.#context, { gain: this.aroundHead(place, reach) })).connect(into);
    const metres = this.metresTo(place);
    const loudness = (share * reach) / Math.max(reach, metres);
    return { node: filter, loudness, metres, delay: metres / METRES_PER_SECOND };
  }
}
