import { lookAlong, shortestTurn } from "@rookmarch/shared/movement/angles";
import type { Position } from "@rookmarch/shared/movement/collision";
import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";

import type { HudAftermath } from "../hud/hud-state.ts";
import type { Viewpoint } from "../scene/world-view.ts";
import { type Following, followingViewpoint, type Look } from "./follow-view.ts";
import { planeOf, type Scenery, tankOf } from "./scenery.ts";

/** How long the player sees the place where they fell, then their killer, and then at least the choice before a life. */
const SECONDS = { fallen: 3, killer: 3, choice: 3 } as const;

/** This share of the way to their killer a fallen player's head turns each second. */
const TURNING = 3;

/** How the camera looks at a killer: on foot, in a tank and in an aircraft. Low, as words stand under them. */
const SHOTS = {
  person: { above: 0.85, behind: 3.4, room: 0.25 },
  tank: { above: 1.4, behind: 11, room: 0.8 },
  plane: { above: -2, behind: 16, room: 0.8 },
} as const satisfies Record<string, Following>;
/** From where, in radians away from where the killer looks. The first is best: into their face, a little from the side. */
const SIDES = [Math.PI - 0.6, Math.PI + 0.6, Math.PI / 2, -Math.PI / 2, 0.4] as const;
/** A side will do from which the camera gets at least this share of its way back. */
const FREE_SHARE = 0.8;
const CAMERA = { pitch: -0.14, turnPerSecond: 0.16 } as const;

type Subject = { place: Position; yaw: number; following: Following };

type Death = {
  since: number;
  /** When there is nothing more to see. */
  endsAt: number;
  /** Null for whoever has only themselves to blame. */
  killerId: number | null;
  /** The killer as they were last seen. */
  subject: Subject | null;
  /** They have died too, and may come back somewhere else. */
  isAvenged: boolean;
  /** How far away they were. */
  metres: number | null;
  /** Where the camera looks when it comes to them. */
  opening: number | null;
};

/** What a player sees between their death and the choice before their next life. Times are in milliseconds. */
export class Aftermath {
  #death: Death | null = null;

  begin(killerId: number | null, now: number): void {
    const seconds = SECONDS.fallen + (killerId === null ? 0 : SECONDS.killer);
    const nothingYet = { subject: null, isAvenged: false, metres: null, opening: null };
    this.#death = { since: now, endsAt: now + seconds * 1000, killerId, ...nothingYet };
  }

  /** The player is in the battle again, or has left it. */
  forget(): void {
    this.#death = null;
  }

  /** The player has seen enough. */
  skip(now: number): void {
    if (this.#death !== null) {
      this.#death.endsAt = Math.min(this.#death.endsAt, now);
    }
  }

  /** Follows the killer. Call in every frame. */
  watch(scenery: Scenery, ownPlace: Position | null): void {
    const death = this.#death;
    if (death === null || death.killerId === null || death.isAvenged) {
      return;
    }
    const pose = scenery.poses.find(({ id }) => id === death.killerId);
    death.isAvenged = pose?.isAlive === false && death.subject !== null;
    const subject = subjectOf(death.killerId, scenery);
    if (subject !== null && !death.isAvenged) {
      death.subject = subject;
      death.metres ??= ownPlace === null ? null : Math.round(distance(ownPlace, subject.place));
    }
  }

  isPlaying(now: number): boolean {
    return this.#death !== null && now < this.#death.endsAt;
  }

  /** Until whoever comes back by themselves has had time to choose, and 0 for all others. */
  secondsLeft(now: number): number {
    const endsAt = this.#death === null ? now : this.#death.endsAt + SECONDS.choice * 1000;
    return Math.max(0, Math.ceil((endsAt - now) / 1000));
  }

  /** Turns the head of a fallen player towards their killer. */
  turned(look: Look, from: Position | null, seconds: number, now: number): Look {
    const subject = this.#death?.subject ?? null;
    if (subject === null || from === null || !this.isPlaying(now)) {
      return look;
    }
    const [x, y, z] = subject.place;
    const wanted = lookAlong([x - from[0], y + subject.following.above - from[1], z - from[2]]);
    const share = Math.min(1, seconds * TURNING);
    return {
      yaw: look.yaw + shortestTurn(look.yaw, wanted.yaw) * share,
      pitch: look.pitch + (wanted.pitch - look.pitch) * share,
    };
  }

  /** Where the camera sees the killer from, null while it is not on them. */
  viewpoint(world: VoxelWorld, now: number): Viewpoint | null {
    const death = this.#death;
    if (death === null || death.subject === null || !this.#isOnKiller(now)) {
      return null;
    }
    const { place, following } = death.subject;
    death.opening ??= openingYaw(world, death.subject);
    const seconds = (now - death.since) / 1000 - SECONDS.fallen;
    const look = { yaw: death.opening + seconds * CAMERA.turnPerSecond, pitch: CAMERA.pitch };
    return followingViewpoint(world, place, look, following);
  }

  /** Null when it is over. */
  hud(now: number): HudAftermath | null {
    return this.isPlaying(now) ? { isOnKiller: this.#isOnKiller(now), metres: this.#death?.metres ?? null } : null;
  }

  #isOnKiller(now: number): boolean {
    const death = this.#death;
    return (
      this.isPlaying(now) && death !== null && death.subject !== null && now >= death.since + SECONDS.fallen * 1000
    );
  }
}

function subjectOf(id: number, { poses, tanks, planes }: Scenery): Subject | null {
  const [tank, plane] = [tankOf(id, tanks), planeOf(id, planes)];
  if (tank !== null) {
    return { place: tank.place, yaw: tank.yaw + tank.turretYaw, following: SHOTS.tank };
  }
  if (plane !== null) {
    return { place: plane.place, yaw: plane.yaw, following: SHOTS.plane };
  }
  const pose = poses.find((one) => one.id === id);
  return pose === undefined ? null : { place: pose.feet, yaw: pose.yaw, following: SHOTS.person };
}

/** The first side with room for the camera, or else the one with the most. */
function openingYaw(world: VoxelWorld, { place, yaw, following }: Subject): number {
  const above: Position = [place[0], place[1] + following.above, place[2]];
  const sides = SIDES.map((side) => {
    const look = { yaw: yaw + side, pitch: CAMERA.pitch };
    return { yaw: look.yaw, metres: distance(above, followingViewpoint(world, place, look, following).eyes) };
  });
  const free = sides.find(({ metres }) => metres >= following.behind * FREE_SHARE);
  return (free ?? sides.reduce((best, side) => (side.metres > best.metres ? side : best))).yaw;
}

function distance(from: Position, to: Position): number {
  return Math.hypot(from[0] - to[0], from[1] - to[1], from[2] - to[2]);
}
