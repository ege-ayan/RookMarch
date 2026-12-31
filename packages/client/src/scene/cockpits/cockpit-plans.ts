import type { Position } from "@rookmarch/shared/movement/collision";
import { Team } from "@rookmarch/shared/team";
import { PlaneKind, type PlaneType } from "@rookmarch/shared/vehicles/plane-kinds";

/** What an instrument tells. The numbers are known to the shader that draws them. */
export const Dial = {
  airspeed: 0,
  altimeter: 1,
  horizon: 2,
  compass: 3,
  climb: 4,
  turn: 5,
  revolutions: 6,
  boost: 7,
  fuel: 8,
  oil: 9,
  /** How many bombs could be dropped now. */
  bombs: 10,
} as const;
export type Dial = (typeof Dial)[keyof typeof Dial];

/** Where the middle of an instrument is on the panel, in voxels from right below the eyes, and how large it is. */
export type Instrument = { dial: Dial; x: number; y: number; radius: number };

/** What the pilot holds in the right hand. */
export const Grip = { stick: "stick", ring: "ring", yoke: "yoke" } as const;
export type Grip = (typeof Grip)[keyof typeof Grip];

/** What a gunsight throws onto its glass. The numbers are known to the shader. */
export const Reticle = { ring: 0, crossedRing: 1, tickedRing: 2 } as const;
export type Reticle = (typeof Reticle)[keyof typeof Reticle];

/** How the inside of an aircraft is painted. */
export type CockpitPaint = Readonly<Record<"wall" | "trim" | "panel" | "frame" | "leather", string>>;

/** The frames that hold the glass, in voxels from the eyes. */
export type Glasshouse = {
  /** Half the width of the pane in front, at its foot and at its top. */
  pane: readonly [foot: number, top: number];
  /** How far ahead that pane stands, at its foot and at its top. */
  ahead: readonly [foot: number, top: number];
  /** How high the glass is over the eyes, and how wide to each side at the roof. */
  roof: number;
  roofHalf: number;
  /** Where frames go around the pilot. The first one holds the windscreen. */
  hoops: readonly number[];
  /** Whether further frames run along the roof and the sides. */
  isCaged: boolean;
  /** How thick the frames are. */
  thick: number;
};

export type CockpitPlan = {
  /** From the middle of the aircraft to the eyes of its pilot, in voxels. */
  eyes: Position;
  paint: CockpitPaint;
  glass: Glasshouse;
  instruments: readonly Instrument[];
  grip: Grip;
  reticle: Reticle;
};

/** Green against rust, the grey-black of the Luftwaffe, and the blue-grey that Soviet works had plenty of. */
const PAINTS: Readonly<Record<Team, CockpitPaint>> = {
  [Team.allies]: { wall: "#5f6b3f", trim: "#7b8752", panel: "#232524", frame: "#4d5636", leather: "#5b3d28" },
  [Team.axis]: { wall: "#454a4c", trim: "#5a6062", panel: "#33383a", frame: "#3d4244", leather: "#37291f" },
  [Team.comintern]: { wall: "#5d7580", trim: "#76909b", panel: "#1f2325", frame: "#4b606a", leather: "#4a3324" },
};

const RETICLES: Readonly<Record<Team, Reticle>> = {
  [Team.allies]: Reticle.ring,
  [Team.axis]: Reticle.crossedRing,
  [Team.comintern]: Reticle.tickedRing,
};

/** One row of instruments, from the left to the right. */
function row(y: number, spacing: number, radius: number, dials: readonly Dial[]): Instrument[] {
  return dials.map((dial, index) => ({ dial, x: (index - (dials.length - 1) / 2) * spacing, y, radius }));
}

/**
 * Each air force has its own order, which a pilot knows blindfold. But what is needed in a fight is in the
 * upper row of all of them, as the lower one is hidden by whatever the pilot looks past.
 */
