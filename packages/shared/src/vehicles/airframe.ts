import { entryInto, grown, type HitBox } from "../combat/boxes.ts";
import type { Position } from "../movement/collision.ts";
import { turnedIn } from "./attitude.ts";
import type { PlaneState } from "./plane.ts";
import { PlanePart, STUB_METRES } from "./plane-faults.ts";
import type { PlaneType } from "./plane-kinds.ts";
import { planeTraits } from "./plane-traits.ts";

export type Airborne = Pick<PlaneState, "place" | "yaw" | "pitch" | "roll">;

/** Metres from the middle. A little larger than what is seen, as aircraft are hard enough to hit. */
const BOXES: readonly HitBox[] = [
  { from: [-0.8, -0.9, -4.8], to: [0.8, 1.1, 5] },
  { from: [-2.2, -0.2, 3.4], to: [2.2, 1.9, 5] },
];
/** From the middle of an aircraft to the end of a wing. */
const WING_METRES = 5.8;

/** Where the pilot sits in every type, from their lap to the top of their head. */
const PILOT: HitBox = { from: [-0.45, 0.15, -0.7], to: [0.45, 1.1, 0.7] };
/** Metres that a bullet goes on inside an aircraft. The engine, the floor and the whole tail stop it. */
const PIERCED_METRES = 1;

/** How much of the straight line between two places lies before an aircraft, or `fuse` metres from it. Null for a miss. */
export function firstAirframe(
  plane: Airborne & Pick<PlaneState, "faults">,
  from: Position,
  to: Position,
  fuse = 0,
): number | null {
  const [start, end] = [seenFrom(plane, from), seenFrom(plane, to)];
  const shares = [...BOXES, wingsOf(plane)].flatMap((box) => entryInto(grown(box, fuse), start, end)?.share ?? []);
  return shares.length === 0 ? null : Math.min(...shares);
}

function wingsOf({ faults }: Pick<PlaneState, "faults">): HitBox {
  const left = faults[PlanePart.leftWing] ? STUB_METRES : WING_METRES;
  const right = faults[PlanePart.rightWing] ? STUB_METRES : WING_METRES;
  return { from: [-left, -0.6, -1.7], to: [right, 0.4, 1.3] };
}

/** Whether a bullet that meets an aircraft there, flying that way, comes through to its pilot. */
export function reachesPilot(plane: Airborne, place: Position, velocity: Position): boolean {
  const start = seenFrom(plane, place);
  const [x, y, z] = turnedIn(plane, velocity);
  const share = PIERCED_METRES / Math.hypot(x, y, z);
  return entryInto(PILOT, start, [start[0] + x * share, start[1] + y * share, start[2] + z * share]) !== null;
}

/** A place as measured from the middle of an aircraft, the way that it is turned. */
export function seenFrom(plane: Airborne, [x, y, z]: Position): Position {
  return turnedIn(plane, [x - plane.place[0], y - plane.place[1], z - plane.place[2]]);
}

/** Metres from the middle of an aircraft with two engines to each of them. */
const ENGINE_ASIDE = 2.2;

const TAIL: readonly HitBox[] = [
  { from: [-0.8, -0.9, 2.6], to: [0.8, 1.1, 5] },
  { from: [-2.2, -0.2, 3.4], to: [2.2, 1.9, 5] },
];
const LEFT_WING: HitBox = { from: [-5.8, -0.6, -1.7], to: [-0.8, 0.4, 1.3] };
const RIGHT_WING: HitBox = { from: [0.8, -0.6, -1.7], to: [5.8, 0.4, 1.3] };

/** Together these fill the boxes of an airframe. Where two of them meet, the first one counts. */
const WITH_ONE_ENGINE: readonly (readonly [PlanePart, readonly HitBox[]])[] = [
  [PlanePart.engine, [{ from: [-0.8, -0.9, -4.8], to: [0.8, 1.1, -1.8] }]],
  [PlanePart.body, [{ from: [-0.8, -0.9, -1.8], to: [0.8, 1.1, 2.6] }]],
  [PlanePart.tail, TAIL],
  [PlanePart.leftWing, [LEFT_WING]],
  [PlanePart.rightWing, [RIGHT_WING]],
];
const WITH_TWO_ENGINES: typeof WITH_ONE_ENGINE = [
  [
    PlanePart.engine,
    [-ENGINE_ASIDE, ENGINE_ASIDE].map((x) => ({ from: [x - 0.5, -0.7, -4.6], to: [x + 0.5, 0.5, -0.9] })),
  ],
  [PlanePart.body, [{ from: [-0.8, -0.9, -4.8], to: [0.8, 1.1, 2.6] }]],
  [PlanePart.tail, TAIL],
  [PlanePart.leftWing, [LEFT_WING]],
  [PlanePart.rightWing, [RIGHT_WING]],
];

/** The part of an aircraft that is closest to a place, such as the one where a shell bursts beside it. */
export function partAt(plane: Airborne & PlaneType, place: Position): PlanePart {
  const spot = seenFrom(plane, place);
  const parts = planeTraits(plane).engines === 1 ? WITH_ONE_ENGINE : WITH_TWO_ENGINES;
  let [closest, least]: [PlanePart, number] = [PlanePart.body, Number.POSITIVE_INFINITY];
  for (const [part, boxes] of parts) {
    const metres = Math.min(...boxes.map((box) => metresTo(box, spot)));
    if (metres < least) {
      [closest, least] = [part, metres];
    }
  }
  return closest;
}

function metresTo({ from, to }: HitBox, spot: Position): number {
  const away = ([0, 1, 2] as const).map((axis) => Math.max(from[axis] - spot[axis], 0, spot[axis] - to[axis]));
  return Math.hypot(...away);
}
