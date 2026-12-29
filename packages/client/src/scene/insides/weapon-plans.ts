import type { HandWeapon } from "@rookmarch/shared/combat/arsenal";
import { Weapon } from "@rookmarch/shared/combat/arsenal";

type Span = readonly [from: number, to: number];
type Spot = readonly [x: number, y: number, z: number];

/** How a weapon is shut behind the round that it fires. */
export const Works = {
  /** Thrown back by the shot, and forward by a spring. */
  sliding: 0,
  /** Turned and pulled by hand. */
  turning: 1,
  /** Two links that fold upwards. */
  toggle: 2,
  /** A drum of chambers, or barrels that break open: nothing moves behind the round. */
  fixed: 3,
} as const;
export type Works = (typeof Works)[keyof typeof Works];

export const FeedType = { magazine: 0, room: 1, belt: 2, drum: 3, pan: 4, cylinder: 5, tube: 6, barrels: 7 } as const;
export type FeedType = (typeof FeedType)[keyof typeof FeedType];

/** Where the rounds wait. A magazine and a belt lie in the boxes of the model that come off with them. */
export type Feed =
  | { type: typeof FeedType.magazine | typeof FeedType.belt | typeof FeedType.barrels }
  | { type: typeof FeedType.room; from: Spot; to: Spot }
  | { type: typeof FeedType.drum | typeof FeedType.pan; middle: Spot; reach: number }
  | { type: typeof FeedType.cylinder; y: number; z: Span; count: number }
  | { type: typeof FeedType.tube; y: number; z: Span };

/** What is inside a gun, in voxels from its grip. */
export type GunPlan = {
  /** Where its barrels lie, and how thick they are. */
  bores: readonly (readonly [x: number, y: number])[];
  calibre: number;
  muzzle: number;
  /** Where the barrel ends, and the bolt begins. */
  chamber: number;
  /** How far back its spring reaches. */
  back: number;
  works: Works;
  feed: Feed;
  /** The pipe that takes gas from the barrel to push the bolt with. */
  gas: { y: number; z: Span } | null;
  /** For a spring that does not lie behind the bolt. `radius` is larger for one around the barrel. */
  spring: { y: number; z: Span; radius: number } | null;
  /** The height of its trigger, which a pistol has further up. */
  trigger: number;
  /** Rings that swallow the noise. */
  baffles: Span | null;
};

const MAGAZINE = { type: FeedType.magazine } as const;
const BELT = { type: FeedType.belt } as const;

type Rest = Partial<Omit<GunPlan, "bores" | "muzzle" | "chamber" | "back">>;

/** Most guns push their bolt back into a spring, and have their rounds in a box. */
function gun(y: number, [muzzle, chamber, back]: readonly [number, number, number], rest: Rest = {}): GunPlan {
  return {
    bores: [[0, y]],
    calibre: 0.3,
    muzzle,
    chamber,
    back,
    works: Works.sliding,
    feed: MAGAZINE,
    gas: null,
    spring: null,
    trigger: -3,
    baffles: null,
    ...rest,
  };
}

function boltAction(muzzle: number, from: Spot, to: Spot, chamber = -9): GunPlan {
  return gun(0.85, [muzzle, chamber, 0.4], { works: Works.turning, feed: { type: FeedType.room, from, to } });
}

/** With its magazine in the grip, and its spring below the barrel. */
function pistol(y: number, muzzle: number, chamber: number, rest: Rest = {}): GunPlan {
  const spring = { y: y - 0.75, z: [muzzle + 1, chamber - 1.6], radius: 0.24 } as const;
  return gun(y, [muzzle, chamber, 2.4], { calibre: 0.26, trigger: -0.7, spring, ...rest });
}

function revolver(y: number, muzzle: number, z: Span, count: number): GunPlan {
  const feed = { type: FeedType.cylinder, y: 1.27, z, count } as const;
  return gun(y, [muzzle, z[0], 0], { calibre: 0.26, works: Works.fixed, feed, trigger: -1.1 });
}

function brokenOpen(half: number, y: number, muzzle: number, chamber: number): GunPlan {
  const feed = { type: FeedType.barrels } as const;
  const bores = [-half, half].map((x) => [x, y] as const);
  return { ...gun(y, [muzzle, chamber, 0], { calibre: 0.5, works: Works.fixed, feed, trigger: -2.7 }), bores };
}

