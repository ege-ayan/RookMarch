import { plus, turnedOut } from "@rookmarch/shared/vehicles/attitude";
import { OIL_TICKS, PlanePart } from "@rookmarch/shared/vehicles/plane-faults";
import { planeTraits } from "@rookmarch/shared/vehicles/plane-traits";
import { Group, MathUtils, Quaternion, type ShaderMaterial, Vector3 } from "three";

import type { Haze } from "../finish.ts";
import { PLANE_VOXEL_METRES } from "../planes/plane-parts.ts";
import { ModelShelf } from "../solid/model-shelf.ts";
import { solidMaterial } from "../solid/solid-material.ts";
import { Spring } from "../spring.ts";
import { Arm, LEFT, RIGHT } from "../weapons/arm.ts";
import { SLEEVES } from "../weapons/holds.ts";
import { cockpitSolids, gripSolids, legSolids, STICK_FOOT, THROTTLE_FOOT, THROTTLE_LEVER } from "./cockpit-model.ts";
import { cockpitPlan, Dial } from "./cockpit-plans.ts";
import { DialsView } from "./dials-view.ts";
import { type Flight, readingsOf } from "./flight-readings.ts";
import { PanesView } from "./panes-view.ts";

/** Radians that the stick is moved at most, and the lever of the throttle to each side. */
const STICK_REACH = { back: 0.2, aside: 0.24 } as const;
const LEVER_REACH = 0.55;
/** What an aircraft turns and climbs, in radians per second, when its stick is moved all the way. */
const FULL_STICK = { turn: 1, climb: 0.9 } as const;
/** Needles lag behind and shake a little. */
const NEEDLE = { hertz: 1.6, damping: 0.75 } as const;
/** The needles that tell an angle must not lag. */
const PROMPT: ReadonlySet<Dial> = new Set([Dial.horizon, Dial.compass]);
const DIALS: readonly Dial[] = Object.values(Dial);

/** The inside of the aircraft that the player flies, as its pilot sees it. */
export class CockpitView {
  /** Where the eyes of the pilot are when they sit still, turned as the aircraft is. */
  readonly group = new Group();
  readonly #material: ShaderMaterial;
  /** All that is measured in voxels. */
  readonly #scaled = new Group();
  readonly #stick = new Group();
  readonly #lever = new Group();
  readonly #shelves: Readonly<Record<"hull" | "legs" | "stick" | "lever", ModelShelf>>;
  readonly #arms: Readonly<Record<"left" | "right", Arm>>;
  readonly #dials: DialsView;
  readonly #panes: PanesView;
  readonly #needles = DIALS.map(() => new Spring(NEEDLE.hertz, NEEDLE.damping));
  readonly #pull = { back: new Spring(3, 0.9), aside: new Spring(3, 0.9), throttle: new Spring(2, 1) };
  /** The aircraft whose cockpit this is, to know when it is another one. */
  #shown = "";

