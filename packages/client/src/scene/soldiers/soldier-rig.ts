import { type HandWeapon, Weapon } from "@rookmarch/shared/combat/arsenal";
import { shortestTurn } from "@rookmarch/shared/movement/angles";
import { STANDING } from "@rookmarch/shared/movement/player";
import type { PlayerPose } from "@rookmarch/shared/protocol/poses";
import { MathUtils, Matrix4, Object3D, Quaternion, Vector3 } from "three";

import { gripsOf } from "../weapons/holds.ts";
import { TORCH_GRIP, torchSpot } from "../weapons/torch.ts";
import type { Spot } from "../weapons/track.ts";
import { WEAPON_VOXEL_METRES } from "../weapons/weapon-models.ts";
import { fallOf, tippedAt } from "./falls.ts";
import { joint } from "./joint.ts";
import { LEFT, Legs, RIGHT } from "./legs.ts";
import { Limb } from "./limbs.ts";
import type { Hands, Seat } from "./mount.ts";
import {
  FOREARM_LENGTH,
  SHOULDER,
  SOLDIER_VOXEL_METRES,
  type SoldierPart,
  TORSO_LENGTH,
  UPPER_ARM_LENGTH,
} from "./soldier-model.ts";
import type { ShownSoldier } from "./soldiers-view.ts";
import { between, type Stand, standOf, twistOf } from "./stands.ts";
import type { Motion } from "./steps.ts";

/** Whoever poses a soldier is told where each part of them is. The matrices are only lent. */
export type Placing = {
  part: (part: SoldierPart, at: Matrix4) => void;
  weapon: (weapon: HandWeapon, at: Matrix4) => void;
  /** The one that burns in their hands, or under their weapon. */
  torch: (at: Matrix4) => void;
};

type Posed = Pick<ShownSoldier, "pose" | "weapon" | "mount">;

/** From the neck to the eyes, in voxels. */
const NECK_TO_EYES = 3.1;

/** The left hand goes to and fro between these while it loads, in voxels of the weapon from its grip. */
const LOADING = { at: [-1.5, -5, -8], from: [-4, -20, 6], perSecond: 5.2 } as const satisfies Record<
  "at" | "from" | "perSecond",
  Spot | number
>;
/** The left fist beside a blade, in voxels from between the shoulders. */
const FREE_HAND: Spot = [-3.6, -3.4, -5.4];
/** Elbows point down and out, the left one less so as it is under the weapon. */
const ELBOWS = { left: new Vector3(-0.5, -1, 0.15), right: new Vector3(0.85, -1, 0.3) } as const;

/** How far somebody leans ahead, in radians: when they crouch, run, sprint, land, and get up from being hit. */
const LEAN = { crouch: 0.5, run: 0.12, sprint: 0.16, landing: 0.3, flinch: 0.22, recoil: -0.07, down: -0.3 } as const;
/** How far whoever lies is tipped ahead: their back on the elbows, their back once they are dead, and their hips. */
const LYING = { propped: 1.23, dead: 1.5, hips: 1.45 } as const;
/** How far the whole body goes along with a head that leans out, and how far the back bends for each metre of that. */
const PEEK = { along: 0.35, bend: 0.95 } as const;
/** On the back of whoever needs both hands to climb or to swim. */
const SLUNG: Stand = { at: [1.5, -3, 4.4], turn: [1.1, 0.3, 0.7] };
/** Where the hands of a climber take hold, in voxels from between the shoulders, and how far they reach in turn. */
const HOLD = { across: 3.4, up: 2.6, ahead: -5.6, reach: 2.8, perSecond: 9 } as const;
/** How the hands of a swimmer go out and back in, in voxels from between the shoulders. */
const STROKE = { across: [1.2, 8.4], up: -0.4, ahead: [-9.5, -3], perSecond: 4.2 } as const;
const BREATHS_PER_SECOND = 0.28;

const ACROSS = new Vector3(1, 0, 0);
const AHEAD = new Vector3(0, 0, 1);