export const GUN_PLANS: ReadonlyMap<HandWeapon, GunPlan> = new Map<HandWeapon, GunPlan>([
  [
    Weapon.garand,
    gun(0.65, [-43, -10.6, 2], {
      feed: { type: FeedType.room, from: [-0.65, -2.3, -10.4], to: [0.65, 0.2, -5.2] },
      gas: { y: -0.4, z: [-40, -30] },
      spring: { y: -0.5, z: [-30, -12], radius: 0.3 },
    }),
  ],
  [Weapon.gewehr43, gun(0.65, [-43, -10, 2], { gas: { y: 1.3, z: [-28, -11] } })],
  [Weapon.svt40, gun(0.65, [-46.4, -10.4, 2], { gas: { y: 1.3, z: [-33, -11] } })],
  [Weapon.avs36, gun(0.65, [-49, -11.6, 3], { gas: { y: 1.25, z: [-34, -12] } })],
  [Weapon.fedorov, gun(0.5, [-33, -10, 4])],
  [Weapon.volkssturmgewehr, gun(0.5, [-34, -11.6, 3.6], { spring: { y: 0.5, z: [-30, -14], radius: 0.72 } })],
  [Weapon.m1Carbine, gun(0.6, [-31, -7.6, 2.8], { gas: { y: -0.4, z: [-17, -9] } })],
  [Weapon.stg44, gun(-0.05, [-34.4, -11, 13], { gas: { y: 1.3, z: [-29, -11] } })],
  [Weapon.fg42, gun(0.65, [-40, -8.6, 12], { gas: { y: -0.5, z: [-29, -9] } })],
  [Weapon.springfieldScoped, boltAction(-42, [-0.6, -2.7, -10.6], [0.6, 0.2, -5.2])],
  [Weapon.kar98kScoped, boltAction(-42, [-0.6, -2.7, -10.6], [0.6, 0.2, -5.2])],
  [Weapon.mosinScoped, boltAction(-46, [-0.5, -4.2, -9.4], [0.5, 0.2, -4.8])],
  [Weapon.obrez, boltAction(-18.2, [-0.5, -3.8, -7.8], [0.5, 0.2, -3.7], -7.6)],
  [Weapon.thompson, gun(0.6, [-27, -8.6, 2.6])],
  [Weapon.mp40, gun(0.4, [-26, -12.6, 3])],
  [Weapon.ppsh, gun(0.75, [-28.4, -9.6, 3], { feed: { type: FeedType.drum, middle: [0, -4.8, -10.4], reach: 3.7 } })],
  [Weapon.owen, gun(0.15, [-25, -8.6, 4.6])],
  [Weapon.beretta38, gun(0.6, [-32, -9.4, 3.8])],
  [Weapon.pps43, gun(0.4, [-27.4, -9.2, 3.4])],
  [Weapon.sten, gun(0.05, [-24, -12, 4.6])],
  [Weapon.greaseGun, gun(0.1, [-21, -8, 3.8])],
  [Weapon.bar, gun(0.6, [-47, -12, 10], { gas: { y: -1.05, z: [-38, -12] } })],
  [Weapon.bren, gun(0.15, [-45, -11.6, 12], { gas: { y: -1.35, z: [-33, -12] } })],
  [
    Weapon.dp27,
    gun(0.15, [-47, -11.4, 5], {
      feed: { type: FeedType.pan, middle: [0, 1.25, -7], reach: 5.2 },
      gas: { y: -0.8, z: [-34, -12] },
    }),
  ],
  [Weapon.mg42, gun(0.2, [-46, -12, 14], { feed: BELT })],
  [Weapon.mg34, gun(0.05, [-46, -11, 14], { feed: BELT })],
  [Weapon.maximTokarev, gun(0.05, [-43, -12, 7.6], { feed: BELT })],
  [Weapon.browning, gun(0.1, [-42, -12, 4.8], { feed: BELT })],
  [Weapon.ptrs, gun(0.35, [-66, -17, 9], { calibre: 0.42, gas: { y: -0.95, z: [-46, -18] } })],
  [Weapon.colt, pistol(2.1, -8.6, -0.2)],
  [Weapon.luger, pistol(1.6, -10.4, 0.4, { works: Works.toggle })],
  [Weapon.tokarev, pistol(2, -9, 0)],
  [Weapon.p38, pistol(1.95, -9.6, 0.3)],
  [
    Weapon.mauserC96,
    gun(1.65, [-13, -5.8, 2.8], { calibre: 0.24, trigger: -1.9, spring: { y: 2.1, z: [-2, 2.6], radius: 0.24 } }),
  ],
  [
    Weapon.welrod,
    gun(1.8, [-8, -0.4, 2.8], { calibre: 0.26, works: Works.turning, trigger: -0.9, baffles: [-15.4, -8.4] }),
  ],
  [Weapon.nagant, revolver(1.85, -11, [-4.6, -1.2], 7)],
  [Weapon.webley, revolver(1.85, -12, [-4.6, -0.8], 6)],
  [Weapon.trenchGun, gun(1, [-34, -9.6, 1.6], { calibre: 0.5, feed: { type: FeedType.tube, y: -0.6, z: [-28, -10] } })],
  [
    Weapon.auto5,
    gun(0.95, [-38, -10.6, 3.2], {
      calibre: 0.5,
      feed: { type: FeedType.tube, y: -0.85, z: [-27, -10.6] },
      spring: { y: -0.85, z: [-26, -13], radius: 0.8 },
    }),
  ],
  [Weapon.drilling, brokenOpen(0.68, 0.65, -33, -9)],
  [Weapon.tozB, brokenOpen(0.68, 0.65, -35, -8)],
  [Weapon.sawnOff, brokenOpen(0.75, 0.6, -21.3, -8)],
]);
