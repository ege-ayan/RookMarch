import { ZombieAction, ZombieKind } from "@rookmarch/shared/night/zombie-kinds";
import { MathUtils } from "three";

import type { ZombieJoints } from "./zombie-joints.ts";

/** How long the arms go up before they come down, and how long all of it takes, in seconds. */
const SWIPE = { up: 0.5, over: 0.85 } as const;
/** When what it has lifted comes down on the ground, when its breath begins, and when it lets go of what it throws. */
const LANDS_SECONDS = 1;
const INHALES_SECONDS = 0.65;
const THROWS_SECONDS = 0.62;
/** When a gun of the dead goes off after it has begun to aim, in seconds. */
const FIRED_SECONDS = 1.3;
/** How long a leaper crouches before it flies, in seconds. */
const CROUCH_SECONDS = 0.55;
/** When the bell is struck, and when the card lies on the table. */
const RINGS_SECONDS = 1.3;
const DEALS_SECONDS = 1.3;

/** What one is busy with, and for how long. */
export type Act = { kind: ZombieKind; action: ZombieAction; age: number; stride: number; luck: number };

/** What an action changes about the walk. */
export function act(joints: ZombieJoints, { kind, action, age, stride, luck }: Act): void {
  switch (action) {
    case ZombieAction.walk:
    // How it comes in depends on where, and is not posed here.
    case ZombieAction.rise:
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
    case ZombieAction.howl:
      crank(joints, age);
      break;
    case ZombieAction.swell:
      swell(joints, age);
      break;
    case ZombieAction.leap:
      leap(joints, age);
      break;
    case ZombieAction.pin:
      kneel(joints, age);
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
    case ZombieAction.aim:
      aim(joints, age);
      break;
    case ZombieAction.slam:
      slam(joints, age);
      break;
    case ZombieAction.breathe:
      breathe(joints, age);
      break;
    case ZombieAction.sink:
      sink(joints, age);
      break;
    case ZombieAction.weep:
      weep(joints, age);
      break;
    case ZombieAction.hurl:
      hurl(joints, age);
      break;
    case ZombieAction.dance:
      dance(joints, age);
      break;
    case ZombieAction.ring:
      ring(joints, age);
      break;
    case ZombieAction.freeze:
      freeze(joints, kind, luck);
      break;
    case ZombieAction.plead:
      plead(joints, age);
      break;
    case ZombieAction.sing:
      sing(joints, age);
      break;
    case ZombieAction.deal:
      deal(joints, age);
      break;
    case ZombieAction.cast:
      if (kind === ZombieKind.foreman) {
        wind(joints, age);
      } else {
        conjure(joints, age);
      }
      break;
  }
}

/** How high the arms are in a blow: 1 just before they come down. */
export function swipeHeight(age: number): number {
  const { up, over } = SWIPE;
  return age < up ? MathUtils.smoothstep(age / up, 0, 1) : 1 - Math.min(1, (age - up) / ((over - up) * 0.35));
}

/** How far a gun is thrown back that is fired at a certain time: from 1 to 0. */
function recoilAt(age: number): number {
  const since = age - FIRED_SECONDS;
  return since < 0 ? 0 : Math.max(0, 1 - since * 1.6);
}