/** The joints of one soldier. Posed for each soldier in turn, so one rig is enough for all. */
export class SoldierRig {
  readonly #root = new Object3D();
  readonly #body = joint(this.#root);
  readonly #legs = new Legs(this.#body);
  readonly #torso = joint(this.#body);
  readonly #head = joint(this.#torso, 0, TORSO_LENGTH);
  readonly #harness = joint(this.#torso, 0, SHOULDER.up);
  /** Between the shoulders, but turned to where the soldier looks and not as the torso is. */
  readonly #aim = joint(this.#body);
  readonly #weapon = joint(this.#aim);
  readonly #leftArm = new Limb(this.#body, [UPPER_ARM_LENGTH, FOREARM_LENGTH]);
  readonly #rightArm = new Limb(this.#body, [UPPER_ARM_LENGTH, FOREARM_LENGTH]);

  constructor() {
    this.#root.rotation.order = "YXZ";
    this.#root.scale.setScalar(SOLDIER_VOXEL_METRES);
    // Twisted about the spine first, and leaning then.
    this.#torso.rotation.order = "XZY";
    this.#weapon.scale.setScalar(WEAPON_VOXEL_METRES / SOLDIER_VOXEL_METRES);
    this.#weapon.rotation.order = "YXZ";
  }

  /** Places every part of a soldier who stands or sits like this, with nothing in their hands for a null `weapon`. */
  pose({ pose, weapon, mount }: Posed, motion: Motion, place: Placing): void {
    const seat = mount?.seat ?? null;
    this.#lay(pose, motion);
    this.#body.position.y = seat === null ? this.#legs.pose(motion, pose.isDown) : seatHeight(seat);
    this.#body.position.x = ((pose.lean * PEEK.along) / SOLDIER_VOXEL_METRES) * (1 - motion.fall);
    // The head stays where it is, and the legs go back.
    this.#body.position.z = TORSO_LENGTH * Math.sin(LYING.propped) * motion.prone;
    this.#poseTorso(pose, weapon, motion);
    if (seat !== null) {
      this.#torso.rotation.x -= seat.lean;
      this.#torso.updateMatrix();
      this.#legs.sit(seat.legs, shortestTurn(pose.yaw, seat.yaw));
    }
    this.#poseHead(pose, motion);
    if (mount === null) {
      this.#poseArms(weapon, motion);
    } else {
      this.#takeHold(mount.hands);
    }
    this.#root.updateMatrixWorld();
    this.#place(place, weapon, pose.isParachuting && pose.isAlive);
    const hasHandsFree = Math.max(motion.climb, motion.swim) < 0.5;
    if (weapon !== null && pose.isLit && pose.isAlive && !pose.isDown && hasHandsFree) {
      place.torch(this.#torchOn(weapon));
    }
  }

  /** Puts the soldier on their feet, or on the ground once they have died. */
  #lay({ feet: [x, y, z], yaw }: PlayerPose, { fall, luck, prone }: Motion): void {
    const { back, left, thick, turned } = fallOf(luck);
    // Whoever lies already has nowhere to fall to.
    const tipped = tippedAt(fall) * (1 - prone);
    this.#root.position.set(x, y + tipped * thick * SOLDIER_VOXEL_METRES, z);
    this.#root.rotation.set(back * tipped, yaw + turned * tipped, left * tipped);
  }

