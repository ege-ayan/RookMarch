import type { Position } from "@rookmarch/shared/movement/collision";
import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";
import { Color, MathUtils, PerspectiveCamera, Scene, Vector3, WebGLRenderer } from "three";

import { blockMaterial } from "./chunks/block-material.ts";
import { ChunksView } from "./chunks/chunks-view.ts";
import { type Burst, EffectsView, type Streak } from "./effects/effects-view.ts";
import type { Haze } from "./finish.ts";
import { HeldRifle, type RifleHandling } from "./rifle/held-rifle.ts";
import { type ShownSoldier, SoldiersView } from "./soldiers/soldiers-view.ts";

const HAZE: Haze = { color: new Color("#b9b38f"), metres: [70, 230] };

/** Upright degrees that are seen. 50 is about 80 across on a wide screen. */
const FIELD_OF_VIEW = { free: 50, aimed: 32, sprinting: 55 } as const;

/** Where a frame is seen from. Angles are in radians: `yaw` turns left from -z, `pitch` looks up. */
export type Viewpoint = { eyes: Position; yaw: number; pitch: number };

/** What a frame shows. */
export type Frame = {
  viewpoint: Viewpoint;
  soldiers: readonly ShownSoldier[];
  bullets: readonly Streak[];
  /** Null when there is no rifle in front of the eyes. */
  rifle: RifleHandling | null;
  /** Since the last frame. */
  seconds: number;
};

/** A place in the picture, in shares of its width and height from the top left. */
export type PicturePlace = { x: number; y: number };

/** What the last frame took to draw. */
export type FrameCost = { drawCalls: number; triangles: number };

/** Draws the world onto a canvas, a frame each time it is asked to. */
export class WorldView {
  readonly #canvas: HTMLCanvasElement;
  readonly #renderer: WebGLRenderer;
  readonly #scene = new Scene();
  /** What is held close to the eyes. Drawn over the world, so that it never sticks into a wall. */
  readonly #foreground = new Scene();
  readonly #camera = new PerspectiveCamera(FIELD_OF_VIEW.free, 1, 0.05, HAZE.metres[1] + 10);
  readonly #chunks: ChunksView;
  readonly #soldiers = new SoldiersView(HAZE);
  readonly #effects = new EffectsView(HAZE);
  readonly #rifle = new HeldRifle(HAZE);
  readonly #resizes: ResizeObserver;
  #renderHeight: number;

  /** The scene is drawn `renderHeight` pixels high and scaled up unsmoothed: the pixelated look. */
  constructor(canvas: HTMLCanvasElement, world: VoxelWorld, renderHeight: number) {
    this.#canvas = canvas;
    this.#renderHeight = renderHeight;
    this.#renderer = new WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
    this.#renderer.autoClear = false;
    this.#renderer.info.autoReset = false;
    this.#scene.background = HAZE.color;
    this.#chunks = new ChunksView(world, blockMaterial(HAZE));
    this.#scene.add(this.#chunks.group, this.#soldiers.group, this.#effects.mesh);
    this.#foreground.add(this.#rifle.group);
    this.#camera.rotation.order = "YXZ";
    this.#resizes = new ResizeObserver(() => {
      this.#fit();
    });
    this.#resizes.observe(canvas);
    this.#fit();
  }

  /** How much larger things are seen than without aiming. */
  get zoom(): number {
    const halfHeightAt = (degrees: number): number => Math.tan(MathUtils.degToRad(degrees) / 2);
    return halfHeightAt(FIELD_OF_VIEW.free) / halfHeightAt(this.#camera.fov);
  }

  /** Settles once the whole world is shown. */
  complete(): Promise<void> {
    return this.#chunks.complete();
  }

  setRenderHeight(pixels: number): void {
    this.#renderHeight = pixels;
    this.#fit();
  }

  burst(burst: Burst): void {
    this.#effects.burst(burst);
  }

  /** Lets the rifle in front of the eyes kick. */
  fireRifle(): void {
    this.#rifle.fire();
  }

  draw({ viewpoint: { eyes, yaw, pitch }, soldiers, bullets, rifle, seconds }: Frame): FrameCost {
    this.#soldiers.show(soldiers, seconds);
    this.#effects.show(bullets, seconds);
    this.#rifle.show(rifle, seconds);
    this.#camera.position.set(...eyes);
    this.#camera.rotation.set(pitch, yaw, 0);
    const unaimed = MathUtils.lerp(FIELD_OF_VIEW.free, FIELD_OF_VIEW.sprinting, this.#rifle.sprint);
    this.#camera.fov = MathUtils.lerp(unaimed, FIELD_OF_VIEW.aimed, this.#rifle.aim);
    this.#camera.updateProjectionMatrix();
    this.#rifle.follow(this.#camera);
    this.#renderer.info.reset();
    this.#renderer.clear();
    this.#renderer.render(this.#scene, this.#camera);
    this.#renderer.clearDepth();
    this.#renderer.render(this.#foreground, this.#camera);
    const { calls, triangles } = this.#renderer.info.render;
    return { drawCalls: calls, triangles };
  }

  /** Where a place in the world lies in the last frame, or null when it is outside of it. */
  inPicture(place: Position): PicturePlace | null {
    const { x, y, z } = new Vector3(...place).project(this.#camera);
    const isInside = Math.abs(x) <= 1 && Math.abs(y) <= 1 && Math.abs(z) <= 1;
    return isInside ? { x: (1 + x) / 2, y: (1 - y) / 2 } : null;
  }

  dispose(): void {
    this.#resizes.disconnect();
    this.#rifle.dispose();
    this.#effects.dispose();
    this.#soldiers.dispose();
    this.#chunks.dispose();
    this.#renderer.dispose();
  }

  #fit(): void {
    const { clientWidth, clientHeight } = this.#canvas;
    if (clientWidth === 0 || clientHeight === 0) {
      return;
    }
    this.#camera.aspect = clientWidth / clientHeight;
    this.#renderer.setSize(Math.round(this.#renderHeight * this.#camera.aspect), this.#renderHeight, false);
  }
}
