import type { HandWeapon, ThrownWeapon } from "@rookmarch/shared/combat/arsenal";
import { BreachKind } from "@rookmarch/shared/maps/game-map";
import type { Position } from "@rookmarch/shared/movement/collision";
import { ZombieAction, ZombieKind } from "@rookmarch/shared/night/zombie-kinds";
import { ZOMBIE_TRAITS } from "@rookmarch/shared/night/zombie-traits";
import type { Team } from "@rookmarch/shared/team";
import { GUN_TRAITS, GunKind } from "@rookmarch/shared/vehicles/fixed-gun";
import type { PlaneType } from "@rookmarch/shared/vehicles/plane-kinds";
import { planeTraits } from "@rookmarch/shared/vehicles/plane-traits";
import { parkedTank } from "@rookmarch/shared/vehicles/tank";
import type { TankType } from "@rookmarch/shared/vehicles/tank-kinds";
import { tankTraits } from "@rookmarch/shared/vehicles/tank-traits";
import { Group, type Object3D } from "three";

import type { Haze } from "../scene/finish.ts";
import { GunsView } from "../scene/guns/guns-view.ts";
import { PlanesView } from "../scene/planes/planes-view.ts";
import { SoldiersView } from "../scene/soldiers/soldiers-view.ts";
import type { ModelBox } from "../scene/solid/box-model.ts";
import { ModelShelf } from "../scene/solid/model-shelf.ts";
import { solidMaterial } from "../scene/solid/solid-material.ts";
import { TanksView } from "../scene/tanks/tanks-view.ts";
import { thrownModel } from "../scene/weapons/thrown-models.ts";
import { WEAPON_MODELS, WEAPON_VOXEL_METRES } from "../scene/weapons/weapon-models.ts";
import { ZombiesView } from "../scene/zombies/zombies-view.ts";

/**
 * What a camera has to keep in the picture: a ball around the middle of an exhibit, in metres. `height` is how far
 * up and down in it the exhibit really goes. `floor` is the radius of what it stands on, 0 for whatever hangs in the
 * air.
 */
export type Framing = { middle: Position; radius: number; height: number; floor: number };

/** Puts exhibits of one type on the stage. */
export type StageHand<Shown> = {
  readonly group: Object3D;
  /** Called for every frame, `seconds` after the last one and `age` after the first. */
  show: (shown: Shown, seconds: number, age: number) => Framing;
  dispose: () => void;
};

const HERE: Position = [0, 0, 0];
const WALK_RADIANS_PER_SECOND = 3.4;

const GUN_RADIUS: Readonly<Record<GunKind, number>> = {
  [GunKind.flak]: 2.1,
  [GunKind.machineGun]: 1.15,
  [GunKind.heavy]: 3.3,
};

const SOLDIER_METRES = 1.85;
const TANK_FRAMING: Framing = { middle: [0, 1.3, -0.5], radius: 4, height: 4, floor: 3.8 };
/** Closer, as there is more to see in it. */
export const OPEN_TANK_FRAMING: Framing = { middle: [0, 1.35, -0.4], radius: 3.5, height: 2.9, floor: 0 };
export const OPEN_CAR_FRAMING: Framing = { middle: [0, 0.85, 0], radius: 2.2, height: 1.7, floor: 0 };
export const OPEN_LORRY_FRAMING: Framing = { middle: [0, 1.15, 0], radius: 3.1, height: 2.3, floor: 0 };
export const OPEN_PLANE_FRAMING: Framing = { middle: [0, 0.1, 0], radius: 5, height: 1.9, floor: 0 };
/** Cars are smaller than tanks. */
const CAR_FRAMING: Framing = { middle: [0, 0.9, 0], radius: 2.5, height: 2, floor: 2.6 };

export function soldierHand(haze: Haze): StageHand<{ team: Team; weapon: HandWeapon }> {
  const view = new SoldiersView(haze);
  return {
    group: view.group,
    show: ({ team, weapon }, seconds) => {
      const flags = {
        isCrouched: false,
        isAiming: false,
        isAlive: true,
        isReloading: false,
        isParachuting: false,
        isMarked: false,
        isDown: false,
        isClimbing: false,
        isLit: false,
        isSwimming: false,
      };
      const pose = { id: 0, feet: HERE, yaw: 0, pitch: 0, weapon, lean: 0, ...flags };
      view.show([{ pose, team, weapon, mount: null, isCarried: false }], seconds);
      return { middle: [0, 0.98, 0], radius: 1.12, height: 1.12, floor: 0.6 };
    },
    dispose: () => {
      view.dispose();
    },
  };
}

export function weaponHand(haze: Haze): StageHand<HandWeapon> {
  return handFor(haze, (weapon) => ({ name: String(weapon), model: WEAPON_MODELS[weapon] }));
}

/** What fits in a hand is not blown up to the size of a rifle. */
const EQUIPMENT_ROOM = 1.6;

export function equipmentHand(haze: Haze): StageHand<{ weapon: ThrownWeapon; make: Team }> {
  return handFor(
    haze,
    ({ weapon, make }) => ({ name: `${weapon} ${make}`, model: thrownModel(weapon, make) }),
    EQUIPMENT_ROOM,
  );
}

