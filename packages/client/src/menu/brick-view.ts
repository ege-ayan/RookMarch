import { Color, Euler, type Matrix4, Object3D, Vector3 } from "three";

import { type Brick, chance } from "./bricks.ts";

/** Where the figure stands on the page, in pixels, and how it is turned towards whoever looks, in radians. */
export type Stance = { x: number; y: number; brick: number; yaw: number; pitch: number };

/** The lamp over it, in pixels of the page. */
export type Lamp = { x: number; y: number; reach: number };

/** From the eyes to the middle of the figure, in bricks. */
const DISTANCE = 46;
/** Half of what a brick measures, so that a seam stays between two of them. */
const HALF = { across: 0.46, deep: 1.15 } as const;
const LIGHT = { least: 0.2, lamp: 1.05, grain: 0.1 } as const;

type Side = {
  corners: readonly (readonly [x: number, y: number, z: number])[];
  /** Which way it looks. */
  normal: Vector3;
  brightness: number;
};

/** The five sides of a brick that can be seen, as nobody gets behind it. y goes down, z towards the eyes. */
const SIDES: readonly Side[] = [
  { corners: quad([-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]), normal: new Vector3(0, 0, 1), brightness: 1 },
  { corners: quad([-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]), normal: new Vector3(0, -1, 0), brightness: 0.8 },
  { corners: quad([-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]), normal: new Vector3(0, 1, 0), brightness: 0.24 },
  { corners: quad([-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1]), normal: new Vector3(-1, 0, 0), brightness: 0.5 },
  { corners: quad([1, -1, 1], [1, -1, -1], [1, 1, -1], [1, 1, 1]), normal: new Vector3(1, 0, 0), brightness: 0.4 },
];

const figure = new Object3D();
const single = new Object3D();
const corner = new Vector3();
const towards = new Vector3();
const middle = new Vector3();
const painted = new Color();

/** Draws bricks as solid blocks, those at the back first. */
export function drawBricks(
  context: CanvasRenderingContext2D,
  bricks: readonly Brick[],
  stance: Stance,
  lamp: Lamp,
): void {
  figure.setRotationFromEuler(new Euler(stance.pitch, stance.yaw, 0));
  figure.updateMatrixWorld(true);
  const ordered = bricks
    .map((brick, index) => {
      const { x, y, z } = corner.set(...brick.place).applyMatrix4(figure.matrixWorld);
      // Of two at the same depth the one further out is behind, as the eyes see past its inner side.
      return { brick, index, nearness: z * 40 - Math.hypot(x, y) };
    })
    .toSorted((one, other) => one.nearness - other.nearness);
  for (const { brick, index } of ordered) {
    drawBrick(context, { brick, grain: chance(index, 7) }, stance, lamp);
  }
}

function drawBrick(
  context: CanvasRenderingContext2D,
  { brick, grain }: { brick: Brick; grain: number },
  stance: Stance,
  lamp: Lamp,
): void {
  const { place, size, spin, color } = brick;
  single.position.set(...place);
  single.rotation.set(spin, spin, 0);
  single.updateMatrix();
  const matrix = single.matrix.premultiply(figure.matrixWorld);
  middle.setFromMatrixPosition(matrix);
  const [x, y] = onPage(middle, stance);
  const away = Math.hypot(x - lamp.x, y - lamp.y) / lamp.reach;
  const light = LIGHT.least + LIGHT.lamp / (1 + 2.2 * away * away) - LIGHT.grain * grain;
  for (const { corners, normal, brightness } of SIDES) {
    towards.copy(normal).transformDirection(matrix);
    if (towards.dot(corner.set(0, 0, DISTANCE).sub(middle)) <= 0) {
      continue;
    }
    painted.copy(color).multiplyScalar(light * brightness);
    context.fillStyle = `#${painted.getHexString()}`;
    fillSide(context, corners, { matrix, size, stance });
  }
}

function fillSide(
  context: CanvasRenderingContext2D,
  corners: Side["corners"],
  { matrix, size, stance }: { matrix: Matrix4; size: number; stance: Stance },
): void {
  context.beginPath();
  for (const [x, y, z] of corners) {
    corner.set(x * HALF.across * size, y * HALF.across * size, z * (size < 1 ? HALF.across : HALF.deep) * size);
    context.lineTo(...onPage(corner.applyMatrix4(matrix), stance));
  }
  context.closePath();
  context.fill();
}

function onPage({ x, y, z }: Vector3, { x: right, y: down, brick }: Stance): [x: number, y: number] {
  const scale = (brick * DISTANCE) / (DISTANCE - z);
  return [right + x * scale, down + y * scale];
}

function quad(...corners: Side["corners"]): Side["corners"] {
  return corners;
}
