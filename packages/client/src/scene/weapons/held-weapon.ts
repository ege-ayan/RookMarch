import { ARSENAL, type HandWeapon, type ThrownWeapon, Weapon } from "@rookmarch/shared/combat/arsenal";
import { DRAW_TICKS } from "@rookmarch/shared/combat/soldier";
import type { DeviceKind } from "@rookmarch/shared/last-stand/devices";
import type { Position } from "@rookmarch/shared/movement/collision";
import { Team } from "@rookmarch/shared/team";
import { Group, MathUtils, type Object3D, Quaternion, type ShaderMaterial, Vector3 } from "three";

import type { Haze } from "../finish.ts";
import { ModelShelf } from "../solid/model-shelf.ts";
import { solidMaterial } from "../solid/solid-material.ts";
import { Arm, LEFT, RIGHT } from "./arm.ts";
import { blowOf, workOf } from "./blows.ts";
import { Countdown } from "./countdown.ts";
import { GUARD, gripsOf, holdOf } from "./holds.ts";
import type { Move } from "./move.ts";
import { reloadOf } from "./reloads.ts";
import { throwingHand } from "./thrower.ts";
import { thrownModel } from "./thrown-models.ts";
import { TORCH_GRIP, TORCH_MODEL, torchSpot } from "./torch.ts";
import { NOWHERE, type Spot, shifted, spotAt, type Track } from "./track.ts";
import { Carriage, carriageOf, tipOf, WEAPON_VOXEL_METRES } from "./weapon-models.ts";
import { WeaponRack } from "./weapon-rack.ts";
import { type Footwork, WeaponSway } from "./weapon-sway.ts";

/** What the player does with the weapon in their hands. */
export type Handling = Footwork & {
  team: Team;
  weapon: HandWeapon;
  /** What they are about to set up, whose tool they hold like a blade instead of the weapon. */
  tool: DeviceKind | null;
  /** What they throw, null for whoever has nothing to throw. */
  thrown: ThrownWeapon | null;
  isAiming: boolean;
  reloadTicks: number;
  /** How many of them it takes to load the weapon. */
  allReloadTicks: number;
  drawTicks: number;
  throwTicks: number;
  /** Ticks until a stab is over that somebody has drawn their blade for. */
  blowTicks: number;
  /** Ticks until the next shot, or the next blow with a blade. */
  waitTicks: number;
  isSprinting: boolean;
  /** They pull themselves up on something and need both hands for it. */
  isClimbing: boolean;
  /** The same for whoever has no ground under their feet. */
  isSwimming: boolean;
  /** Their torch burns. */
  isLit: boolean;
};

const IDLE: Handling = {
  team: Team.allies,
  weapon: Weapon.garand,
  tool: null,
  thrown: null,
  isAiming: false,
  reloadTicks: 0,
  allReloadTicks: 1,
  drawTicks: 0,
  throwTicks: 0,
  blowTicks: 0,
  waitTicks: 0,
  speed: 0,
  aside: 0,
  climb: 0,
  isSprinting: false,
  isClimbing: false,
  isSwimming: false,
  isLit: false,
};

/** Carried across the chest, the muzzle to the left. Turns are in radians. */
const SPRINTING = { x: 0.12, y: -0.13, z: -0.4, pitch: -0.12, yaw: 0.95, roll: 0.3 } as const;
/** A blade points up and away from its holder. */
const BLADE_PITCH = -0.55;
/** Whoever has a torch under their barrel lowers it only by this share in a sprint, or it would light up their side. */
const LIT_SPRINT = 0.3;
/** How far a shot throws the slide or the bolt back, in voxels. */
const KICKED_BOLT = 4;

/** Where the hands of a climber take hold, in metres from the eyes, and how far they pull in turn. */
const LEDGE = { across: 0.2, up: -0.12, ahead: -0.52, pull: 0.09, perSecond: 9 } as const;
/** How the hands of a swimmer go out and back in, in metres from the eyes, and how often: at rest, and for each metre per second. */
const STROKE = {
  across: [0.07, 0.42],
  up: [-0.13, -0.2],
  ahead: [-0.62, -0.34],
  perSecond: 1.6,
  perSpeed: 1.1,
} as const;
/** So far below its place a weapon is out of the way, and from this share of the way on it is out of sight. */
const PUT_AWAY = 3.4;
const GONE_FROM = 0.85;
const CLIMB_LEFT_PER_SECOND = 1e-6;

