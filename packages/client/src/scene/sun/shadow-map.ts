import type { Scene } from "three";
import {
  type Box3,
  DepthTexture,
  LessEqualCompare,
  LinearFilter,
  Matrix4,
  OrthographicCamera,
  RedFormat,
  UnsignedIntType,
  Vector3,
  type WebGLRenderer,
  WebGLRenderTarget,
} from "three";

import { SUNWARD } from "./sunlight.ts";

/** From the cube that a camera sees to shares of its picture. */
const TO_SHARES = new Matrix4().makeScale(0.5, 0.5, 0.5).setPosition(0.5, 0.5, 0.5);

/** What the sun sees of the world: whatever lies behind that is in the shade. */
export class ShadowMap {
  /** From a place in the world to one in the map, with its distance from the sun. */
  readonly intoMap = new Matrix4();
  readonly #camera = new OrthographicCamera();
  readonly #target: WebGLRenderTarget;
  readonly depths: DepthTexture;

  constructor(width: number, height: number) {
    this.depths = new DepthTexture(width, height, UnsignedIntType);
    this.depths.compareFunction = LessEqualCompare;
    this.depths.minFilter = LinearFilter;
    this.depths.magFilter = LinearFilter;
    this.#target = new WebGLRenderTarget(width, height, { depthTexture: this.depths, format: RedFormat });
    // Its picture lies along the longer side of the world.
    this.#camera.up.crossVectors(SUNWARD, new Vector3(1, 0, 0));
    this.#camera.lookAt(SUNWARD.clone().negate());
    this.#camera.updateMatrixWorld();
  }

  /** Draws only what is on this layer. */
  set layer(layer: number) {
    this.#camera.layers.set(layer);
  }

  /** Takes in all of a box. */
  frame(box: Box3): void {
    const { min, max } = box.clone().applyMatrix4(this.#camera.matrixWorldInverse);
    this.#look(min, max);
  }

  /** Takes in whatever shades a square around a place, or stands in it. Its shadows do not crawl as it moves. */
  follow(middle: Vector3, halfMetres: number, reach: number): void {
    const { x, y, z } = middle.clone().applyMatrix4(this.#camera.matrixWorldInverse);
    const texel = (halfMetres * 2) / this.#target.width;
    const [right, up] = [Math.round(x / texel) * texel, Math.round(y / texel) * texel];
    this.#look(
      new Vector3(right - halfMetres, up - halfMetres, z - reach),
      new Vector3(right + halfMetres, up + halfMetres, z + reach),
    );
  }

  draw(renderer: WebGLRenderer, scene: Scene): void {
    renderer.setRenderTarget(this.#target);
    renderer.clear();
    renderer.render(scene, this.#camera);
    renderer.setRenderTarget(null);
  }

  dispose(): void {
    this.#target.dispose();
    this.depths.dispose();
  }

  #look(min: Vector3, max: Vector3): void {
    this.#camera.left = min.x;
    this.#camera.right = max.x;
    this.#camera.bottom = min.y;
    this.#camera.top = max.y;
    this.#camera.near = -max.z;
    this.#camera.far = -min.z;
    this.#camera.updateProjectionMatrix();
    this.intoMap.copy(TO_SHARES).multiply(this.#camera.projectionMatrix).multiply(this.#camera.matrixWorldInverse);
  }
}
