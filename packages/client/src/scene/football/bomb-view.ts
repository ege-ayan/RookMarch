import { BALL_RADIUS, MOST_STRAIN } from "@rookmarch/shared/football/ball";
import type { Position } from "@rookmarch/shared/movement/collision";
import {
  type BufferGeometry,
  Color,
  Group,
  InstancedMesh,
  Object3D,
  Quaternion,
  type ShaderMaterial,
  Vector3,
} from "three";

import type { ShownBall } from "#/play/ball-in-play.ts";
import { ticksPerSecond } from "#/play/fuse.ts";

import type { Haze } from "../finish.ts";
import { modelGeometry } from "../solid/box-model.ts";
import { shining, solidMaterial } from "../solid/solid-material.ts";
import { Sun } from "../sun/sun.ts";
import { BOMB_MODEL, BOMB_VOXEL_METRES } from "./bomb-model.ts";

/** What is this much further on in the next frame is another bomb, in metres. */
const REPLACED_METRES = 6;
/** Bombs fall with their nose down. */
const NOSE_DOWN = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -Math.PI / 2);
const UP = new Vector3(0, 1, 0);
/** From the share of what it can take at which it glows at all, and at which it lights up by itself. */
const GLOW = { from: 0.15, shines: 0.55 } as const;
const COLD = new Color("#ffffff");
const HOT = new Color(2.6, 0.55, 0.35);
const ABLAZE = shining(new Color("#ff7a4a"));

/** Draws the bomb that is played with. It rolls as it moves, and glows the more it has taken. */
export class BombView {
  readonly group = new Group();
  readonly #material: ShaderMaterial;
  readonly #mesh: InstancedMesh;
  readonly #placed = new Object3D();
  readonly #tint = new Color();
  readonly #corners: readonly Vector3[];
  #last: Position | null = null;
  /** From 0 to 1 and over again, each time it ticks. */
  #beat = 0;

  constructor(haze: Haze) {
    this.#material = solidMaterial(haze);
    const geometry = modelGeometry(BOMB_MODEL);
    this.#corners = cornersIn(geometry);
    this.#mesh = new InstancedMesh(geometry, this.#material, 1);
    this.#mesh.setColorAt(0, COLD);
    // Its bounds would have to be worked out anew every time.
    this.#mesh.frustumCulled = false;
    this.#mesh.visible = false;
    this.#placed.scale.setScalar(BOMB_VOXEL_METRES);
    Sun.castFrom(this.#mesh);
    this.group.add(this.#mesh);
  }

  show(ball: ShownBall | null, seconds: number): void {
    this.#mesh.visible = ball !== null;
    if (ball === null) {
      this.#last = null;
      return;
    }
    this.#roll(ball.place);
    const [x, y, z] = ball.place;
    this.#placed.position.set(x, y - BALL_RADIUS + depthOf(this.#corners, this.#placed.quaternion), z);
    this.#placed.updateMatrix();
    this.#mesh.setMatrixAt(0, this.#placed.matrix);
    this.#mesh.setColorAt(0, this.#glow(ball.strain / MOST_STRAIN, seconds));
    this.#mesh.instanceMatrix.needsUpdate = true;
    if (this.#mesh.instanceColor !== null) {
      this.#mesh.instanceColor.needsUpdate = true;
    }
  }

  dispose(): void {
    this.#mesh.geometry.dispose();
    this.#mesh.dispose();
    this.#material.dispose();
  }

  #roll(place: Position): void {
    const before = this.#last;
    this.#last = place;
    const way = before === null ? null : new Vector3(place[0] - before[0], 0, place[2] - before[2]);
    if (way === null || way.length() > REPLACED_METRES) {
      this.#placed.quaternion.copy(NOSE_DOWN);
      return;
    }
    const metres = way.length();
    if (metres > 0) {
      const axis = new Vector3(way.z / metres, 0, -way.x / metres);
      this.#placed.quaternion.premultiply(new Quaternion().setFromAxisAngle(axis, metres / BALL_RADIUS)).normalize();
    }
  }

  #glow(share: number, seconds: number): Color {
    if (share < GLOW.from) {
      this.#beat = 0;
      return this.#tint.copy(COLD);
    }
    this.#beat = (this.#beat + seconds * ticksPerSecond(share)) % 1;
    const light = (1 - this.#beat) ** 2;
    return share > GLOW.shines && light > 0.5
      ? this.#tint.copy(ABLAZE)
      : this.#tint.copy(COLD).lerp(HOT, share * (0.25 + 0.75 * light));
  }
}

/** Every corner once, in metres from the middle. */
function cornersIn(geometry: BufferGeometry): Vector3[] {
  const places = geometry.getAttribute("position");
  const corners = new Map<string, Vector3>();
  for (let index = 0; index < places.count; index += 1) {
    const corner = new Vector3().fromBufferAttribute(places, index).multiplyScalar(BOMB_VOXEL_METRES);
    corners.set(corner.toArray().join(), corner);
  }
  return Array.from(corners.values());
}

/** How far the lowest corner lies below the middle, in metres, or else the bomb would hover or sink in. */
function depthOf(corners: readonly Vector3[], turn: Quaternion): number {
  const up = UP.clone().applyQuaternion(turn.clone().invert());
  return -Math.min(...corners.map((corner) => corner.dot(up)));
}
