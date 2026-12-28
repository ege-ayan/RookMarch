import type { HandWeapon } from "@rookmarch/shared/combat/arsenal";
import { MathUtils } from "three";

import { type Spot, shifted, spotAt, type Track } from "../weapons/track.ts";
import { Carriage, carriageOf } from "../weapons/weapon-models.ts";
import type { Motion } from "./steps.ts";

/** Where a weapon is gripped, in voxels from between the shoulders, and how it is turned, in radians. */
export type Stand = { at: Spot; turn: Spot };

type Stands = {
  /** Pointed at something, carried at ease, and in a sprint. */
  ready: Stand;
  carried: Stand;
  sprinting: Stand;
  /** Where a blow ends. */
  struck: Stand;
  /** How far the shoulders are turned from where their bearer looks, in radians to the left. */
  twist: number;
};

const STANDS: Readonly<Record<Carriage, Stands>> = {
  // Pressed to the right shoulder. The butt comes around from the right.
  [Carriage.long]: {
    ready: { at: [2, 1.5, -5.6], turn: [0, 0, 0] },
    carried: { at: [2.3, -3.4, -2.9], turn: [-0.14, 0.72, 0.12] },
    sprinting: { at: [2.6, -3, -3.4], turn: [0.45, 0.95, 0.2] },
    struck: { at: [-1.4, 1.4, -7.4], turn: [0, 2.35, 0.2] },
    twist: -0.55,
  },
  // A tube lies on the shoulder, and is shoved ahead.
  [Carriage.shoulder]: {
    ready: { at: [3.4, 1.9, -4], turn: [0, 0, 0] },
    carried: { at: [3.4, 1.7, -3.6], turn: [0.16, 0.1, 0] },
    sprinting: { at: [3.3, 1.5, -3.4], turn: [0.3, 0.15, 0] },
    struck: { at: [1.4, 1.4, -8.4], turn: [0, 0.5, 0] },
    twist: -0.35,
  },
  // Everything else comes down from above.
  [Carriage.short]: {
    ready: { at: [0.7, 1.6, -7.6], turn: [0, 0, 0] },
    carried: { at: [1.1, -2.4, -6.4], turn: [-0.5, 0.2, 0] },
    sprinting: { at: [1.4, -2, -5.2], turn: [0.5, 0.35, 0] },
    struck: { at: [-1, 0.4, -8.6], turn: [-0.7, 0.4, 0.4] },
    twist: -0.2,
  },
  [Carriage.blade]: {
    ready: { at: [3.8, -2, -6.2], turn: [0.1, 0, 0] },
    carried: { at: [4.2, -3.6, -5.6], turn: [-0.3, 0, 0] },
    sprinting: { at: [4.6, -3.4, -4.4], turn: [0.4, 0.2, 0] },
    struck: { at: [-0.4, -0.6, -8.6], turn: [-1.7, 0.6, 0.5] },
    twist: -0.3,
  },
};
const RAISED: Stand = { at: [5.4, 5, -3.4], turn: [0.5, -0.4, -0.5] };
/** Held up and turned over to be loaded, on top of how it is carried. */
const LOADED: Stand = { at: [-0.9, 1.6, 0.2], turn: [0.45, -0.1, -0.5] };

/** The way that whoever holds this stands. Those with nothing in their hands face what they look at. */
export function twistOf(weapon: HandWeapon | null): number {
  return weapon === null ? 0 : STANDS[carriageOf(weapon)].twist;
}

/** Where a weapon is in the middle of all this. */
export function standOf(weapon: HandWeapon | null, motion: Motion): Stand {
  const carriage = weapon === null ? Carriage.long : carriageOf(weapon);
  return { at: spotOf(carriage, "at", motion), turn: spotOf(carriage, "turn", motion) };
}

function spotOf(carriage: Carriage, kind: keyof Stand, { ready, sprint, blow, load }: Motion): Spot {
  const stands = STANDS[carriage];
  const [x, y, z] = LOADED[kind];
  const eased = MathUtils.smoothstep(load, 0, 1);
  const idle = between(stands.carried[kind], stands.sprinting[kind], sprint);
  const rest = shifted(between(idle, stands.ready[kind], ready), [x * eased, y * eased, z * eased]);
  return blow < 1 ? spotAt(blowOf(carriage, kind, rest), blow) : rest;
}

/** The way of a weapon in a blow. A butt is seen to land at once, as its bearer has swung it already. */
function blowOf(carriage: Carriage, kind: keyof Stand, rest: Spot): Track {
  const struck = STANDS[carriage].struck[kind];
  return [
    [0, rest],
    carriage === Carriage.blade ? [0.12, RAISED[kind]] : [0.02, rest],
    [0.26, struck],
    [0.44, struck],
    [1, rest],
  ];
}

export function between(from: Spot, to: Spot, share: number): Spot {
  return [
    MathUtils.lerp(from[0], to[0], share),
    MathUtils.lerp(from[1], to[1], share),
    MathUtils.lerp(from[2], to[2], share),
  ];
}