  #poseTorso({ isDown, lean: peek }: PlayerPose, weapon: HandWeapon | null, motion: Motion): void {
    const { stride, effort, sprint, ahead, aside, crouch, landing, flinch, recoil, heading, fall, prone } = motion;
    const upright = 1 - fall;
    const running = effort * (LEAN.run + sprint * LEAN.sprint) * ahead;
    const bent = crouch * LEAN.crouch + landing * LEAN.landing + flinch * LEAN.flinch + recoil * LEAN.recoil;
    const onFoot = (isDown ? LEAN.down : 0) + (running + bent) * upright;
    const lean = MathUtils.lerp(onFoot, MathUtils.lerp(LYING.propped, LYING.dead, fall), prone);
    const twist = twistOf(weapon) * (1 - sprint * 0.6) * upright * (1 - prone * 0.6);
    // The shoulders turn against the hips with every step.
    const swing = Math.sin(stride) * effort * upright;
    this.#torso.rotation.set(-lean, twist + heading * 0.25 * effort - swing * 0.17, 0);
    this.#torso.rotation.z = -aside * effort * 0.09 - peek * PEEK.bend * upright;
    this.#legs.hips.rotation.set(
      -LYING.hips * prone,
      heading * (1 - prone) + twist * 0.4 * (1 - effort) + swing * 0.12,
      0,
    );
    this.#torso.updateMatrix();
  }

  /** The head looks where the soldier does, whatever the torso does. */
  #poseHead({ pitch }: PlayerPose, { ready, flinch, fall, luck }: Motion): void {
    const looking = new Quaternion().setFromAxisAngle(ACROSS, pitch * 0.85 - flinch * 0.3);
    // The cheek comes down on the stock.
    looking.multiply(new Quaternion().setFromAxisAngle(AHEAD, -0.13 * ready));
    looking.premultiply(this.#torso.quaternion.clone().invert());
    const limp = new Quaternion().setFromAxisAngle(ACROSS, fallOf(luck).head);
    this.#head.quaternion.copy(looking.slerp(limp, fall));
    this.#aim.rotation.set(pitch * (1 - fall), 0, 0);
  }

  /** Puts the weapon where its bearer has it now, and lets both arms reach for it. */
  #poseArms(weapon: HandWeapon | null, motion: Motion): void {
    const { age, effort, stride, recoil, fall, prone, blow, load, loading, luck, climb, swim } = motion;
    const lying = fallOf(luck);
    this.#aim.position.set(0, SHOULDER.up, 0).applyMatrix4(this.#torso.matrix);
    const stand = blended(
      blended(standOf(weapon, motion), SLUNG, Math.max(climb, swim)),
      lying.weapon,
      fall * (1 - prone),
    );
    const breath = Math.sin(age * BREATHS_PER_SECOND * Math.PI * 2) * 0.14 * (1 - effort);
    const [sway, bounce] = [Math.sin(stride) * effort, Math.cos(stride) ** 2 * effort];
    this.#weapon.position.set(...stand.at);
    this.#weapon.position.x += sway * 0.35;
    this.#weapon.position.y += (breath - bounce * 0.5) * (1 - fall);
    this.#weapon.position.z += recoil * 1.2;
    this.#weapon.rotation.set(stand.turn[0] + recoil * 0.09, stand.turn[1] - sway * 0.05, stand.turn[2]);
    this.#weapon.updateMatrix();
    this.#aim.updateMatrix();
    const held = this.#aim.matrix.clone().multiply(this.#weapon.matrix);
    const grips = gripsOf(weapon ?? Weapon.garand);
    const right = new Vector3(...grips.right).applyMatrix4(held);
    const left = new Vector3();
    if (grips.left === null) {
      left.set(...FREE_HAND).applyMatrix4(this.#aim.matrix);
    } else {
      const busy = 0.5 - 0.5 * Math.cos(loading * LOADING.perSecond);
      const fetching = new Vector3(...LOADING.at).lerp(new Vector3(...LOADING.from), busy);
      left
        .set(...grips.left)
        .lerp(fetching, blow < 1 ? 0 : load)
        .applyMatrix4(held);
    }
    right.lerp(this.#holdOf(RIGHT, age), climb);
    left.lerp(this.#holdOf(LEFT, age), climb);
    right.lerp(this.#strokeOf(RIGHT, age), swim);
    left.lerp(this.#strokeOf(LEFT, age), swim);
    right.lerp(new Vector3(...lying.rightHand).applyMatrix4(this.#torso.matrix), fall);
    left.lerp(new Vector3(...lying.leftHand).applyMatrix4(this.#torso.matrix), fall);
    this.#rightArm.reach(this.#shoulder(RIGHT), right, ELBOWS.right);
    this.#leftArm.reach(this.#shoulder(LEFT), left, ELBOWS.left);
  }

  /** Lets both arms reach for something that stands where it is. */
  #takeHold([left, right]: Hands): void {
    this.#root.updateMatrixWorld();
    this.#rightArm.reach(this.#shoulder(RIGHT), this.#body.worldToLocal(new Vector3(...right)), ELBOWS.right);
    this.#leftArm.reach(this.#shoulder(LEFT), this.#body.worldToLocal(new Vector3(...left)), ELBOWS.left);
  }

  /** Where a hand is on what somebody climbs. One is always higher than the other. */
  #holdOf(side: typeof LEFT | typeof RIGHT, seconds: number): Vector3 {
    const up = HOLD.up + Math.sin(seconds * HOLD.perSecond) * side * HOLD.reach;
    return new Vector3(side * HOLD.across, up, HOLD.ahead).applyMatrix4(this.#aim.matrix);
  }

  /** Where a hand is in the water. Both do the same. */
  #strokeOf(side: typeof LEFT | typeof RIGHT, seconds: number): Vector3 {
    const phase = seconds * STROKE.perSecond;
    const [out, back] = [0.5 - 0.5 * Math.cos(phase), 0.5 - 0.5 * Math.cos(phase - 0.9)];
    const across = STROKE.across[0] + (STROKE.across[1] - STROKE.across[0]) * out;
    const ahead = STROKE.ahead[0] + (STROKE.ahead[1] - STROKE.ahead[0]) * back;
    return new Vector3(side * across, STROKE.up, ahead).applyMatrix4(this.#aim.matrix);
  }

  #shoulder(side: typeof LEFT | typeof RIGHT): Vector3 {
    return new Vector3(side * SHOULDER.across, SHOULDER.up, 0).applyMatrix4(this.#torso.matrix);
  }

  /** Where the glass of a torch is: under the barrel, or in the left fist beside a blade. */
  #torchOn(weapon: HandWeapon): Matrix4 {
    const spot = torchSpot(weapon);
    if (spot !== null) {
      return this.#weapon.matrixWorld.clone().multiply(new Matrix4().makeTranslation(...spot));
    }
    const { scale } = this.#weapon;
    const [x, y, z] = FREE_HAND;
    const inFist = new Matrix4().makeTranslation(x, y, z - TORCH_GRIP * scale.z).scale(scale);
    return inFist.premultiply(this.#aim.matrixWorld);
  }

  #place(place: Placing, weapon: HandWeapon | null, hasParachute: boolean): void {
    place.part("torso", this.#torso.matrixWorld);
    place.part("head", this.#head.matrixWorld);
    place.part("hips", this.#legs.hips.matrixWorld);
    if (weapon !== null) {
      place.weapon(weapon, this.#weapon.matrixWorld);
    }
    if (hasParachute) {
      place.part("parachute", this.#harness.matrixWorld);
    }
    for (const { upper, lower } of [this.#leftArm, this.#rightArm]) {
      place.part("upperArm", upper.matrixWorld);
      place.part("forearm", lower.matrixWorld);
    }
    for (const { hip, knee, ankle } of this.#legs.joints) {
      place.part("thigh", hip.matrixWorld);
      place.part("shin", knee.matrixWorld);
      place.part("foot", ankle.matrixWorld);
    }
  }
}

/** How high the hips of somebody on a seat are, in voxels, so that their eyes are where they would be standing. */
function seatHeight({ lean }: Seat): number {
  return STANDING.eyes / SOLDIER_VOXEL_METRES - NECK_TO_EYES - TORSO_LENGTH * Math.cos(lean);
}

function blended(from: Stand, to: Stand, share: number): Stand {
  return { at: between(from.at, to.at, share), turn: between(from.turn, to.turn, share) };
}
