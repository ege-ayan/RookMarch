import type { Position } from "@rookmarch/shared/movement/collision";
import type { PlayerPose } from "@rookmarch/shared/protocol/server-message";
import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";
import { Color, PerspectiveCamera, Scene, Vector3, WebGLRenderer } from "three";

import { blockMaterial } from "./chunks/block-material.ts";
import { ChunksView } from "./chunks/chunks-view.ts";
import type { Haze } from "./finish.ts";
import { SoldiersView } from "./soldiers/soldiers-view.ts";

const HAZE: Haze = { color: new Color("#b9b38f"), metres: [70, 230] };

/** Where a frame is seen from. Angles are in radians: `yaw` turns left from -z, `pitch` looks up. */
export type Viewpoint = { eyes: Position; yaw: number; pitch: number };

/** A place in the picture, in shares of its width and height from the top left. */
export type PicturePlace = { x: number; y: number };

/** What the last frame took to draw. */
export type FrameCost = { drawCalls: number; triangles: number };

/** Draws the world onto a canvas, a frame each time it is asked to. */
export class WorldView {
  readonly #canvas: HTMLCanvasElement;
  readonly #renderer: WebGLRenderer;
  readonly #scene = new Scene();
  /** 50 degrees upright is about 80 across on a wide screen. */
  readonly #camera = new PerspectiveCamera(50, 1, 0.05, HAZE.metres[1] + 10);
  readonly #chunks: ChunksView;
  readonly #soldiers = new SoldiersView(HAZE);
  readonly #resizes: ResizeObserver;
  #renderHeight: number;

  /** The scene is drawn `renderHeight` pixels high and scaled up unsmoothed: the pixelated look. */
  constructor(canvas: HTMLCanvasElement, world: VoxelWorld, renderHeight: number) {
    this.#canvas = canvas;
    this.#renderHeight = renderHeight;
    this.#renderer = new WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
    this.#scene.background = HAZE.color;
    this.#chunks = new ChunksView(world, blockMaterial(HAZE));
    this.#scene.add(this.#chunks.group, this.#soldiers.group);
    this.#camera.rotation.order = "YXZ";
    this.#resizes = new ResizeObserver(() => {
      this.#fit();
    });
    this.#resizes.observe(canvas);
    this.#fit();
  }

  /** Settles once the whole world is shown. */
  complete(): Promise<void> {
    return this.#chunks.complete();
  }

  setRenderHeight(pixels: number): void {
    this.#renderHeight = pixels;
    this.#fit();
  }

  /** Draws a frame that is shown `seconds` after the last one. */
  draw({ eyes, yaw, pitch }: Viewpoint, soldiers: readonly PlayerPose[], seconds: number): FrameCost {
    this.#soldiers.show(soldiers, seconds);
    this.#camera.position.set(...eyes);
    this.#camera.rotation.set(pitch, yaw, 0);
    this.#renderer.render(this.#scene, this.#camera);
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
    this.#camera.updateProjectionMatrix();
    this.#renderer.setSize(Math.round(this.#renderHeight * this.#camera.aspect), this.#renderHeight, false);
  }
}
