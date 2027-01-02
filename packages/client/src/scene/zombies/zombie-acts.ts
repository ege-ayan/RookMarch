import { ZombieAction } from "@rookmarch/shared/night/zombie-kinds";
import { MathUtils } from "three";

import type { Stance } from "./shown-zombie.ts";
import type { ZombieJoints } from "./zombie-joints.ts";

/** How long the arms go up before they come down, and how long all of it takes, in seconds. */
const SWIPE = { up: 0.5, over: 0.85 } as const;

/** What an action changes about the walk. */
export function act(joints: ZombieJoints, { action, age, stride }: Stance): void {
  switch (action) {
    case ZombieAction.walk:
    // Only a howler calls, and its elbows belong to that.
    case ZombieAction.howl:
      break;
    case ZombieAction.rise:
      clawUp(joints, age);
      break;
    case ZombieAction.swipe:
      swipe(joints, age);
      break;
    case ZombieAction.climb:
      climb(joints, age);
      break;
    case ZombieAction.stagger:
      stagger(joints, age);
      break;
    case ZombieAction.stamp:
      scrape(joints, age);
      break;
    case ZombieAction.charge:
      charge(joints, stride);
      break;
    case ZombieAction.stunned:
      reel(joints, age);
      break;
  }
}

/** How high the arms are in a blow: 1 just before they come down. */
export function swipeHeight(age: number): number {
  const { up, over } = SWIPE;
  return age < up ? MathUtils.smoothstep(age / up, 0, 1) : 1 - Math.min(1, (age - up) / ((over - up) * 0.35));
}

/** Two hands come out of the ground first. */
function clawUp({ left, right }: ZombieJoints, age: number): void {
  const claw = Math.sin(age * 11);
  left.rotation.set(2.6 + claw * 0.3, 0, -0.2);
  right.rotation.set(2.7 - claw * 0.3, 0, 0.2);
}

function swipe({ left, right, torso }: ZombieJoints, age: number): void {
  const raised = swipeHeight(age);
  left.rotation.set(1 + raised * 1.7, 0, 0.25);
  right.rotation.set(0.8 + raised * 2, 0, -0.25);
  torso.rotation.x = 0.12 * raised - 0.5 * (1 - raised);
}

function climb(joints: ZombieJoints, age: number): void {
  const reach = Math.sin(age * 7);
  joints.left.rotation.set(2.5 + reach * 0.5, 0, 0);
  joints.right.rotation.set(2.5 - reach * 0.5, 0, 0);
  joints.torso.rotation.x = -0.15;
  joints.step(age * 7, 1, 1);
}

function stagger({ left, right, torso, head }: ZombieJoints, age: number): void {
  const shaken = Math.sin(Math.min(1, age / 0.3) * Math.PI);
  left.rotation.set(0.7 + shaken * 0.5, 0, -0.9 * shaken);
  right.rotation.set(0.5, 0, 1.1 * shaken);
  torso.rotation.set(0.4 * shaken, shaken * 0.4, 0);
  head.rotation.x = 0.5 * shaken;
}

function charge(joints: ZombieJoints, stride: number): void {
  joints.left.rotation.set(-0.7, 0, -0.35);
  joints.right.rotation.set(-0.5, 0, 0.35);
  joints.torso.rotation.set(-0.95, 0, 0);
  joints.head.rotation.x = 0.6;
  joints.step(stride * 0.8, 1, 1);
}

/** Has no idea where it is. */
function reel({ left, right, torso, head }: ZombieJoints, age: number): void {
  left.rotation.set(0.1, 0, -0.2);
  right.rotation.set(0.1, 0, 0.2);
  torso.rotation.set(-0.3 + 0.12 * Math.sin(age * 3), 0, 0.2 * Math.sin(age * 2.2));
  head.rotation.set(-0.5, 0.5 * Math.sin(age * 4), 0.3 * Math.cos(age * 4));
}

/** Paws the ground with one foot. */
function scrape(joints: ZombieJoints, age: number): void {
  const { left, right, torso, head, legs } = joints;
  torso.rotation.set(-0.8, 0, 0);
  head.rotation.set(0.45 + 0.1 * Math.sin(age * 20), 0, 0);
  left.rotation.set(-0.3, 0, -0.5);
  right.rotation.set(-0.3, 0, 0.5);
  const [, leg] = legs;
  const kick = (age * 2.6) % 1;
  leg.hip.rotation.x = 0.7 - kick * 1.3;
  leg.knee.rotation.x = -0.9 + kick * 0.6;
}
