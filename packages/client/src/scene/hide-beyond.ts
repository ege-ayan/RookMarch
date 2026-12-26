import type { Position } from "@rookmarch/shared/movement/collision";
import { type Mesh, Sphere } from "three";

/** Leaves out the meshes that the haze hides anyway, as they are further away than `metres`. */
export function hideBeyond(meshes: readonly Mesh[], [x, , z]: Position, metres: number): void {
  const bounds = new Sphere();
  for (const mesh of meshes) {
    const { center, radius } = boundsOf(mesh, bounds);
    mesh.visible = Math.hypot(center.x - x, center.z - z) - radius < metres;
  }
}

function boundsOf({ geometry, matrixWorld }: Mesh, bounds: Sphere): Sphere {
  if (geometry.boundingSphere === null) {
    geometry.computeBoundingSphere();
  }
  return bounds.copy(geometry.boundingSphere ?? new Sphere()).applyMatrix4(matrixWorld);
}