function swipe({ left, right, torso, jaw }: ZombieJoints, age: number): void {
  const raised = swipeHeight(age);
  left.rotation.set(1 + raised * 1.7, 0, 0.25);
  right.rotation.set(0.8 + raised * 2, 0, -0.25);
  torso.rotation.x = 0.12 * raised - 0.5 * (1 - raised);
  jaw.rotation.x = -0.75;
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
function reel({ left, right, torso, head, jaw }: ZombieJoints, age: number): void {
  left.rotation.set(0.1, 0, -0.2);
  right.rotation.set(0.1, 0, 0.2);
  torso.rotation.set(-0.3 + 0.12 * Math.sin(age * 3), 0, 0.2 * Math.sin(age * 2.2));
  head.rotation.set(-0.5, 0.5 * Math.sin(age * 4), 0.3 * Math.cos(age * 4));
  jaw.rotation.x = -0.7;
}

function aim({ left, right, torso, head }: ZombieJoints, age: number): void {
  left.rotation.set(1.3, 0, 0.5);
  right.rotation.set(1.52 + 0.7 * recoilAt(age), 0, 0);
  torso.rotation.set(0.1 * recoilAt(age), 0, 0);
  head.rotation.set(0, 0, 0);
}

function sink({ left, right, torso }: ZombieJoints, age: number): void {
  left.rotation.set(2.9, 0, -0.15);
  right.rotation.set(2.9, 0, 0.15);
  torso.rotation.set(-0.1, age * 5, 0);
}

/** Lifts both fists as high as they go, and drops everything on the ground. */
function slam(joints: ZombieJoints, age: number): void {
  const { left, right, torso, head, jaw } = joints;
  const raised = MathUtils.smoothstep(age / (LANDS_SECONDS * 0.8), 0, 1);
  const dropped = MathUtils.smoothstep((age - LANDS_SECONDS * 0.85) / (LANDS_SECONDS * 0.15), 0, 1);
  const height = 3 * raised - 2.2 * dropped;
  left.rotation.set(height, 0, 0.3);
  right.rotation.set(height, 0, -0.3);
  torso.rotation.set(0.35 * raised - 1.3 * dropped, 0, 0);
  head.rotation.set(0.3 + 0.4 * dropped, 0, 0);
  jaw.rotation.x = -0.8;
  if (dropped > 0) {
    joints.fold(0.45 * dropped);
  }
}

/** Leans back for air, and then lets it all out from one side to the other. */
function breathe(joints: ZombieJoints, age: number): void {
  const { left, right, torso, head, jaw } = joints;
  const isOut = age > INHALES_SECONDS;
  const shiver = isOut ? Math.sin(age * 40) * 0.03 : 0;
  const drawn = Math.min(1, age / INHALES_SECONDS);
  torso.rotation.set(isOut ? -0.35 : 0.4 * drawn, isOut ? Math.sin(age * 2.6) * 0.3 : 0, 0);
  head.rotation.set((isOut ? 0.25 : 0.4) + shiver, 0, 0);
  jaw.rotation.x = isOut ? -1 : -0.2;
  left.rotation.set(-0.4, 0, -0.7 - shiver);
  right.rotation.set(-0.4, 0, 0.7 + shiver);
}

/** Sits on the ground with its face in its hands. */
function weep(joints: ZombieJoints, age: number): void {
  const { left, right, torso, head } = joints;
  const sob = Math.max(0, Math.sin(age * 2.4)) * Math.sin(age * 17) * 0.06;
  joints.fold(1);
  torso.rotation.set(-0.75 + sob, 0, 0);
  head.rotation.set(-0.35 + sob * 2, 0, 0);
  left.rotation.set(2.25 + sob, 0, 0.45);
  right.rotation.set(2.25 + sob, 0, -0.45);
}

function hurl(joints: ZombieJoints, age: number): void {
  const { left, right, torso, head, jaw } = joints;
  const drawn = MathUtils.smoothstep(age / (THROWS_SECONDS * 0.75), 0, 1);
  const thrown = MathUtils.smoothstep((age - THROWS_SECONDS * 0.8) / (THROWS_SECONDS * 0.35), 0, 1);
  right.rotation.set(3.4 * drawn - 2.4 * thrown, 0, 0.3 * drawn);
  left.rotation.set(1.3 * drawn - 0.9 * thrown, 0, -0.2);
  torso.rotation.set(0.35 * drawn - 0.85 * thrown, -0.5 * drawn + 0.9 * thrown, 0);
  head.rotation.set(0.2 * thrown, 0, 0);
  jaw.rotation.x = -0.2 - 0.8 * thrown;
}

/** It would rather not. */
function dance(joints: ZombieJoints, age: number): void {
  const { left, right, torso, head, hips } = joints;
  const beat = age * 7.4;
  left.rotation.set(1.6 + Math.sin(beat) * 1.2, 0, -0.5);
  right.rotation.set(1.6 - Math.sin(beat) * 1.2, 0, 0.5);
  torso.rotation.set(0.08, Math.sin(beat * 0.5) * 0.5, Math.sin(beat) * 0.16);
  head.rotation.set(0.1, Math.sin(beat) * 0.4, 0);
  joints.step(beat, 0.8, 1);
  hips.position.y += Math.abs(Math.sin(beat)) * 1.8;
}

/** Turns the handle on its back, and howls along. */
function crank(joints: ZombieJoints, age: number): void {
  const { left, right, torso, head, jaw } = joints;
  right.rotation.set(-0.7 + 0.45 * Math.cos(age * 10), 0, 0.35 + 0.3 * Math.sin(age * 10));
  left.rotation.set(2.5, 0, -0.4 + 0.1 * Math.sin(age * 5));
  torso.rotation.set(0.18, 0.06 * Math.sin(age * 10), 0);
  head.rotation.set(0.55, 0, 0);
  jaw.rotation.x = -0.8;
}

function swell(joints: ZombieJoints, age: number): void {
  const { left, right, torso, head, jaw } = joints;
  const shiver = 0.08 * Math.sin(age * 46);
  left.rotation.set(0.5, 0, -1 - age * 0.5 + shiver);
  right.rotation.set(0.5, 0, 1 + age * 0.5 + shiver);
  torso.rotation.set(0.3 + shiver, 0, 0);
  head.rotation.set(0.5, shiver * 2, 0);
  jaw.rotation.x = -0.9;
}

/** Crouches like a cat, and then flies with its hands first. */
function leap(joints: ZombieJoints, age: number): void {
  const { left, right, torso, head, jaw, legs } = joints;
  if (age < CROUCH_SECONDS) {
    joints.fold(0.9);
    torso.rotation.set(-1, 0, 0);
    head.rotation.set(0.9, 0, 0);
    left.rotation.set(0.6, 0, -0.5);
    right.rotation.set(0.6, 0, 0.5);
    return;
  }
  torso.rotation.set(-1.15, 0, 0);
  head.rotation.set(0.95, 0, 0);
  jaw.rotation.x = -0.9;
  left.rotation.set(2.7, 0, -0.35);
  right.rotation.set(2.7, 0, 0.35);
  for (const { side, hip, knee } of legs) {
    hip.rotation.x = -0.9 + side * 0.25;
    knee.rotation.x = -0.5;
  }
}

/** On top of somebody, tearing at them. */
function kneel(joints: ZombieJoints, age: number): void {
  const { left, right, torso, head, jaw } = joints;
  joints.fold(1);
  const tear = Math.sin(age * 13);
  torso.rotation.set(-1.05, tear * 0.15, 0);
  head.rotation.set(0.5 + tear * 0.2, -tear * 0.3, 0);
  jaw.rotation.x = -0.45 - tear * 0.4;
  left.rotation.set(1.3 + tear * 0.7, 0, 0.1);
  right.rotation.set(1.3 - tear * 0.7, 0, -0.1);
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

/** Turns away and strikes the bell on its other hand, once and correctly. */
function ring(joints: ZombieJoints, age: number): void {
  const { left, right, torso, head, jaw } = joints;
  const struck = MathUtils.smoothstep(age / RINGS_SECONDS, 0.75, 1);
  const lifted = MathUtils.smoothstep(age / RINGS_SECONDS, 0, 0.6);
  left.rotation.set(1.25, 0, 0.35);
  right.rotation.set(0.9 + lifted * 1.4 - struck * 1.1, 0, -0.45);
  torso.rotation.set(-0.12 * lifted, 0, 0);
  head.rotation.set(-0.25, 0, 0.35 * lifted);
  jaw.rotation.x = -0.15;
}

/** Stands as it stood when somebody looked. Nothing about it depends on the time. */
function freeze(joints: ZombieJoints, kind: ZombieKind, luck: number): void {
  const { left, right, torso, head, jaw } = joints;
  if (kind === ZombieKind.concierge) {
    // Bowed over whoever is about to turn around.
    left.rotation.set(-0.4, 0, 0.3);
    right.rotation.set(-0.4, 0, -0.3);
    torso.rotation.set(-0.45, 0, 0);
    head.rotation.set(-0.3, 0, 0.5);
    jaw.rotation.x = -0.6;
    return;
  }
  const side = luck < 0.5 ? 1 : -1;
  head.rotation.set(-0.1, 0, side * (0.5 + luck * 0.5));
  if (luck % 0.34 < 0.12) {
    // Has just been about to touch somebody.
    left.rotation.set(1.75, 0, 0.15);
    right.rotation.set(1.6, 0, -0.1);
    torso.rotation.set(-0.3, 0, 0);
    jaw.rotation.x = -1.1;
  } else if (luck % 0.34 < 0.23) {
    left.rotation.set(0, 0, -0.05);
    right.rotation.set(0, 0, 0.05);
    torso.rotation.set(0, 0, 0);
    jaw.rotation.x = -0.1;
  } else {
    left.rotation.set(2.9, 0, -0.5);
    right.rotation.set(0.4, 0, 0.2);
    torso.rotation.set(-0.15, 0, side * 0.3);
    jaw.rotation.x = -0.8;
  }
}

/** Lies on its face and holds out a hand, as somebody would who can still be helped. */
function plead(joints: ZombieJoints, age: number): void {
  const { left, right, torso, head, jaw, hips, legs } = joints;
  const trembling = Math.sin(age * 9) * 0.05;
  hips.rotation.set(0, 0, 0);
  torso.rotation.set(0.25, 0.12, 0);
  head.rotation.set(0.75, 0.2 * Math.sin(age * 0.9), 0);
  jaw.rotation.x = -0.2 - 0.1 * Math.sin(age * 5);
  left.rotation.set(0.6, 0, -0.9);
  right.rotation.set(2.7 + trembling, 0, 0.15 + trembling);
  const [one, other] = legs;
  one.hip.rotation.x = 0.05;
  other.hip.rotation.x = 0.5;
  other.knee.rotation.x = -0.9;
}

/** The great note: everything goes up but the audience. */
function sing(joints: ZombieJoints, age: number): void {
  const { left, right, torso, head, jaw } = joints;
  const swelling = MathUtils.smoothstep(age, 0, 0.9);
  const vibrato = Math.sin(age * 38) * 0.025 * swelling;
  left.rotation.set(1.1 + swelling * 0.7, 0, -0.5 - swelling * 0.8 + vibrato);
  right.rotation.set(1.1 + swelling * 0.7, 0, 0.5 + swelling * 0.8 - vibrato);
  torso.rotation.set(0.3 * swelling + vibrato, 0, 0);
  head.rotation.set(0.5 * swelling + vibrato, 0, 0);
  jaw.rotation.x = -0.3 - 1.1 * swelling;
}

/** Looks at its hand, takes a card and slams it down for all to see. */
function deal(joints: ZombieJoints, age: number): void {
  const { left, right, torso, head, jaw } = joints;
  const chosen = MathUtils.smoothstep(age / DEALS_SECONDS, 0.1, 0.5);
  const slammed = MathUtils.smoothstep(age / DEALS_SECONDS, 0.8, 1);
  left.rotation.set(1.9, 0, 0.35);
  right.rotation.set(1.5 + chosen * 1.5 - slammed * 2.4, 0, -0.3 + chosen * 0.5);
  torso.rotation.set(0.15 * chosen - 0.55 * slammed, 0.25 * chosen - 0.4 * slammed, 0);
  head.rotation.set(-0.1 + 0.2 * slammed, 0.3 * (1 - chosen), 0);
  jaw.rotation.x = -0.1 - 0.7 * slammed;
}

/** Winds up what hangs on its chest. */
function wind(joints: ZombieJoints, age: number): void {
  const { left, right, torso, head, jaw } = joints;
  const turn = age * 9;
  left.rotation.set(1.1, 0, 0.75);
  right.rotation.set(1.05 + 0.14 * Math.sin(turn), 0, -0.7 + 0.14 * Math.cos(turn));
  torso.rotation.set(-0.25, 0, 0.03 * Math.sin(turn));
  head.rotation.set(-0.55, 0, 0);
  jaw.rotation.x = -0.1;
}

function conjure(joints: ZombieJoints, age: number): void {
  const { left, right, torso, head, jaw } = joints;
  const trembling = Math.sin(age * 24) * 0.06;
  left.rotation.set(2.1 + trembling, 0, -0.75);
  right.rotation.set(2.1 - trembling, 0, 0.75);
  torso.rotation.set(0.24, 0, 0);
  head.rotation.set(0.4, 0, 0);
  jaw.rotation.x = -0.7;
}