/** For whatever is held in a hand. */
function handFor<Shown>(
  haze: Haze,
  modelOf: (shown: Shown) => { name: string; model: readonly ModelBox[] },
  room = 1.05,
): StageHand<Shown> {
  const group = new Group();
  const material = solidMaterial(haze);
  const shelf = new ModelShelf(group, material);
  group.scale.setScalar(WEAPON_VOXEL_METRES);
  return {
    group,
    show: (shown) => {
      const { name, model } = modelOf(shown);
      shelf.show(name, () => model);
      return framingOf(model, room);
    },
    dispose: () => {
      shelf.dispose();
      material.dispose();
    },
  };
}

/** For whatever hangs in the air, and is as large as its model. */
export function framingOf(model: readonly ModelBox[], room = 1.05): Framing {
  const [x, y, z] = ([0, 1, 2] as const).map((axis) => {
    const least = Math.min(...model.map(({ from }) => from[axis])) * WEAPON_VOXEL_METRES;
    const most = Math.max(...model.map(({ to }) => to[axis])) * WEAPON_VOXEL_METRES;
    return { middle: (least + most) / 2, half: (most - least) / 2 };
  });
  return {
    middle: [x?.middle ?? 0, y?.middle ?? 0, z?.middle ?? 0],
    radius: Math.hypot(x?.half ?? 0, y?.half ?? 0, z?.half ?? 0) * room,
    height: y?.half ?? 0,
    floor: 0,
  };
}

export function tankHand(haze: Haze): StageHand<TankType> {
  const view = new TanksView(haze);
  return {
    group: view.group,
    show: (type, seconds, age) => {
      const { make } = type;
      const parked = parkedTank(HERE, 0, type);
      const crew = { team: make, driverId: null, gunnerId: null, isFused: false };
      const turretYaw = Math.sin(age * 0.5) * 0.5;
      const pose = { ...parked, ...crew, id: 0, turretYaw, health: tankTraits(type).health };
      view.springs.advance([pose], seconds);
      view.show([{ pose, gunner: null }], HERE, seconds);
      return tankTraits(type).isSoft ? CAR_FRAMING : TANK_FRAMING;
    },
    dispose: () => {
      view.dispose();
    },
  };
}

/** Aircraft fly, or their propellers would stand still. */
export function planeHand(haze: Haze): StageHand<PlaneType> {
  const view = new PlanesView(haze);
  return {
    group: view.group,
    show: (type, seconds, age) => {
      const attitude = { yaw: 0, pitch: Math.sin(age * 0.7) * 0.04, roll: Math.sin(age * 0.45) * 0.12 };
      const crew = { team: type.make, pilotId: 0, health: planeTraits(type).health };
      view.show([{ id: 0, ...type, place: HERE, ...attitude, ...crew }], null, seconds);
      return { middle: [0, 0.3, 0], radius: 5.6, height: 1.9, floor: 0 };
    },
    dispose: () => {
      view.dispose();
    },
  };
}

export function gunHand(haze: Haze): StageHand<{ kind: GunKind; make: Team }> {
  const view = new GunsView(haze);
  return {
    group: view.group,
    show: ({ kind, make }) => {
      // Each kind has a number of its own, or it would point where the last one did.
      const { health } = GUN_TRAITS[kind];
      view.show([{ pose: { id: kind, kind, make, place: HERE, yaw: 0, health, gunnerId: null }, gunner: null }]);
      const radius = GUN_RADIUS[kind];
      return { middle: [0, radius * 0.55, 0], radius, height: radius, floor: radius * 0.9 };
    },
    dispose: () => {
      view.dispose();
    },
  };
}

export function zombieHand(haze: Haze): StageHand<ZombieKind> {
  const view = new ZombiesView(haze);
  const body = { hasHead: true, hasLeftArm: true, hasRightArm: true, hasLegs: true };
  return {
    group: view.group,
    show: (kind, _seconds, age) => {
      const stride = age * WALK_RADIANS_PER_SECOND;
      const gait = { action: ZombieAction.walk, age, stride, effort: 0.35, fall: 0, luck: 0.3, isArmoured: true };
      const breach = BreachKind.window;
      view.show(
        [
          {
            stance: { feet: HERE, yaw: 0, kind, breach, ...gait },
            body,
            hasHelmet: kind === ZombieKind.runner,
            afflictions: 0,
          },
        ],
        [],
      );
      const height = ZOMBIE_TRAITS[kind].size * SOLDIER_METRES;
      return { middle: [0, height / 2, 0], radius: height * 0.62, height: height * 0.62, floor: height * 0.4 };
    },
    dispose: () => {
      view.dispose();
    },
  };
}

/** A stage hand who is called only when there is something to show. */
export class OnCall<Shown> {
  readonly #call: () => StageHand<Shown>;
  readonly #stage: Object3D;
  #hand: StageHand<Shown> | null = null;

  constructor(stage: Object3D, call: () => StageHand<Shown>) {
    this.#stage = stage;
    this.#call = call;
  }

  show(shown: Shown, seconds: number, age: number): Framing {
    if (this.#hand === null) {
      this.#hand = this.#call();
      this.#stage.add(this.#hand.group);
    }
    this.#hand.group.visible = true;
    return this.#hand.show(shown, seconds, age);
  }

  hide(): void {
    if (this.#hand !== null) {
      this.#hand.group.visible = false;
    }
  }

  dispose(): void {
    this.#hand?.dispose();
  }
}
