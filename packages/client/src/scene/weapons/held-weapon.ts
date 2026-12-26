import { ARSENAL, type HandWeapon, type ThrownWeapon, Weapon } from "@rookmarch/shared/combat/arsenal";
import { DRAW_TICKS, THROW_TICKS } from "@rookmarch/shared/combat/soldier";
import { Team } from "@rookmarch/shared/team";
import { Group, MathUtils, type Object3D, type ShaderMaterial } from "three";

import type { Haze } from "../finish.ts";
import { ModelShelf } from "../solid/model-shelf.ts";
import { solidMaterial } from "../solid/solid-material.ts";
import { heldModel, holdOf } from "./holds.ts";
import { ThrowingArm } from "./throwing-arm.ts";
import { WEAPON_VOXEL_METRES } from "./weapon-models.ts";

/** What the player does with the weapon in their hands. */
export type Handling = {
  team: Team;
  weapon: HandWeapon;
  /** What they throw, null for whoever has nothing to throw. */
  thrown: ThrownWeapon | null;
  isAiming: boolean;
  reloadTicks: number;
  drawTicks: number;
  throwTicks: number;
  /** Ticks until the next shot or blow. */
  waitTicks: number;
  /** Metres per second along the ground, 0 in the air. */
  speed: number;
  isSprinting: boolean;
};

const IDLE: Handling = {
  team: Team.allies,
  weapon: Weapon.garand,
  thrown: null,
  isAiming: false,
  reloadTicks: 0,
  drawTicks: 0,
  throwTicks: 0,
  waitTicks: 0,
  speed: 0,
  isSprinting: false,
};

/** Carried across the chest, the muzzle to the left. Turns are in radians. */
const SPRINTING = { x: 0.1, y: -0.2, z: -0.36, pitch: -0.12, yaw: 0.95, roll: 0.3 } as const;
/** A blade points away from its holder. */
const BLADE_PITCH = -0.55;
/** How far a blow reaches, in metres, and how far the blade turns, in radians. */
const BLOW = { aside: -0.16, up: 0.1, ahead: -0.3, pitch: -1.05, roll: 0.5 } as const;
/** Working the bolt or the pump turns the weapon and draws it back. */
const WORKING = { back: 0.035, down: 0.018, roll: 0.16, pitch: 0.07 } as const;
/** Slower weapons than this are loaded by hand for each shot. */
const WORKED_TICKS = 40;

/** How quickly the weapon changes places, and rests after a shot: these shares are left after a second. */
const AIM_LEFT_PER_SECOND = 1e-7;
const SPRINT_LEFT_PER_SECOND = 1e-5;
const KICK_LEFT_PER_SECOND = 1e-5;
const STEPS_PER_METRE = 2.6;
/** The telescope is at the eye once so much of the way to it is done. */
const IN_SCOPE_AIM = 0.93;

/** The weapon as its holder sees it. */
export class HeldWeapon {
  /** Put this where the eyes are, turned the way they look. */
  readonly group = new Group();
  readonly #hands = new Group();
  readonly #material: ShaderMaterial;
  readonly #weapons: ModelShelf;
  readonly #arm: ThrowingArm;
  #hasScope = false;
  #aim = 0;
  #sprint = 0;
  #kick = 0;
  #stride = 0;

  constructor(haze: Haze) {
    this.#material = solidMaterial(haze);
    this.#weapons = new ModelShelf(this.#hands, this.#material);
    this.#arm = new ThrowingArm(this.#material);
    this.#hands.scale.setScalar(WEAPON_VOXEL_METRES);
    this.group.add(this.#hands, this.#arm.group);
    this.group.visible = false;
  }

  /** From 0, held at the hip, to 1, held at the eye. */
  get aim(): number {
    return this.#aim;
  }

  /** From 0 to 1: how far the weapon is lowered for a sprint. */
  get sprint(): number {
    return this.#sprint;
  }

  /** Whether its holder looks through a telescope. */
  get isInScope(): boolean {
    return this.#hasScope && this.#aim > IN_SCOPE_AIM;
  }

  /** Whether the weapon has a telescope, no matter if anyone looks through it. */
  get hasScope(): boolean {
    return this.#hasScope;
  }

  fire(): void {
    this.#kick = 1;
  }

  follow(eyes: Object3D): void {
    this.group.position.copy(eyes.position);
    this.group.quaternion.copy(eyes.quaternion);
  }

  /** Shows the weapon `seconds` after the last frame, or hides it for null. */
  show(handling: Handling | null, seconds: number): void {
    const { team, weapon, thrown, throwTicks } = handling ?? IDLE;
    this.#weapons.show(`${team} ${weapon}`, () => heldModel(weapon, team));
    this.#arm.show({ weapon: thrown, team, ticksLeft: throwTicks });
    this.#advance(handling ?? IDLE, seconds);
    this.#place(handling ?? IDLE);
    this.group.visible = handling !== null && !this.isInScope;
  }

  dispose(): void {
    this.#weapons.dispose();
    this.#arm.dispose();
    this.#material.dispose();
  }

  /** Lets everything move on that takes a while. */
  #advance(handling: Handling, seconds: number): void {
    const { weapon, isAiming, reloadTicks, drawTicks, throwTicks, speed, isSprinting } = handling;
    this.#hasScope = ARSENAL[weapon].hasScope;
    const isFree = reloadTicks === 0 && drawTicks === 0 && throwTicks === 0;
    const wantedAim = isAiming && isFree ? 1 : 0;
    this.#aim = wantedAim + (this.#aim - wantedAim) * AIM_LEFT_PER_SECOND ** seconds;
    const wantedSprint = isSprinting && isFree ? 1 : 0;
    this.#sprint = wantedSprint + (this.#sprint - wantedSprint) * SPRINT_LEFT_PER_SECOND ** seconds;
    this.#kick *= KICK_LEFT_PER_SECOND ** seconds;
    this.#stride += speed * seconds * STEPS_PER_METRE;
  }