/** How quickly the weapon changes places, and rests after a shot: these shares are left after a second. */
const AIM_LEFT_PER_SECOND = 1e-7;
const SPRINT_LEFT_PER_SECOND = 1e-5;
const KICK_LEFT_PER_SECOND = 1e-5;
/** So quickly that nothing lags behind, but slowly enough that nothing jumps when a movement breaks off. */
const POSE_LEFT_PER_SECOND = 1e-19;
/** The telescope is at the eye once so much of the way to it is done. */
const IN_SCOPE_AIM = 0.93;
/** A blade for one stab is up, and gone again, within this share of it. */
const DRAWN_WITHIN = 0.14;
/** The free hand swings against the blade by this share of its way. */
const COUNTERSWING = -0.3;

/** What of a movement is under way: how far it is, from 0 to 1. */
type Moving = { move: Move; share: number };

/** The weapon as its holder sees it, in their two hands. */
export class HeldWeapon {
  /** Put this where the eyes are, turned the way they look. */
  readonly group = new Group();
  readonly #material: ShaderMaterial;
  readonly #rack: WeaponRack;
  readonly #arms: Readonly<Record<"left" | "right", Arm>>;
  readonly #thrown: { group: Group; shelf: ModelShelf };
  readonly #torch: { group: Group; shelf: ModelShelf };
  readonly #reload = new Countdown();
  readonly #blow = new Countdown();
  readonly #wait = new Countdown();
  /** Where the hands are on the weapon, and how it is moved and turned, all a moment behind. */
  readonly #left = new Vector3();
  readonly #right = new Vector3();
  readonly #shift = new Vector3();
  readonly #turn = new Vector3();
  /** How many blows there have been. */
  #blows = 0;
  #isStriking = false;
  /** How far below a blade still is, or is again, that somebody draws for one stab only. */
  #drawn = 0;
  #hasScope = false;
  #aim = 0;
  #sprint = 0;
  /** How far the hands have left the weapon to climb, from 0 to 1, and for how many seconds they do. */
  #climb = 0;
  #climbing = 0;
  /** The same for a swimmer, and how far their strokes have gone, in radians. */
  #swim = 0;
  #stroke = 0;
  /** How far the last shot has thrown the slide back, from 1 to 0. */
  #kick = 0;
  readonly #sway = new WeaponSway();

