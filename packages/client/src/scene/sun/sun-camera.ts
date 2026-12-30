import {
  DepthTexture,
  LessEqualCompare,
  LinearFilter,
  Matrix4,
  OrthographicCamera,
  RedFormat,
  UnsignedIntType,
  Vector3,
  WebGLRenderTarget,
} from "three";

import { SUNWARD } from "./sunlight.ts";

/** From the cube that a camera sees to shares of its picture. */
export const TO_SHARES = new Matrix4().makeScale(0.5, 0.5, 0.5).setPosition(0.5, 0.5, 0.5);

/** Looks along the light of the sun at what is on a layer. */
export class SunCamera extends OrthographicCamera {
  constructor(layer: number) {
    super();
    this.layers.set(layer);
    // Its picture lies along the longer side of the world.
    this.up.crossVectors(SUNWARD, new Vector3(1, 0, 0));
    this.lookAt(SUNWARD.clone().negate());
    this.updateMatrixWorld();
  }

  /** Takes in a box, which is given as the camera sees it: to the right, up, and towards the sun. */
  frame(min: Vector3, max: Vector3): void {
    this.left = min.x;
    this.right = max.x;
    this.bottom = min.y;
    this.top = max.y;
    this.near = -max.z;
    this.far = -min.z;
    this.updateProjectionMatrix();
  }

  /** From a place in the world to one in the picture, with its distance from the sun, all in shares. */
  intoPicture(): Matrix4 {
    return TO_SHARES.clone().multiply(this.projectionMatrix).multiply(this.matrixWorldInverse);
  }
}

/** Something to draw distances from the sun into, which can be asked whether something else is nearer to it. */
export function shadowTarget(size: number): { target: WebGLRenderTarget; depths: DepthTexture } {
  const depths = new DepthTexture(size, size, UnsignedIntType);
  depths.compareFunction = LessEqualCompare;
  depths.minFilter = LinearFilter;
  depths.magFilter = LinearFilter;
  return { target: new WebGLRenderTarget(size, size, { depthTexture: depths, format: RedFormat }), depths };
}
