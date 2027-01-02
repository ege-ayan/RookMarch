import { DeviceKind } from "@rookmarch/shared/last-stand/devices";
import type { BuildOrder } from "@rookmarch/shared/last-stand/placing";
import type { Position } from "@rookmarch/shared/movement/collision";
import { Team } from "@rookmarch/shared/team";
import { GUN_TRAITS, GunKind } from "@rookmarch/shared/vehicles/fixed-gun";
import { type BufferGeometry, Group, Mesh, MeshBasicMaterial } from "three";

import { GUN_MODELS, GUN_VOXEL_METRES } from "../guns/gun-models.ts";
import { modelGeometry, type Solid } from "../solid/box-model.ts";
import { DEVICE_MODELS, DEVICE_VOXEL_METRES, DeviceShape } from "./device-models.ts";

/** Something that somebody is about to set up. */
export type Draft = BuildOrder & { isPossible: boolean };

const LOOKS = { possible: "#8fe388", impossible: "#ff5a3c", opacity: 0.42 } as const;

/** Shows where something would stand, and whether it could, before it is set up. */
export class DraftView {
  readonly group = new Group();
  readonly #material = new MeshBasicMaterial({ transparent: true, opacity: LOOKS.opacity, depthWrite: false });
  readonly #shapes = new Map<DeviceKind, Group>();
  readonly #geometries: BufferGeometry[] = [];

  /** Shows this, or nothing for null. */
  show(draft: Draft | null): void {
    this.group.visible = draft !== null;
    if (draft === null) {
      return;
    }
    const { kind, place, yaw, isPossible } = draft;
    const shown = this.#shapes.get(kind) ?? this.#add(kind);
    for (const shape of this.#shapes.values()) {
      shape.visible = shape === shown;
    }
    this.#material.color.set(isPossible ? LOOKS.possible : LOOKS.impossible);
    this.group.position.set(...place);
    this.group.rotation.y = yaw;
  }

  dispose(): void {
    for (const geometry of this.#geometries) {
      geometry.dispose();
    }
    this.#material.dispose();
  }

  #add(kind: DeviceKind): Group {
    const shape = new Group();
    for (const { solids, metres, at } of partsOf(kind)) {
      const geometry = modelGeometry(solids);
      this.#geometries.push(geometry);
      const mesh = new Mesh(geometry, this.#material);
      mesh.scale.setScalar(metres);
      mesh.position.set(...at);
      shape.add(mesh);
    }
    this.#shapes.set(kind, shape);
    this.group.add(shape);
    return shape;
  }
}

/** In one flat colour nobody can tell the guns of the armies apart. */
const GUN = GUN_MODELS[GunKind.machineGun][Team.allies];

type DraftPart = { solids: readonly Solid[]; metres: number; at: Position };

function partsOf(kind: DeviceKind): readonly DraftPart[] {
  const onTheGround = { metres: DEVICE_VOXEL_METRES, at: [0, 0, 0] } as const;
  switch (kind) {
    case DeviceKind.wire:
      return [{ ...onTheGround, solids: DEVICE_MODELS[DeviceShape.wire] }];
    case DeviceKind.barrel:
      return [{ ...onTheGround, solids: DEVICE_MODELS[DeviceShape.barrel] }];
    case DeviceKind.bell:
      return [{ ...onTheGround, solids: DEVICE_MODELS[DeviceShape.bell] }];
    case DeviceKind.machineGun: {
      const onTheMount = { metres: GUN_VOXEL_METRES, at: [0, GUN_TRAITS[GunKind.machineGun].mount, 0] } as const;
      return [
        { metres: GUN_VOXEL_METRES, at: [0, 0, 0], solids: GUN.base },
        { ...onTheMount, solids: GUN.mount },
        { ...onTheMount, solids: GUN.barrel },
      ];
    }
  }
}