  constructor(haze: Haze) {
    this.#material = solidMaterial(haze, true);
    this.#rack = new WeaponRack(this.#material);
    this.#arms = { left: new Arm(LEFT, this.#material), right: new Arm(RIGHT, this.#material) };
    const shelved = (): { group: Group; shelf: ModelShelf } => {
      const group = new Group();
      group.scale.setScalar(WEAPON_VOXEL_METRES);
      this.group.add(group);
      return { group, shelf: new ModelShelf(group, this.#material) };
    };
    this.#thrown = shelved();
    this.#torch = shelved();
    this.group.add(this.#rack.group, this.#arms.left.group, this.#arms.right.group);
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

  /** Where the muzzle is for eyes that look along -z, in metres from them. */
  muzzleOf(weapon: HandWeapon): Position {
    const { group } = this.#rack;
    group.updateMatrix();
    return new Vector3(...tipOf(weapon)).applyMatrix4(group.matrix).toArray();
  }

  /** Where the glass of their torch is, or would be, in the same way. */
  get torch(): Position {
    return this.#torch.group.position.toArray();
  }

  /** `strength` is 1 for a rifle. */
  fire(strength: number): void {
    this.#kick = 1;
    this.#sway.fire(strength, this.#aim);
  }

  /** `seconds` is how long ago the eyes were somewhere else. */
  follow(eyes: Object3D, seconds: number): void {
    this.#sway.follow(eyes, seconds);
    this.group.position.copy(eyes.position);
    this.group.quaternion.copy(eyes.quaternion);
  }

  /** Shows the weapon `seconds` after the last frame, or hides it for null. */
  show(handling: Handling | null, seconds: number): void {
    const shown = handling ?? IDLE;
    this.#advance(shown, seconds);
    const moving = this.#movement(shown, seconds);
    this.#pose(shown, moving, seconds);
    this.#place(shown, moving);
    this.group.visible = handling !== null && !this.isInScope;
  }

  dispose(): void {
    this.#rack.dispose();
    this.#thrown.shelf.dispose();
    this.#torch.shelf.dispose();
    this.#arms.left.dispose();
    this.#arms.right.dispose();
    this.#material.dispose();
  }

  /** Lets everything move on that takes a while. */
  #advance(handling: Handling, seconds: number): void {
    const { weapon, isAiming, reloadTicks, drawTicks, throwTicks, blowTicks, isSprinting, isClimbing, isSwimming } =
      handling;
    this.#hasScope = ARSENAL[weapon].hasScope;
    const isAtWork = reloadTicks > 0 || drawTicks > 0 || throwTicks > 0 || blowTicks > 0;
    const isFree = !(isAtWork || isClimbing || isSwimming);
    const wantedAim = isAiming && isFree ? 1 : 0;
    this.#aim = wantedAim + (this.#aim - wantedAim) * AIM_LEFT_PER_SECOND ** seconds;
    const wantedSprint = isSprinting && isFree ? 1 : 0;
    this.#sprint = wantedSprint + (this.#sprint - wantedSprint) * SPRINT_LEFT_PER_SECOND ** seconds;
    const wantedClimb = isClimbing ? 1 : 0;
    this.#climb = wantedClimb + (this.#climb - wantedClimb) * CLIMB_LEFT_PER_SECOND ** seconds;
    this.#climbing = isClimbing ? this.#climbing + seconds : 0;
    // Whoever stabs in the water needs a hand for the blade.
    const wantedSwim = isSwimming && blowTicks === 0 ? 1 : 0;
    this.#swim = wantedSwim + (this.#swim - wantedSwim) * CLIMB_LEFT_PER_SECOND ** seconds;
    this.#stroke += (STROKE.perSecond + handling.speed * STROKE.perSpeed) * seconds;
    this.#kick *= KICK_LEFT_PER_SECOND ** seconds;
    this.#sway.advance(handling, { aim: this.#aim, sprint: this.#sprint }, seconds);
  }

  /** What the hands are doing now, null when they only hold the weapon. */
  #movement({ weapon, reloadTicks, allReloadTicks, blowTicks, waitTicks }: Handling, seconds: number): Moving | null {
    const [reload, struck, waited] = [
      this.#reload.advance(reloadTicks, seconds, allReloadTicks),
      this.#blow.advance(blowTicks, seconds),
      this.#wait.advance(waitTicks, seconds),
    ];
    const blow = struck ?? (ARSENAL[weapon].isBlade ? waited : null);
    this.#drawn = struck === null ? 0 : Math.max(0, 1 - struck / DRAWN_WITHIN, (struck - 1) / DRAWN_WITHIN + 1) * 2;
    this.#countBlows(blow);
    if (blow !== null) {
      return { move: blowOf(weapon, this.#blows, struck !== null), share: blow };
    }
    if (reload !== null) {
      return { move: reloadOf(weapon), share: reload };
    }
    const work = workOf(weapon);
    return waited === null || work === null ? null : { move: work, share: waited };
  }

  #countBlows(blow: number | null): void {
    if (blow !== null && !this.#isStriking) {
      this.#blows += 1;
    }
    this.#isStriking = blow !== null;
  }

  /** Brings the hands, and the weapon between them, to where the movement has them. */
  #pose({ weapon, drawTicks }: Handling, moving: Moving | null, seconds: number): void {
    const grips = gripsOf(weapon);
    const at = (track: Track | undefined, rest: Spot): Vector3 => {
      return new Vector3(...(track === undefined || moving === null ? rest : spotAt(track, moving.share)));
    };
    // What has just been taken up is in the hands already when it comes into sight.
    const left = drawTicks > 0 ? 0 : POSE_LEFT_PER_SECOND ** seconds;
    this.#left.lerp(at(moving?.move.left, grips.left ?? NOWHERE), 1 - left);
    this.#right.lerp(at(moving?.move.right, grips.right), 1 - left);
    this.#shift.lerp(at(moving?.move.shift, NOWHERE), 1 - left);
    this.#turn.lerp(at(moving?.move.turn, NOWHERE), 1 - left);
  }

  #place(handling: Handling, moving: Moving | null): void {
    const { weapon, tool, team } = handling;
    this.#placeWeapon(handling);
    const at = (track: Track | undefined): Spot => {
      return track === undefined || moving === null ? NOWHERE : spotAt(track, moving.share);
    };
    const kicked: Spot = [0, 0, workOf(weapon) === null ? this.#kick * KICKED_BOLT : 0];
    if (tool === null) {
      this.#rack.show(weapon, {
        magazine: at(moving?.move.magazine),
        bolt: shifted(at(moving?.move.bolt), kicked),
        hinged: at(moving?.move.hinged),
      });
    } else {
      this.#rack.showTool(tool);
    }
    this.#rack.pass(moving?.move.things ?? [], moving?.share ?? 0);
    const { group } = this.#rack;
    group.updateMatrix();
    const right = this.#right.clone().applyMatrix4(group.matrix).lerp(this.#away(RIGHT), this.#putAway);
    this.#arms.right.reach(team, right, group.quaternion);
    this.#placeLeftHand(handling);
    this.#placeTorch(handling);
  }

