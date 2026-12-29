import type { Position } from "@rookmarch/shared/movement/collision";
import { BLOCK_METRES, WORLD_BLOCKS, WORLD_METRES } from "@rookmarch/shared/world/dimensions";
import {
  Box3,
  type DepthTexture,
  type Matrix4,
  RepeatWrapping,
  type Scene,
  type ShaderMaterial,
  Vector2,
  Vector3,
  type WebGLRenderer,
  type WebGLRenderTarget,
} from "three";

import { cutIntoPages, enteredBy, joined, overlapOf, type Patch, squareAround } from "./patches.ts";
import { SunCamera, shadowTarget } from "./sun-camera.ts";

/** A pixel is less than a seventh of a metre. */
const SIZE = 4096;
/** Shadows of blocks are seen so far around, in metres. */
const AROUND = 270;
const PIXEL_METRES = (AROUND * 2) / SIZE;
/** The map follows the eyes in steps of so many pixels, about 24 m. */
const STEP = 180;
/** About how high the ground lies, in metres. */
const GROUND = 20;

const WORLD = new Box3(new Vector3(), new Vector3(WORLD_METRES.x, WORLD_BLOCKS.y * BLOCK_METRES, WORLD_METRES.z));

/**
 * What the sun sees of the blocks around the eyes. The map repeats over the whole world like a wallpaper, so that what
 * stays in sight stays where it is in it: only what comes into sight or has changed is drawn.
 */
export class LandShadow {
  readonly depths: DepthTexture;
  /** From a place in the world to one in the map, which repeats after every 1, with its distance from the sun. */
  readonly intoMap: Matrix4;
  /** The middle of what is in the map, as `intoMap` gives it. */
  readonly middle = new Vector2();
  readonly #camera: SunCamera;
  readonly #target: WebGLRenderTarget;
  readonly #caster: ShaderMaterial;
  /** From the sun's side of the world to the other. */
  readonly #depth: { min: number; max: number };
  /** Null as long as nothing has been drawn. */
  #square: Patch | null = null;
  #changed: Patch[] = [];

  constructor(layer: number, caster: ShaderMaterial) {
    this.#camera = new SunCamera(layer);
    this.#caster = caster;
    ({ target: this.#target, depths: this.depths } = shadowTarget(SIZE));
    this.depths.wrapS = RepeatWrapping;
    this.depths.wrapT = RepeatWrapping;
    this.#target.scissorTest = true;
    const { min, max } = this.#seen(WORLD);
    this.#depth = { min: min.z, max: max.z };
    this.#frame({ left: 0, bottom: 0, right: SIZE, top: SIZE });
    this.intoMap = this.#camera.intoPicture();
  }

  /** Has everything drawn anew. */
  forget(): void {
    this.#square = null;
  }

  /** The blocks in this part of the world have changed. */
  spoil(part: Box3): void {
    const { min, max } = this.#seen(part);
    this.#changed.push({
      left: Math.floor(min.x / PIXEL_METRES) - 1,
      bottom: Math.floor(min.y / PIXEL_METRES) - 1,
      right: Math.ceil(max.x / PIXEL_METRES) + 1,
      top: Math.ceil(max.y / PIXEL_METRES) + 1,
    });
  }

  /** Whether anything has to be drawn when it is seen from there. */
  isStaleAt(eyes: Position): boolean {
    return this.#changed.length > 0 || this.#squareFor(eyes) !== this.#square;
  }

  /** Brings the map up to date for these eyes. */
  draw(renderer: WebGLRenderer, scene: Scene, eyes: Position): void {
    const square = this.#squareFor(eyes);
    const stale = [...enteredBy(square, this.#square), ...this.#changed];
    this.#square = square;
    this.#changed = [];
    this.middle.set(square.left + SIZE / 2, square.bottom + SIZE / 2).divideScalar(SIZE);
    scene.overrideMaterial = this.#caster;
    for (const patch of joined(stale.flatMap((part) => overlapOf(part, square) ?? []))) {
      for (const page of cutIntoPages(patch, SIZE)) {
        this.#drawPage(renderer, scene, page);
      }
    }
    renderer.setRenderTarget(null);
    scene.overrideMaterial = null;
  }

  dispose(): void {
    this.#target.dispose();
    this.depths.dispose();
    this.#caster.dispose();
  }

  #drawPage(renderer: WebGLRenderer, scene: Scene, page: Patch): void {
    const [x, y] = [
      page.left - Math.floor(page.left / SIZE) * SIZE,
      page.bottom - Math.floor(page.bottom / SIZE) * SIZE,
    ];
    const [width, height] = [page.right - page.left, page.top - page.bottom];
    this.#target.viewport.set(x, y, width, height);
    this.#target.scissor.set(x, y, width, height);
    this.#frame(page);
    renderer.setRenderTarget(this.#target);
    renderer.clear();
    renderer.render(scene, this.#camera);
  }

  #frame({ left, bottom, right, top }: Patch): void {
    this.#camera.frame(
      new Vector3(left * PIXEL_METRES, bottom * PIXEL_METRES, this.#depth.min),
      new Vector3(right * PIXEL_METRES, top * PIXEL_METRES, this.#depth.max),
    );
  }

  /** The same as before until the eyes have moved a step. */
  #squareFor([x, , z]: Position): Patch {
    const middle = new Vector3(x, GROUND, z).applyMatrix4(this.#camera.matrixWorldInverse).divideScalar(PIXEL_METRES);
    const square = squareAround(middle.x, middle.y, SIZE);
    const before = this.#square;
    const isNear =
      before !== null && Math.abs(square.left - before.left) < STEP && Math.abs(square.bottom - before.bottom) < STEP;
    return isNear ? before : square;
  }

  /** The box around a part of the world, as the camera sees it. */
  #seen(part: Box3): Box3 {
    return part.clone().applyMatrix4(this.#camera.matrixWorldInverse);
  }
}
