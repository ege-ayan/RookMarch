import type { Position } from "@rookmarch/shared/movement/collision";
import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";
import { Color, PerspectiveCamera, Scene, WebGLRenderer } from "three";

import { blockMaterial } from "./chunks/block-material.ts";
import { ChunksView } from "./chunks/chunks-view.ts";

const SKY = new Color("#b9b38f");
const HAZE_METRES = [70, 230] as const;

/** Where a frame is seen from. Angles are in radians: `yaw` turns left from -z, `pitch` looks up. */
export type Viewpoint = { eyes: Position; yaw: number; pitch: number };

/** What the last frame took to draw. */
export type FrameCost = { drawCalls: number; triangles: number };

/** Draws the world onto a canvas, a frame each time it is asked to. */
export class WorldView {
  readonly #canvas: HTMLCanvasElement;
  readonly #renderer: WebGLRenderer;
  readonly #scene = new Scene();
  /** 50 degrees upright is about 80 across on a wide screen. */
  readonly #camera = new PerspectiveCamera(50, 1, 0.05, HAZE_METRES[1] + 10);
  readonly #chunks: ChunksView;
  readonly #resizes: ResizeObserver;
  #renderHeight: number;

  /** The scene is drawn `renderHeight` pixels high and scaled up unsmoothed: the pixelated look. */
  constructor(canvas: HTMLCanvasElement, world: VoxelWorld, renderHeight: number) {
    this.#canvas = canvas;
    this.#renderHeight = renderHeight;
    this.#renderer = new WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
    this.#scene.background = SKY;
    this.#chunks = new ChunksView(world, blockMaterial(SKY, HAZE_METRES));
    this.#scene.add(this.#chunks.group);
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

  draw({ eyes, yaw, pitch }: Viewpoint): FrameCost {
    this.#camera.position.set(...eyes);
    this.#camera.rotation.set(pitch, yaw, 0);
    this.#renderer.render(this.#scene, this.#camera);
    const { calls, triangles } = this.#renderer.info.render;
    return { drawCalls: calls, triangles };
  }

  dispose(): void {
    this.#resizes.disconnect();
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
