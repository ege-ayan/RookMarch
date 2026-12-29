import type { DepthTexture, Matrix4, Scene, ShaderMaterial, WebGLRenderer, WebGLRenderTarget } from "three";
import { Vector3 } from "three";

import { SunCamera, shadowTarget } from "./sun-camera.ts";

/** What the sun sees around one place, drawn anew for every frame: whatever lies behind that is in the shade. */
export class ShadowMap {
  readonly depths: DepthTexture;
  readonly #size: number;
  readonly #camera: SunCamera;
  readonly #target: WebGLRenderTarget;
  readonly #caster: ShaderMaterial;

  constructor(size: number, layer: number, caster: ShaderMaterial) {
    this.#size = size;
    this.#camera = new SunCamera(layer);
    this.#caster = caster;
    ({ target: this.#target, depths: this.depths } = shadowTarget(size));
  }

  /** From a place in the world to one in the map, with its distance from the sun. */
  get intoMap(): Matrix4 {
    return this.#camera.intoPicture();
  }

  /** Takes in whatever shades a square around a place, or stands in it. Its shadows do not crawl as it moves. */
  follow(middle: Vector3, halfMetres: number, reach: number): void {
    const { x, y, z } = middle.clone().applyMatrix4(this.#camera.matrixWorldInverse);
    const texel = (halfMetres * 2) / this.#size;
    const [right, up] = [Math.round(x / texel) * texel, Math.round(y / texel) * texel];
    this.#camera.frame(
      new Vector3(right - halfMetres, up - halfMetres, z - reach),
      new Vector3(right + halfMetres, up + halfMetres, z + reach),
    );
  }

  draw(renderer: WebGLRenderer, scene: Scene): void {
    scene.overrideMaterial = this.#caster;
    renderer.setRenderTarget(this.#target);
    renderer.clear();
    renderer.render(scene, this.#camera);
    renderer.setRenderTarget(null);
    scene.overrideMaterial = null;
  }

  dispose(): void {
    this.#target.dispose();
    this.depths.dispose();
    this.#caster.dispose();
  }
}