const PANELS: Readonly<Record<Team, readonly Instrument[]>> = {
  [Team.allies]: [
    ...row(-2.62, 1.12, 0.48, [Dial.airspeed, Dial.altimeter, Dial.horizon, Dial.fuel, Dial.bombs]),
    ...row(-3.74, 1.12, 0.48, [Dial.compass, Dial.turn, Dial.climb, Dial.revolutions, Dial.oil]),
    { dial: Dial.boost, x: 2.75, y: -4.7, radius: 0.36 },
  ],
  [Team.axis]: [
    ...row(-2.62, 1.12, 0.48, [Dial.airspeed, Dial.horizon, Dial.altimeter, Dial.bombs, Dial.fuel]),
    ...row(-3.8, 1.04, 0.44, [Dial.turn, Dial.climb, Dial.compass, Dial.revolutions, Dial.oil]),
    { dial: Dial.boost, x: 2.75, y: -4.7, radius: 0.36 },
  ],
  [Team.comintern]: [
    ...row(-2.62, 1.12, 0.48, [Dial.bombs, Dial.airspeed, Dial.altimeter, Dial.fuel, Dial.compass]),
    ...row(-3.76, 1.1, 0.46, [Dial.turn, Dial.climb, Dial.horizon, Dial.revolutions, Dial.oil]),
    { dial: Dial.boost, x: -2.75, y: -4.75, radius: 0.36 },
  ],
};

/** One large pane in front, and nothing but clear glass behind it. */
const BUBBLE: Glasshouse = {
  pane: [1.5, 1.1],
  ahead: [-8, -4.9],
  roof: 2.1,
  roofHalf: 1.5,
  hoops: [-3.5],
  isCaged: false,
  thick: 0.26,
};
const CAGE: Glasshouse = {
  pane: [1.35, 1.15],
  ahead: [-7.8, -5.6],
  roof: 1.75,
  roofHalf: 1.5,
  hoops: [-4, 0.4],
  isCaged: true,
  thick: 0.3,
};
const GLASSHOUSE: Glasshouse = { ...CAGE, roof: 2.3, roofHalf: 1.8, hoops: [-4.2, -0.4, 4.2] };

function planOf(make: Team, eyes: Position, glass: Glasshouse, grip: Grip = Grip.stick): CockpitPlan {
  return { eyes, glass, grip, paint: PAINTS[make], instruments: PANELS[make], reticle: RETICLES[make] };
}

/** An aircraft without bombs has the dial of its engine where others count them. */
function withoutBombs(plan: CockpitPlan): CockpitPlan {
  const instruments = plan.instruments
    .filter(({ dial }) => dial !== Dial.boost)
    .map((one) => (one.dial === Dial.bombs ? { ...one, dial: Dial.boost } : one));
  return { ...plan, instruments };
}

const { allies, axis, comintern } = Team;

const PLANS: Readonly<Record<PlaneKind, Readonly<Record<Team, CockpitPlan>>>> = {
  [PlaneKind.fighter]: {
    [allies]: planOf(allies, [0, 7.6, 1.5], BUBBLE),
    [axis]: planOf(axis, [0, 6.7, 0.5], CAGE),
    [comintern]: planOf(comintern, [0, 7, 0.8], { ...BUBBLE, hoops: [-3.6, 3] }, Grip.ring),
  },
  [PlaneKind.interceptor]: {
    [allies]: withoutBombs(planOf(allies, [0, 6.2, -4], { ...CAGE, roof: 2, hoops: [-4, 3] }, Grip.yoke)),
    [axis]: withoutBombs(planOf(axis, [0, 7.5, -2], { ...BUBBLE, pane: [1.6, 1.3], thick: 0.3 })),
    // Its intake would otherwise be all that is seen ahead.
    [comintern]: withoutBombs(
      planOf(comintern, [0, 7.9, 2.6], { ...BUBBLE, hoops: [-3.4, 3.2], thick: 0.3 }, Grip.ring),
    ),
  },
  [PlaneKind.diveBomber]: {
    [allies]: planOf(allies, [0, 7.7, -4.6], GLASSHOUSE),
    [axis]: planOf(axis, [0, 8.2, -3.6], GLASSHOUSE),
    [comintern]: planOf(comintern, [0, 8.7, -3.4], { ...GLASSHOUSE, hoops: [-4.2, 3.4], thick: 0.4 }, Grip.ring),
  },
};

export function cockpitPlan({ kind, make }: PlaneType): CockpitPlan {
  return PLANS[kind][make];
}