  /** Clamps the torch under the barrel, or puts it into the left fist beside a blade. */
  #placeTorch({ weapon, throwTicks, isLit }: Handling): void {
    const { group, shelf } = this.#torch;
    const spot = torchSpot(weapon);
    if (spot === null) {
      group.position.copy(this.#guard()).z -= TORCH_GRIP * WEAPON_VOXEL_METRES;
      group.quaternion.identity();
    } else {
      group.position.set(...spot).applyMatrix4(this.#rack.group.matrix);
      group.quaternion.copy(this.#rack.group.quaternion);
    }
    if (isLit && this.#putAway < GONE_FROM && (spot !== null || throwTicks === 0)) {
      shelf.show("torch", () => TORCH_MODEL);
    } else {
      shelf.hide();
    }
  }

  /** Where the left fist is beside a blade. */
  #guard(): Vector3 {
    const guard = new Vector3(...GUARD).addScaledVector(this.#shift, COUNTERSWING);
    return guard.lerp(this.#away(LEFT), this.#putAway);
  }

  /** The left hand is on the weapon, throws something, or is raised beside a blade. */
  #placeLeftHand({ team, weapon, thrown, throwTicks }: Handling): void {
    const { group } = this.#rack;
    const throwing = thrown === null ? null : throwingHand(throwTicks);
    if (throwing !== null && thrown !== null) {
      const turn = this.#thrown.group.quaternion;
      this.#thrown.group.rotation.set(...throwing.turn);
      this.#thrown.group.position.set(...throwing.at);
      this.#arms.left.reach(team, this.#thrown.group.position, turn);
    } else if (carriageOf(weapon) === Carriage.blade) {
      this.#arms.left.reach(team, this.#guard(), new Quaternion());
    } else {
      const left = this.#left.clone().applyMatrix4(group.matrix).lerp(this.#away(LEFT), this.#putAway);
      this.#arms.left.reach(team, left, group.quaternion);
    }
    if (throwing?.isFull === true && thrown !== null) {
      this.#thrown.shelf.show(`${team} ${thrown}`, () => thrownModel(thrown, team));
    } else {
      this.#thrown.shelf.hide();
    }
  }

  /** How far the hands have left the weapon, from 0 to 1. */
  get #putAway(): number {
    return Math.max(this.#climb, this.#swim);
  }

  /** Where a hand is that has left the weapon. */
  #away(side: typeof LEFT | typeof RIGHT): Vector3 {
    return this.#climb > this.#swim ? this.#ledge(side) : this.#paddle(side);
  }

  /** Both hands go out ahead, part the water and come back together. */
  #paddle(side: typeof LEFT | typeof RIGHT): Vector3 {
    const [out, back] = [0.5 - 0.5 * Math.cos(this.#stroke), 0.5 - 0.5 * Math.cos(this.#stroke - 0.9)];
    const between = ([from, to]: readonly [number, number], share: number): number => MathUtils.lerp(from, to, share);
    return new Vector3(side * between(STROKE.across, out), between(STROKE.up, out), between(STROKE.ahead, back));
  }

  /** Where a hand holds on to what somebody climbs. */
  #ledge(side: typeof LEFT | typeof RIGHT): Vector3 {
    const pull = Math.sin(this.#climbing * LEDGE.perSecond) * side * LEDGE.pull;
    return new Vector3(side * LEDGE.across, LEDGE.up + pull, LEDGE.ahead);
  }

  #placeWeapon({ weapon, drawTicks, throwTicks, isLit }: Handling): void {
    const { isBlade } = ARSENAL[weapon];
    const { shift, turn, side, bounce } = this.#sway;
    // A weapon that is just being taken up comes from below. In one hand it sinks a little.
    const dip = (drawTicks / DRAW_TICKS) * 2 + (throwTicks > 0 ? 0.35 : 0) + this.#drawn + this.#putAway * PUT_AWAY;
    const { hip, aimed } = holdOf(weapon);
    const sprint = this.#sprint * (isLit && !isBlade ? LIT_SPRINT : 1);
    const between = (axis: "x" | "y" | "z"): number =>
      MathUtils.lerp(MathUtils.lerp(hip[axis], SPRINTING[axis], sprint), aimed[axis], this.#aim);
    // At the eye a movement must not hide what its holder aims at.
    const free = 1 - this.#aim * 0.6;
    const { group } = this.#rack;
    group.visible = this.#putAway < GONE_FROM;
    group.position.set(
      between("x") + shift.x + this.#shift.x * free,
      between("y") + shift.y - dip * 0.12 + this.#shift.y * free,
      between("z") + shift.z + this.#shift.z * free,
    );
    // A blade is carried upright, whoever runs with it.
    const lowering = isBlade ? sprint * 0.35 : sprint;
    group.rotation.set(
      turn.x +
        dip * 0.5 +
        lowering * (SPRINTING.pitch - bounce * 0.03) +
        (isBlade ? BLADE_PITCH : 0) +
        this.#turn.x * free,
      turn.y + dip * 0.35 + lowering * (SPRINTING.yaw + side * 0.04) + this.#turn.y * free,
      turn.z + dip * 0.4 + lowering * (SPRINTING.roll + side * 0.03) + this.#turn.z * free,
    );
  }
}