  constructor(haze: Haze) {
    this.#material = solidMaterial(haze, true);
    const [hull, legs] = [new Group(), new Group()];
    this.#dials = new DialsView(haze);
    this.#panes = new PanesView(haze);
    this.#scaled.scale.setScalar(PLANE_VOXEL_METRES);
    this.#scaled.add(hull, legs, this.#stick, this.#lever, this.#dials.mesh, this.#panes.glass, this.#panes.sight);
    this.#stick.position.set(...STICK_FOOT);
    this.#lever.position.set(...THROTTLE_FOOT);
    this.#shelves = {
      hull: new ModelShelf(hull, this.#material),
      legs: new ModelShelf(legs, this.#material),
      stick: new ModelShelf(this.#stick, this.#material),
      lever: new ModelShelf(this.#lever, this.#material),
    };
    this.#arms = { left: new Arm(LEFT, this.#material), right: new Arm(RIGHT, this.#material) };
    this.group.rotation.order = "YXZ";
    this.group.add(this.#scaled, this.#arms.left.group, this.#arms.right.group);
    this.group.visible = false;
  }

  /** Shows the cockpit of an aircraft `seconds` after the last frame, or none. */
  show(flight: Flight | null, seconds: number): void {
    this.group.visible = flight !== null;
    if (flight === null) {
      this.#shown = "";
      return;
    }
    const plan = cockpitPlan(flight);
    this.#enter(flight);
    const [x, y, z] = plan.eyes;
    const eyes = turnedOut(flight, [x * PLANE_VOXEL_METRES, y * PLANE_VOXEL_METRES, z * PLANE_VOXEL_METRES]);
    this.group.position.set(...plus(flight.place, eyes));
    this.group.rotation.set(flight.pitch, flight.yaw, flight.roll);
    this.#moveControls(flight, seconds);
    this.#dials.show(this.#settled(flight, seconds), flight.roll);
    this.#panes.show({ damage: 1 - flight.health / planeTraits(flight).health, oil: oilOnGlass(flight) });
  }

  dispose(): void {
    for (const shelf of Object.values(this.#shelves)) {
      shelf.dispose();
    }
    this.#arms.left.dispose();
    this.#arms.right.dispose();
    this.#dials.dispose();
    this.#panes.dispose();
    this.#material.dispose();
  }

  /** Builds the cockpit that somebody has just got into. */
  #enter(flight: Flight): void {
    const { kind, make, id } = flight;
    const name = `${kind} ${make} ${id}`;
    if (name === this.#shown) {
      return;
    }
    this.#shown = name;
    const plan = cockpitPlan(flight);
    this.#shelves.hull.show(`${kind} ${make}`, () => cockpitSolids(plan));
    this.#shelves.legs.show(`${make}`, () => legSolids(SLEEVES[make]));
    this.#shelves.stick.show(plan.grip, () => gripSolids(plan.grip).solids);
    this.#shelves.lever.show("lever", () => THROTTLE_LEVER);
    this.#dials.fit(plan.instruments);
    this.#panes.fit(plan);
    const readings = readingsOf(flight);
    for (const dial of DIALS) {
      const needle = this.#needles[dial];
      if (needle !== undefined) {
        needle.value = readings[dial];
      }
    }
  }

  #settled(flight: Flight, seconds: number): Record<Dial, number> {
    const readings = readingsOf(flight);
    for (const dial of DIALS) {
      const needle = this.#needles[dial];
      if (needle !== undefined && !PROMPT.has(dial)) {
        readings[dial] = needle.advance(readings[dial], seconds);
      }
    }
    return readings;
  }

  /** Moves the stick and the throttle, and the hands on them. */
  #moveControls(flight: Flight, seconds: number): void {
    const { turn, climb, throttle, rolls, make } = flight;
    const back = this.#pull.back.advance(MathUtils.clamp(climb / FULL_STICK.climb, -1, 1), seconds);
    const aside = this.#pull.aside.advance(MathUtils.clamp(turn / FULL_STICK.turn - rolls, -1, 1), seconds);
    this.#stick.rotation.set(back * STICK_REACH.back, 0, aside * STICK_REACH.aside);
    this.#lever.rotation.set(-this.#pull.throttle.advance(throttle, seconds) * LEVER_REACH, 0, 0);
    this.#stick.updateMatrix();
    this.#lever.updateMatrix();
    const { hand } = gripSolids(cockpitPlan(flight).grip);
    this.#hold(this.#arms.right, make, this.#stick, new Vector3(...hand), UPRIGHT_GRIP);
    this.#hold(this.#arms.left, make, this.#lever, new Vector3(0.1, 1.4, 0.1), LEVER_GRIP);
  }

  #hold(arm: Arm, make: Flight["make"], held: Group, at: Vector3, turn: Quaternion): void {
    const place = at.applyMatrix4(held.matrix).multiplyScalar(PLANE_VOXEL_METRES);
    arm.reach(make, place, held.quaternion.clone().multiply(turn));
  }
}

/** How much of the oil of an engine has been blown onto the glass behind it, from 0 to 1. Two engines lie aside. */
function oilOnGlass(flight: Flight): number {
  const isInFront = planeTraits(flight).engines === 1;
  return isInFront && flight.faults[PlanePart.engine] ? MathUtils.lerp(1, 0.4, flight.oil / OIL_TICKS) : 0;
}

/** A fist closes around what runs from front to back. That of the stick stands upright. */
const UPRIGHT_GRIP = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), Math.PI / 2 - 0.25);
const LEVER_GRIP = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), 0.2);