  #place(handling: Handling): void {
    const { weapon, reloadTicks, drawTicks, throwTicks, waitTicks, speed } = handling;
    const { isBlade, reloadTicks: allReloadTicks, ticksPerShot } = ARSENAL[weapon];
    const sway = Math.min(1, speed / 6) * (1 - this.#aim * 0.9) * (1 + this.#sprint * 1.6);
    const [side, bounce] = [Math.sin(this.#stride) * sway, Math.abs(Math.cos(this.#stride)) * sway];
    // A weapon that is just being taken up comes from below.
    const dip = lowered(reloadTicks, allReloadTicks) + (drawTicks / DRAW_TICKS) * 2 + raised(throwTicks) * 0.9;
    const blow = isBlade ? blowAfter(1 - waitTicks / ticksPerShot) : 0;
    const work = !isBlade && ticksPerShot >= WORKED_TICKS ? workAfter(1 - waitTicks / ticksPerShot) : 0;
    const { hip, aimed } = holdOf(weapon);
    const between = (axis: "x" | "y" | "z"): number =>
      MathUtils.lerp(MathUtils.lerp(hip[axis], SPRINTING[axis], this.#sprint), aimed[axis], this.#aim);
    this.#hands.position.set(
      between("x") + side * 0.012 + blow * BLOW.aside,
      between("y") - bounce * 0.012 - dip * 0.12 + blow * BLOW.up - work * WORKING.down,
      between("z") + this.#kick * 0.05 + blow * BLOW.ahead + work * WORKING.back,
    );
    // A blade is carried upright, whoever runs with it.
    const lowering = isBlade ? this.#sprint * 0.35 : this.#sprint;
    this.#hands.rotation.set(
      this.#kick * 0.05 * (1.3 - this.#aim) +
        dip * 0.5 +
        lowering * (SPRINTING.pitch - bounce * 0.03) +
        (isBlade ? BLADE_PITCH : 0) +
        blow * BLOW.pitch +
        work * WORKING.pitch,
      dip * 0.35 + lowering * (SPRINTING.yaw + side * 0.04),
      dip * 0.4 + lowering * (SPRINTING.roll + side * 0.03) + blow * BLOW.roll - work * WORKING.roll,
    );
  }
}

/** From 0 to 1: how far a throw keeps the other hand busy. */
function raised(ticksLeft: number): number {
  const { all, released } = THROW_TICKS;
  return ticksLeft >= released ? (all - ticksLeft) / (all - released) : ticksLeft / released;
}

/** From 0 to 1: how far the weapon is lowered while reloading. It takes a moment at either end. */
function lowered(ticksLeft: number, allTicks: number): number {
  const done = 1 - ticksLeft / allTicks;
  return ticksLeft === 0 ? 0 : MathUtils.smoothstep(Math.min(done, 1 - done), 0, 0.18);
}

/** From 0 to 1: how far a blow has gone. It strikes quickly and comes back slowly. */
function blowAfter(share: number): number {
  return MathUtils.smoothstep(share, 0, 0.18) * (1 - MathUtils.smoothstep(share, 0.25, 0.85));
}

/** From 0 to 1: how far the bolt or the pump is drawn back. */
function workAfter(share: number): number {
  return MathUtils.smoothstep(share, 0.22, 0.45) * (1 - MathUtils.smoothstep(share, 0.6, 0.85));
}
