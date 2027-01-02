import type { HandWeapon } from "@rookmarch/shared/combat/arsenal";
import type { DeviceKind } from "@rookmarch/shared/last-stand/devices";
import { Group, type ShaderMaterial } from "three";

import { ModelShelf } from "../solid/model-shelf.ts";
import type { Passing } from "./move.ts";
import { THING_MODELS } from "./thing-models.ts";
import { TOOL_MODELS } from "./tool-models.ts";
import { NOWHERE, type Spot, spotAt } from "./track.ts";
import { WEAPON_MODELS, WEAPON_VOXEL_METRES } from "./weapon-models.ts";
import { WeaponPart } from "./weapon-part.ts";

/** What hinged parts turn about, in voxels from the grip: the front of a shotgun's frame, or the rear end of a lid. */
const HINGES = { below: [0, -1.2, -8.5], above: [0, 1.5, 0] } as const satisfies Record<string, Spot>;
/** What passes by at once at most. */
const MOST_THINGS = 2;

/** Where the parts of a weapon are: moved in voxels, but turned for what is hinged. */
export type PartPlaces = { magazine: Spot; bolt: Spot; hinged: Spot };

/** The weapon itself, whose parts move, and what is put into it. */
export class WeaponRack {
  /** Has its origin at the grip. One unit is a voxel. */
  readonly group = new Group();
  readonly #rest: ModelShelf;
  readonly #parts: Readonly<Record<WeaponPart, { group: Group; shelf: ModelShelf }>>;
  readonly #things: readonly { group: Group; shelf: ModelShelf }[];

  constructor(material: ShaderMaterial) {
    const shelved = (): { group: Group; shelf: ModelShelf } => {
      const group = new Group();
      this.group.add(group);
      return { group, shelf: new ModelShelf(group, material) };
    };
    this.#rest = new ModelShelf(this.group, material);
    this.#parts = {
      [WeaponPart.magazine]: shelved(),
      [WeaponPart.bolt]: shelved(),
      [WeaponPart.hinged]: shelved(),
    };
    this.#things = Array.from({ length: MOST_THINGS }, shelved);
    this.group.scale.setScalar(WEAPON_VOXEL_METRES);
    this.group.rotation.order = "YXZ";
  }

  show(weapon: HandWeapon, places: PartPlaces): void {
    const model = WEAPON_MODELS[weapon];
    this.#rest.show(`${weapon}`, () => model.filter(({ part }) => part === undefined));
    for (const part of Object.values(WeaponPart)) {
      const { shelf } = this.#parts[part];
      if (model.some((box) => box.part === part)) {
        shelf.show(`${weapon}`, () => model.filter((box) => box.part === part));
      } else {
        shelf.hide();
      }
    }
    this.#parts[WeaponPart.magazine].group.position.set(...places.magazine);
    this.#parts[WeaponPart.bolt].group.position.set(...places.bolt);
    this.#hinge(places.hinged);
  }

  /** Shows a tool instead, which has no parts that move. */
  showTool(device: DeviceKind): void {
    this.#rest.show(`tool ${device}`, () => TOOL_MODELS[device]);
    for (const { shelf } of Object.values(this.#parts)) {
      shelf.hide();
    }
  }

  /** Shows what is seen after this share of a movement. */
  pass(passing: readonly Passing[], share: number): void {
    for (const [index, { group, shelf }] of this.#things.entries()) {
      const thing = passing[index];
      if (thing?.during.some(([from, to]) => share >= from && share < to) === true) {
        shelf.show(`${thing.thing}`, () => THING_MODELS[thing.thing]);
        group.position.set(...spotAt(thing.path, share));
      } else {
        shelf.hide();
      }
    }
  }

  dispose(): void {
    this.#rest.dispose();
    for (const { shelf } of [...Object.values(this.#parts), ...this.#things]) {
      shelf.dispose();
    }
  }

  /** Turns what is hinged about its hinge and not about the grip. */
  #hinge(turn: Spot): void {
    const { group } = this.#parts[WeaponPart.hinged];
    const [x, y, z] = turn === NOWHERE || turn[0] < 0 ? HINGES.below : HINGES.above;
    group.rotation.set(...turn);
    group.position.set(-x, -y, -z).applyEuler(group.rotation);
    group.position.set(group.position.x + x, group.position.y + y, group.position.z + z);
  }
}
