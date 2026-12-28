import { Object3D } from "three";

/** Something that turns about a place in its parent, given in voxels. */
export function joint(parent: Object3D, x = 0, y = 0, z = 0): Object3D {
  const turning = new Object3D();
  turning.position.set(x, y, z);
  parent.add(turning);
  return turning;
}
