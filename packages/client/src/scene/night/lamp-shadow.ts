import {
  type DepthTexture,
  type Matrix4,
  PerspectiveCamera,
  type Scene,
  type ShaderMaterial,
  Vector3,
  type WebGLRenderer,
  type WebGLRenderTarget,
} from "three";

import { blockCaster, solidCaster } from "../sun/caster-materials.ts";
import { Layer } from "../sun/sun.ts";
import { shadowTarget, TO_SHARES } from "../sun/sun-camera.ts";
import { type Beam, middleOf } from "./night-light.ts";

const SIZE = 1024;
/** What is nearer to the lamps than this is the vehicle itself, in metres. */
const NEAREST = 0.35;
/** A little more than the beam itself, whose edge is soft. */
const MARGIN = 1.08;

/** What the lamps of one vehicle see: whatever lies behind that stays dark. */
export class LampShadow {
  readonly depths: DepthTexture;
  readonly #target: WebGLRenderTarget;
  readonly #camera = new PerspectiveCamera(60, 1, NEAREST, 100);
  /** Blocks and models are put together differently, so that each needs its own way to be drawn. */
  readonly #casters: readonly { layer: number; caster: ShaderMaterial }[] = [
    { layer: Layer.land, caster: blockCaster() },
    { layer: Layer.moving, caster: solidCaster() },
  ];

  constructor() {
    ({ target: this.#target, depths: this.depths } = shadowTarget(SIZE));
  }

  /** From a place as `viewFrom` sees it to one in the map, with its distance from the lamps. */
  intoMap(fromView: Matrix4): Matrix4 {
    return TO_SHARES.clone()
      .multiply(this.#camera.projectionMatrix)
      .multiply(this.#camera.matrixWorldInverse)
      .multiply(fromView);
  }

  draw(renderer: WebGLRenderer, scene: Scene, { lamps, towards, metres, spread }: Beam): void {
    const [x, y, z] = middleOf(lamps);
    this.#camera.position.set(x, y, z);
    this.#camera.lookAt(new Vector3(x + towards[0], y + towards[1], z + towards[2]));
    this.#camera.fov = ((spread * 2 * 180) / Math.PI) * MARGIN;
    this.#camera.far = metres;
    this.#camera.updateProjectionMatrix();
    this.#camera.updateMatrixWorld();
    renderer.setRenderTarget(this.#target);
    renderer.clear();
    for (const { layer, caster } of this.#casters) {
      this.#camera.layers.set(layer);
      scene.overrideMaterial = caster;
      renderer.render(scene, this.#camera);
    }
    scene.overrideMaterial = null;
    renderer.setRenderTarget(null);
  }

  dispose(): void {
    this.#target.dispose();
    this.depths.dispose();
    for (const { caster } of this.#casters) {
      caster.dispose();
    }
  }
}
