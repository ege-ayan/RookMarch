import { type HandWeapon, Weapon } from "@rookmarch/shared/combat/arsenal";

import { gripsOf } from "./holds.ts";
import type { Move } from "./move.ts";
import { boltWork, middleOf } from "./reloads.ts";
import { NOWHERE, type Spot, shifted, type Track } from "./track.ts";
import { WeaponPart } from "./weapon-part.ts";

type Pose = { shift: Spot; turn: Spot };

/** Drawn back, struck, and followed through. */
type Swing = { back: Pose; strike: Pose; through: Pose };

/** A blade hits as soon as the key is pressed, so it is drawn back in no time. */
const AT_ONCE = [0.07, 0.24, 0.42] as const;
/** One that is drawn first from behind another weapon lands a third of the way through. */
const AFTER_A_MOMENT = [0.19, 0.35, 0.47] as const;

/** Down across from the right, back again from the left, and straight down. */
const SPADE_SWINGS: readonly Swing[] = [
  {
    back: { shift: [0.07, 0.17, 0.06], turn: [0.35, -0.55, -0.5] },
    strike: { shift: [-0.25, 0.05, -0.16], turn: [-0.7, 0.65, 0.75] },
    through: { shift: [-0.36, -0.02, -0.1], turn: [-0.8, 1.05, 1] },
  },
  {
    back: { shift: [-0.34, 0.1, 0], turn: [-0.05, 0.95, 0.75] },
    strike: { shift: [-0.08, 0.02, -0.2], turn: [-0.85, -0.05, -0.65] },
    through: { shift: [0.1, -0.06, -0.1], turn: [-0.85, -0.7, -0.95] },
  },
  {
    back: { shift: [-0.12, 0.24, 0.08], turn: [0.75, 0.05, 0.1] },
    strike: { shift: [-0.18, 0.05, -0.2], turn: [-0.75, 0.2, 0.12] },
    through: { shift: [-0.2, -0.04, -0.17], turn: [-1.05, 0.25, 0.15] },
  },
];

/** A stab at the chest, a cut from the right, and a stab from below. */
const KNIFE_SWINGS: readonly Swing[] = [
  {
    back: { shift: [0.02, 0.05, 0.12], turn: [-0.7, 0, 0.1] },
    strike: { shift: [-0.17, 0.12, -0.3], turn: [-1, 0.16, 0.35] },
    through: { shift: [-0.16, 0.1, -0.26], turn: [-0.95, 0.16, 0.5] },
  },
  {
    back: { shift: [0.08, 0.14, 0.02], turn: [-0.3, -0.6, -0.5] },
    strike: { shift: [-0.24, 0.04, -0.2], turn: [-0.85, 0.6, 0.7] },
    through: { shift: [-0.36, -0.06, -0.08], turn: [-0.8, 1.1, 0.95] },
  },
  {
    back: { shift: [-0.02, -0.12, 0.1], turn: [-0.9, 0.1, -0.2] },
    strike: { shift: [-0.2, 0.13, -0.27], turn: [-0.5, 0.22, 0.1] },
    through: { shift: [-0.19, 0.18, -0.2], turn: [-0.3, 0.22, 0.1] },
  },
];

/** Lifted over the head with both arms, and dropped on somebody. */
const HEAVY_SWINGS: readonly Swing[] = [
  {
    back: { shift: [-0.08, 0.3, 0.12], turn: [0.95, 0.1, 0.05] },
    strike: { shift: [-0.17, 0, -0.24], turn: [-0.95, 0.12, 0.1] },
    through: { shift: [-0.18, -0.12, -0.2], turn: [-1.25, 0.14, 0.12] },
  },
  {
    back: { shift: [0.12, 0.16, 0.08], turn: [0.3, -0.75, -0.8] },
    strike: { shift: [-0.26, 0.02, -0.2], turn: [-0.75, 0.7, 0.95] },
    through: { shift: [-0.4, -0.06, -0.08], turn: [-0.7, 1.25, 1.2] },
  },
];

/** Two cuts that run into each other, and a thrust. */
const SABRE_SWINGS: readonly Swing[] = [
  {
    back: { shift: [0.1, 0.16, 0.04], turn: [0.1, -0.7, -0.7] },
    strike: { shift: [-0.24, 0.04, -0.2], turn: [-1, 0.55, 0.9] },
    through: { shift: [-0.38, -0.04, -0.08], turn: [-0.95, 1.2, 1.2] },
  },
  {
    back: { shift: [-0.36, 0.12, 0], turn: [-0.2, 1.1, 1] },
    strike: { shift: [-0.06, 0.02, -0.22], turn: [-1.05, -0.05, -0.8] },
    through: { shift: [0.12, -0.05, -0.1], turn: [-1, -0.8, -1.1] },
  },
  {
    back: { shift: [0, 0.04, 0.16], turn: [-1.2, 0, 0.3] },
    strike: { shift: [-0.17, 0.1, -0.34], turn: [-1.4, 0.12, 0.5] },
    through: { shift: [-0.16, 0.09, -0.28], turn: [-1.35, 0.14, 0.6] },
  },
];

