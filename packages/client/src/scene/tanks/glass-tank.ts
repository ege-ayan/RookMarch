import { tankBuild } from "@rookmarch/shared/vehicles/tank-builds";
import { type OrganBox, TankOrgan } from "@rookmarch/shared/vehicles/tank-insides";
import type { TankType } from "@rookmarch/shared/vehicles/tank-kinds";
import { type BufferGeometry, Color, DoubleSide, Group, type Material, Mesh, ShaderMaterial } from "three";

import { modelGeometry } from "../solid/box-model.ts";
import { runningGear } from "./running-gear.ts";
import { TANK_MODELS } from "./tank-models.ts";
import { TANK_VOXEL_METRES, type TankPart } from "./tank-parts.ts";

const HULL: TankPart = "hull";
const PARTS = ["hull", "turret", "gun"] as const satisfies readonly TankPart[];

/** What each part of the inside looks like while it works. */
export const ORGAN_COLORS: Readonly<Record<TankOrgan, Color>> = {
  [TankOrgan.engine]: new Color("#5d7f8c"),
  [TankOrgan.leftTrack]: new Color("#4a5a50"),
  [TankOrgan.rightTrack]: new Color("#4a5a50"),
  [TankOrgan.ammunition]: new Color("#8c7d45"),
  [TankOrgan.gun]: new Color("#6d8a7a"),
  [TankOrgan.turret]: new Color("#55706a"),
  [TankOrgan.crew]: new Color("#7f9a62"),
};

/** Tanks whose armour can be looked through, in metres from the middle of their underside. */
export class GlassTank {
  /** The colour of all of them. */
  readonly tint: Color;
  readonly #armour: ShaderMaterial;
  /** By model and part, each made when it is first needed. */
  readonly #shapes = new Map<string, BufferGeometry>();

  constructor(tint: Color) {
    this.tint = tint.clone();
    this.#armour = armourMaterial({ value: this.tint });
  }

  build(type: TankType, turretYaw: number): (Mesh | Group)[] {
    const { gun } = tankBuild(type);
    const [hull, turret, barrel] = PARTS.map((part) => {
      const mesh = new Mesh(this.#shapeOf(type, part), this.#armour);
      mesh.scale.setScalar(TANK_VOXEL_METRES);
      return mesh;
    });
    barrel?.position.set(0, gun.up, -gun.ahead);
    const onRing = [turret, barrel].filter((mesh) => mesh !== undefined);
    return [...(hull === undefined ? [] : [hull]), ...onRing.map((mesh) => onTurret(mesh, type, turretYaw))];
  }

  dispose(): void {
    this.#armour.dispose();
    for (const shape of this.#shapes.values()) {
      shape.dispose();
    }
  }

  #shapeOf({ kind, make }: TankType, part: TankPart): BufferGeometry {
    const name = `${kind} ${make} ${part}`;
    const { gear, ...solids } = TANK_MODELS[kind][make];
    const standing = part === HULL ? runningGear(gear) : [];
    const shape = this.#shapes.get(name) ?? modelGeometry([...solids[part], ...standing]);
    this.#shapes.set(name, shape);
    return shape;
  }
}

/** Something inside a tank. `cube` is one metre long. */
export function organMesh(
  { tank, turretYaw }: { tank: TankType; turretYaw: number },
  { box: { from, to }, isInTurret }: Pick<OrganBox, "box" | "isInTurret">,
  cube: BufferGeometry,
  material: Material,
): Mesh | Group {
  const mesh = new Mesh(cube, material);
  mesh.scale.set(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
  mesh.position.set((from[0] + to[0]) / 2, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2);
  return isInTurret ? onTurret(mesh, tank, turretYaw) : mesh;
}

/** Puts something on the ring of a turret that has turned. */
function onTurret(mesh: Mesh, type: TankType, turretYaw: number): Group {
  const turret = new Group();
  turret.position.set(...tankBuild(type).ring);
  turret.rotation.y = turretYaw;
  turret.add(mesh);
  return turret;
}

/** Clear where it is seen straight on, and bright at its edges, like glass. */
function armourMaterial(tint: { value: Color }): ShaderMaterial {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    uniforms: { tint },
    vertexShader: /* glsl */ `
      out float vEdge;
      void main() {
        vec4 seen = modelViewMatrix * vec4(position, 1.0);
        vec3 facing = normalize(normalMatrix * normal);
        vEdge = 1.0 - abs(dot(facing, normalize(seen.xyz)));
        gl_Position = projectionMatrix * seen;
      }
    `,
    fragmentShader: /* glsl */ `
      in float vEdge;
      uniform vec3 tint;
      void main() {
        gl_FragColor = vec4(tint, 0.045 + 0.26 * vEdge * vEdge);
      }
    `,
  });
}
