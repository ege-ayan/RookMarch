import { MathUtils } from "three";

import { drawBricks, type Lamp, type Stance } from "./brick-view.ts";
import { Bricks } from "./bricks.ts";
import { Figure } from "./figures.ts";
import { drawStaffMap } from "./staff-map.ts";

type Surface = { land: HTMLCanvasElement; lamp: HTMLElement; bricks: HTMLCanvasElement };

/** Where the figure stands once the menu is there, in shares of the page, and how large its bricks are, in rem. */
const STANDS = { x: 0.7, y: 0.43, brick: 1.75 } as const;
/** Where the loading screen had it: its middle is so many rem above that of the page. */
const LOADED = { x: 0.5, above: 6.85, brick: 0.9 } as const;
const ARRIVAL_SECONDS = 1.15;
/** How far the figure turns after the pointer, and sways by itself, in radians. */
const TURNS = { aside: 0.5, up: 0.26, sway: 0.13, swayRate: 0.55 } as const;
/** How far the light gets, in rem, and how much of the way to the pointer the lamp goes. */
const LAMP = { reach: 21, follows: 0.32, swing: 1.6, swingRate: 0.8 } as const;
/** This share of the way is left after a second. */
const LEFT_PER_SECOND = 0.015;
/** Screens finer than this are not worth the work. */
const FINEST = 2;

/** Everything behind the menu that moves. */
export class BackdropScene {
  readonly #surface: Surface;
  readonly #isStill = matchMedia("(prefers-reduced-motion: reduce)").matches;
  readonly #resizes: ResizeObserver;
  readonly #bricks = new Bricks(Figure.rook);
  #figure: Figure = Figure.rook;
  /** The pointer, in shares of the page, and where the picture has followed it to. */
  #pointer: { x: number; y: number } = STANDS;
  readonly #followed = { x: 0.5, y: 0.42 };
  #arrived: number;
  #age = 0;
  #rem = 16;
  #lastFrameAt = performance.now();
  #nextFrame: number;

  constructor(surface: Surface) {
    this.#surface = surface;
    this.#arrived = this.#isStill ? 1 : 0;
    this.#resizes = new ResizeObserver(() => {
      this.#fit();
    });
    this.#resizes.observe(surface.bricks);
    addEventListener("pointermove", this.#follow);
    this.#nextFrame = requestAnimationFrame(this.#frame);
  }

  show(figure: Figure): void {
    if (figure !== this.#figure) {
      this.#figure = figure;
      this.#bricks.arrange(figure, this.#isStill);
    }
  }

  dispose(): void {
    cancelAnimationFrame(this.#nextFrame);
    this.#resizes.disconnect();
    removeEventListener("pointermove", this.#follow);
  }

  readonly #follow = ({ clientX, clientY }: PointerEvent): void => {
    this.#pointer = { x: clientX / innerWidth, y: clientY / innerHeight };
  };

  #fit(): void {
    const { bricks, land } = this.#surface;
    const ratio = Math.min(devicePixelRatio, FINEST);
    bricks.width = Math.round(innerWidth * ratio);
    bricks.height = Math.round(innerHeight * ratio);
    this.#rem = Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
    drawStaffMap(land);
  }

  readonly #frame = (now: number): void => {
    this.#nextFrame = requestAnimationFrame(this.#frame);
    // A tab that was hidden goes on where it was.
    const seconds = Math.min(0.1, (now - this.#lastFrameAt) / 1000);
    this.#lastFrameAt = now;
    const left = LEFT_PER_SECOND ** seconds;
    this.#followed.x = MathUtils.lerp(this.#pointer.x, this.#followed.x, left);
    this.#followed.y = MathUtils.lerp(this.#pointer.y, this.#followed.y, left);
    if (!this.#isStill) {
      this.#age += seconds;
      this.#arrived = Math.min(1, this.#arrived + seconds / ARRIVAL_SECONDS);
      this.#bricks.advance(seconds);
    }
    this.#draw();
  };

  #draw(): void {
    const { bricks, lamp: shade } = this.#surface;
    const context = bricks.getContext("2d");
    if (context === null) {
      return;
    }
    const lamp = this.#lamp();
    shade.style.translate = `${lamp.x}px ${lamp.y}px`;
    const ratio = bricks.width / innerWidth;
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.clearRect(0, 0, innerWidth, innerHeight);
    drawBricks(context, this.#bricks.shown(), this.#stance(), lamp);
  }

  /** It hangs over the figure, swings a little, and leans towards the pointer. */
  #lamp(): Lamp {
    const { follows, swing, swingRate, reach } = LAMP;
    const x = MathUtils.lerp(STANDS.x, this.#followed.x, follows) * innerWidth;
    const y = MathUtils.lerp(STANDS.y, this.#followed.y, follows) * innerHeight;
    return {
      x: x + Math.sin(this.#age * swingRate) * swing * this.#rem,
      y: y + Math.sin(this.#age * swingRate * 2) * swing * 0.2 * this.#rem,
      reach: reach * this.#rem,
    };
  }

  #stance(): Stance {
    const share = MathUtils.smootherstep(this.#arrived, 0, 1);
    const { aside, up, sway, swayRate } = TURNS;
    const yaw = (this.#followed.x - STANDS.x) * aside * 2 + Math.sin(this.#age * swayRate) * sway;
    const pitch = (STANDS.y - this.#followed.y) * up * 2;
    return {
      x: MathUtils.lerp(LOADED.x, STANDS.x, share) * innerWidth,
      y: MathUtils.lerp(innerHeight / 2 - LOADED.above * this.#rem, STANDS.y * innerHeight, share),
      brick: MathUtils.lerp(LOADED.brick, STANDS.brick, share) * this.#rem,
      yaw: yaw * share,
      pitch: pitch * share,
    };
  }
}