/** Always straight ahead, as with hay. */
const THRUST: Swing = {
  back: { shift: [0.02, 0.02, 0.24], turn: [-1.25, 0, 0.05] },
  strike: { shift: [-0.17, 0.08, -0.36], turn: [-1.42, 0.08, 0.1] },
  through: { shift: [-0.17, 0.1, -0.3], turn: [-1.3, 0.1, 0.14] },
};

/** From one side of the field to the other, and back. */
const SCYTHE_SWINGS: readonly Swing[] = [
  {
    back: { shift: [0.2, 0.06, 0.02], turn: [-0.75, -1.05, -0.9] },
    strike: { shift: [-0.2, 0, -0.24], turn: [-1.05, 0.45, 0.95] },
    through: { shift: [-0.46, -0.02, -0.06], turn: [-0.9, 1.5, 1.3] },
  },
  {
    back: { shift: [-0.42, 0.06, 0], turn: [-0.8, 1.35, 1.1] },
    strike: { shift: [-0.04, 0, -0.24], turn: [-1.05, -0.15, -0.9] },
    through: { shift: [0.2, -0.02, -0.08], turn: [-0.9, -1.1, -1.25] },
  },
];

const OWN_SWINGS = new Map<HandWeapon, readonly Swing[]>([
  [Weapon.knife, KNIFE_SWINGS],
  [Weapon.axe, HEAVY_SWINGS],
  [Weapon.sledgehammer, HEAVY_SWINGS],
  [Weapon.sabre, SABRE_SWINGS],
  [Weapon.pitchfork, [THRUST]],
  [Weapon.scythe, SCYTHE_SWINGS],
]);

/**
 * How somebody strikes with a blade, which they may have to draw first. `count` is how often they have done so,
 * as blows take turns.
 */
export function blowOf(weapon: HandWeapon, count: number, isDrawn: boolean): Move {
  const swings = OWN_SWINGS.get(weapon) ?? SPADE_SWINGS;
  const swing = swings[count % swings.length] ?? THRUST;
  const at = isDrawn ? AFTER_A_MOMENT : AT_ONCE;
  return { shift: track(swing, at, "shift"), turn: track(swing, at, "turn"), clicks: [] };
}

type Shares = readonly [drawn: number, struck: number, over: number];

function track({ back, strike, through }: Swing, [drawn, struck, over]: Shares, kind: keyof Pose): Track {
  return [
    [0, NOWHERE],
    [drawn, back[kind]],
    [struck, strike[kind]],
    [over, through[kind]],
    [0.95, NOWHERE],
  ];
}

/** The hand that works the bolt or the pump after a shot. */
const BOLT_WORK: Pick<Move, "shift" | "turn"> = {
  shift: [
    [0.14, NOWHERE],
    [0.3, [0, -0.012, 0.012]],
    [0.6, [0, -0.012, 0.02]],
    [0.85, NOWHERE],
  ],
  turn: [
    [0.14, NOWHERE],
    [0.3, [0.05, 0, 0.14]],
    [0.45, [0.08, 0.02, 0.2]],
    [0.62, [0.04, 0, 0.14]],
    [0.85, NOWHERE],
  ],
};

/** How the next round is brought up by hand, null for a weapon that does so by itself. */
export function workOf(weapon: HandWeapon): Move | null {
  const { left, right } = gripsOf(weapon);
  if (weapon === Weapon.trenchGun && left !== null) {
    const back: Spot = [0, 0, 6];
    const pumped: Track = [
      [0.2, NOWHERE],
      [0.36, back],
      [0.42, back],
      [0.6, NOWHERE],
    ];
    return {
      shift: [
        [0.2, NOWHERE],
        [0.36, [0, -0.008, 0.02]],
        [0.6, NOWHERE],
      ],
      turn: [
        [0.2, NOWHERE],
        [0.36, [0.07, 0, -0.06]],
        [0.6, NOWHERE],
      ],
      bolt: pumped,
      left: pumped.map(([share, by]) => [share, shifted(left, by)]),
      clicks: [],
    };
  }
  const bolt = BOLT_ACTIONS.has(weapon) ? middleOf(weapon, WeaponPart.bolt) : null;
  return bolt === null ? null : { ...BOLT_WORK, ...boltWork(bolt, right, [0.12, 0.42], [0.42, 0.84]), clicks: [] };
}

const BOLT_ACTIONS: ReadonlySet<HandWeapon> = new Set<HandWeapon>([
  Weapon.springfieldScoped,
  Weapon.kar98kScoped,
  Weapon.mosinScoped,
  Weapon.obrez,
]);
