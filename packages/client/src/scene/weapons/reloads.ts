import { ARSENAL, type HandWeapon, Weapon } from "@rookmarch/shared/combat/arsenal";

import { gripsOf } from "./holds.ts";
import { type Move, type Passing, Thing } from "./move.ts";
import { NOWHERE, type Spot, shifted, type Track } from "./track.ts";
import { Carriage, carriageOf, WEAPON_MODELS } from "./weapon-models.ts";
import { WeaponPart } from "./weapon-part.ts";

/** How a weapon is held up to be loaded: moved in metres, and turned in radians. */
type Presented = { shift: Spot; turn: Spot };

const FROM_BELOW: Presented = { shift: [-0.075, 0.07, -0.08], turn: [0.34, 0.3, -0.6] };
const FROM_ABOVE: Presented = { shift: [-0.07, 0.015, -0.09], turn: [0.08, 0.36, 0.36] };
const FROM_THE_SIDE: Presented = { shift: [-0.03, 0.05, -0.12], turn: [0.12, -0.12, -0.2] };
const BROKEN_OPEN: Presented = { shift: [-0.07, 0.045, -0.1], turn: [0.42, 0.22, 0.12] };
const PISTOL: Presented = { shift: [-0.07, 0.1, 0.02], turn: [0.45, 0.28, -0.4] };
/** Off the shoulder and across the body, so that its rear end comes before the eyes. */
const TURNED_AROUND: Presented = { shift: [0.12, -0.05, -0.12], turn: [-0.12, -2.05, 0.1] };

/** How a magazine comes off: first out of its seat, then to the belt. */
type WayOut = { grab: Spot; near: Spot; far: Spot };

const TO_THE_BELT: Spot = [-7, -27, 10];
/** How far back a bolt goes, in voxels. */
const DRAWN: Spot = [0, 0, 5];

/** A magazine that is pulled out and a new one that is pushed in, and then the bolt. */
function changeOfMagazine(weapon: HandWeapon, { shift, turn }: Presented, { grab, near, far }: WayOut): Move {
  const { left, right } = restOf(weapon);
  const bolt = middleOf(weapon, WeaponPart.bolt);
  const isBoltOnTheLeft = bolt !== null && bolt[0] < 0;
  const drawn = bolt === null ? null : shifted(bolt, DRAWN);
  const magazine: Track = [
    [0.17, NOWHERE],
    [0.26, near],
    [0.37, far],
    [0.44, far],
    [0.58, near],
    [0.67, NOWHERE],
  ];
  const pulls = (hand: Spot): Track =>
    bolt === null || drawn === null
      ? []
      : [
          [0.79, bolt],
          [0.81, bolt],
          [0.86, drawn],
          [0.875, drawn],
          [0.95, hand],
        ];
  return {
    shift: [...presented(shift), ...jolts(shift, 0.67, [0, 0.014, 0.004]), ...lowered(shift)],
    turn: [...presented(turn), ...jolts(turn, 0.67, [0.06, 0, 0.03]), ...lowered(turn)],
    magazine,
    left: [
      [0.04, left],
      [0.14, grab],
      ...magazine.map(([share, by]) => [share, shifted(grab, by)] as const),
      [0.7, grab],
      ...(isBoltOnTheLeft ? pulls(left) : ([[0.82, left]] as const)),
    ],
    right: [[0.71, right], ...(isBoltOnTheLeft ? [] : pulls(right))],
    bolt: [
      [0.81, NOWHERE],
      [0.86, DRAWN],
      [0.875, DRAWN],
      [0.895, NOWHERE],
    ],
    clicks: [0.2, 0.66, 0.85, 0.895],
  };
}

/** As with any magazine, but the empty one drops out of the grip, and the slide shoots home. */
function pistolReload(weapon: HandWeapon): Move {
  const { left } = restOf(weapon);
  const { shift, turn } = PISTOL;
  const below: Spot = [-0.4, -5.4, 1.4];
  const pouch: Spot = [-7, -26, 8];
  return {
    shift: [...presented(shift), ...jolts(shift, 0.66, [0, 0.018, 0]), ...lowered(shift)],
    turn: [...presented(turn), ...jolts(turn, 0.66, [0.09, 0, 0]), ...lowered(turn)],
    magazine: [
      [0.14, NOWHERE],
      [0.3, [0, -38, 5]],
      [0.42, shifted(pouch, [0, 5, 0])],
      [0.56, [0, -6, 0.8]],
      [0.66, NOWHERE],
    ],
    left: [
      [0.08, left],
      [0.32, pouch],
      [0.42, pouch],
      [0.56, shifted(below, [0, -6, 0.8])],
      [0.66, below],
      [0.72, below],
      [0.9, left],
    ],
    bolt: [
      [0.02, NOWHERE],
      [0.06, [0, 0, 3]],
      [0.78, [0, 0, 3]],
      [0.81, NOWHERE],
    ],
    clicks: [0.14, 0.65, 0.81],
  };
}

const ABOVE: Spot = [0, 5.4, -4.5];
const PRESSED_IN: Spot = [0, 1.4, -4.5];

/** A telescope is in the way of a clip, so every round goes in by itself, from the right. */
function singleRounds(weapon: HandWeapon): Move {
  const { left, right } = restOf(weapon);
  const { shift, turn } = FROM_ABOVE;
  const bolt = middleOf(weapon, WeaponPart.bolt) ?? right;
  const feed = feeding([-1.3, 1.9, -3], [-4, 4.4, -1], { from: 0.24, to: 0.72, times: 4 });
  return {
    shift: [...presented(shift), ...lowered(shift)],
    turn: [...presented(turn), ...lowered(turn)],
    left: [[0.08, left], ...feed.hand([-1.6, 0.8, 1.6]), [0.82, left]],
    ...boltWork(bolt, right, [0.04, 0.2], [0.76, 0.94]),
    things: [{ thing: Thing.round, path: feed.path, during: feed.during }],
    clicks: [0.11, 0.19, ...feed.clicks, 0.87, 0.93],
  };
}

/** The empty clip of a Garand flies out with a ping. The bolt stays back until the next one is in. */
function enBlocReload(weapon: HandWeapon): Move {
  const { left } = restOf(weapon);
  const { shift, turn } = FROM_ABOVE;
  const above: Track = [
    [0.4, TO_THE_BELT],
    [0.54, shifted(ABOVE, [0, 0, -1])],
    [0.6, shifted(ABOVE, [0, 0, -1])],
    [0.7, shifted(PRESSED_IN, [0, 0, -1])],
  ];
  return {
    shift: [...presented(shift), ...jolts(shift, 0.7, [0, -0.024, 0]), ...lowered(shift)],
    turn: [...presented(turn), ...jolts(turn, 0.7, [-0.07, 0, 0]), ...lowered(turn)],
    left: [
      [0.16, left],
      [0.34, TO_THE_BELT],
      ...above.map(([share, spot]) => [share, shifted(spot, [-1.6, 1.8, 0.6])] as const),
      [0.74, [-3, 5, -4]],
      [0.9, left],
    ],
    bolt: [
      [0, NOWHERE],
      [0.05, DRAWN],
      [0.755, DRAWN],
      [0.785, NOWHERE],
    ],
    things: [
      { thing: Thing.emptyClip, path: thrownOut([0, 2.4, -5], 0.08), during: [[0.08, 0.3]] },
      { thing: Thing.clip, path: above, during: [[0.36, 0.7]] },
    ],
    clicks: [0.05, 0.69, 0.785],
  };
}

/** Shell after shell goes into the tube from below, and the pump brings up the first. */
function tubeReload(weapon: HandWeapon): Move {
  const { left } = restOf(weapon);
  const { shift, turn } = FROM_BELOW;
  const feed = feeding([0, -1.6, -5], [-1.5, -5.4, -1], { from: 0.12, to: 0.76, times: 5 });
  const back: Spot = [0, 0, 6];
  return {
    shift: [...presented(shift), ...lowered(shift)],
    turn: [...presented(turn), ...lowered(turn)],
    left: [[0.05, left], ...feed.hand([-0.8, -1.2, 1.4]), [0.84, left], [0.88, shifted(left, back)], [0.93, left]],
    bolt: [
      [0.84, NOWHERE],
      [0.88, back],
      [0.93, NOWHERE],
    ],
    things: [{ thing: Thing.shell, path: feed.path, during: feed.during }],
    clicks: [...feed.clicks, 0.87, 0.93],
  };
}

/** Its barrels tip down and throw out what is empty, two shells go in, and it snaps shut. */
function breakOpenReload(weapon: HandWeapon): Move {
  const { left } = restOf(weapon);
  const { shift, turn } = BROKEN_OPEN;
  const tipped: Spot = [-0.6, 0, 0];
  const onTheBarrels = shifted(left, [0, -4.4, 1]);
  const breech: Track = [
    [0.38, TO_THE_BELT],
    [0.54, [0, 4.2, -3.5]],
    [0.58, [0, 4.2, -3.5]],
    [0.66, [0, 1.6, -8.5]],
  ];
  return {
    shift: [...presented(shift), ...jolts(shift, 0.86, [0, 0.03, 0]), ...lowered(shift)],
    turn: [...presented(turn), ...jolts(turn, 0.86, [0.12, 0, 0]), ...lowered(turn)],
    left: [
      [0.08, left],
      [0.17, onTheBarrels],
      [0.2, onTheBarrels],
      [0.34, TO_THE_BELT],
      ...breech.map(([share, spot]) => [share, shifted(spot, [-1.2, 0.8, 1.8])] as const),
      [0.69, [-2, 4, -5]],
      [0.79, onTheBarrels],
      [0.86, left],
    ],
    hinged: [
      [0.08, NOWHERE],
      [0.17, tipped],
      [0.79, tipped],
      [0.86, NOWHERE],
    ],
    things: [
      { thing: Thing.emptyShells, path: thrownOut([0, 2, -5], 0.17), during: [[0.17, 0.38]] },
      { thing: Thing.shells, path: breech, during: [[0.36, 0.67]] },
    ],
    clicks: [0.09, 0.17, 0.65, 0.855],
  };
}

/** The lid goes up, the drum with its belt is changed on the left, and the lid comes down again. */
function beltReload(weapon: HandWeapon): Move {
  const change = changeOfMagazine(weapon, FROM_THE_SIDE, {
    grab: [-6, -2.6, -9.7],
    near: [-5, 1, 0],
    far: [-10, -24, 9],
  });
  const { left } = restOf(weapon);
  const open: Spot = [1.15, 0, 0];
  const lid: Spot = [-0.6, 3, -11];
  const lifted: Spot = [-0.6, 12, -4];
  const drum = (change.magazine ?? []).map(([share, by]): Track[number] => [0.2 + (share - 0.17) * 0.8, by]);
  return {
    ...change,
    magazine: drum,
    left: [
      [0.03, left],
      [0.1, lid],
      [0.16, lifted],
      [0.195, shifted(lifted, [-3, -3, 0])],
      ...drum.map(([share, by]) => [share + 0.02, shifted([-6, -2.6, -9.7], by)] as const),
      [0.68, lifted],
      [0.74, lid],
      [0.76, lid],
      [0.85, left],
    ],
    hinged: [
      [0.1, NOWHERE],
      [0.16, open],
      [0.68, open],
      [0.74, NOWHERE],
    ],
    clicks: [0.1, 0.24, 0.6, 0.735, 0.85, 0.895],
  };
}

/** A rocket is pushed into the rear end of the tube, which is turned towards the eyes for that. */
function rocketReload(weapon: HandWeapon): Move {
  const { left } = restOf(weapon);
  const { shift, turn } = TURNED_AROUND;
  const far: Spot = [-6, -26, 44];
  const path: Track = [
    [0.36, far],
    [0.54, [0, 3, 50]],
    [0.6, [0, 3, 47]],
    [0.76, [0, 3, 27]],
  ];
  return {
    shift: [
      [0, NOWHERE],
      [0.2, shift],
      [0.76, shift],
      [0.79, shifted(shift, [0.02, 0.01, 0.02])],
      [0.82, shift],
      [1, NOWHERE],
    ],
    turn: [
      [0, NOWHERE],
      [0.2, turn],
      [0.82, turn],
      [1, NOWHERE],
    ],
    left: [
      [0.08, left],
      [0.24, [-4, -14, 14]],
      [0.34, far],
      ...path.map(([share, spot]) => [share, shifted(spot, [-1.4, -1, 5])] as const),
      [0.8, [-1.4, 2, 36]],
      [0.98, left],
    ],
    things: [{ thing: Thing.rocket, path, during: [[0.3, 0.77]] }],
    clicks: [0.2, 0.56, 0.75, 0.8],
  };
}

/** A bomb is laid into the trough at the front, on which the spring then waits. */
function bombReload(weapon: HandWeapon): Move {
  const { left } = restOf(weapon);
  const shift: Spot = [-0.05, -0.02, 0.06];
  const turn: Spot = [0.3, 0.42, 0.1];
  const inTheTrough: Spot = [-1.6, 4.6, -19];
  const bomb: Track = [
    [0.08, [0, 0, -60]],
    [0.36, [-8, -30, 24]],
    [0.58, [0, 7, -1]],
    [0.7, NOWHERE],
  ];
  return {
    shift: [...presented(shift), ...jolts(shift, 0.72, [0, -0.02, 0]), ...lowered(shift)],
    turn: [...presented(turn), ...jolts(turn, 0.72, [-0.05, 0, 0]), ...lowered(turn)],
    magazine: bomb,
    left: [
      [0.1, left],
      [0.32, TO_THE_BELT],
      [0.38, TO_THE_BELT],
      [0.58, shifted(inTheTrough, [0, 7, -1])],
      [0.7, inTheTrough],
      [0.76, inTheTrough],
      [0.9, left],
    ],
    clicks: [0.14, 0.7, 0.76],
  };
}

const RELOADS = new Map<HandWeapon, (weapon: HandWeapon) => Move>([
  [Weapon.garand, enBlocReload],
  [Weapon.trenchGun, tubeReload],
  [Weapon.drilling, breakOpenReload],
  [Weapon.tozB, breakOpenReload],
  [Weapon.mg42, beltReload],
  [Weapon.bazooka, rocketReload],
  [Weapon.panzerschreck, rocketReload],
  [
    Weapon.dp27,
    (weapon) => changeOfMagazine(weapon, FROM_ABOVE, { grab: [-5.6, 0.6, -7], near: [-1, 5, 0], far: [-9, -26, 8] }),
  ],
  [
    Weapon.bren,
    (weapon) => changeOfMagazine(weapon, FROM_ABOVE, { grab: [-2.2, 10, -11], near: [-1, 5, 0], far: [-9, -30, 8] }),
  ],
  [
    Weapon.sten,
    (weapon) =>
      changeOfMagazine(weapon, FROM_THE_SIDE, { grab: [-10, -0.8, -11], near: [-6, 0, 0], far: [-9, -24, 8] }),
  ],
  [
    Weapon.fg42,
    (weapon) =>
      changeOfMagazine(weapon, FROM_THE_SIDE, { grab: [-7.6, -0.8, -7], near: [-6, 0, 0], far: [-9, -24, 8] }),
  ],
  [
    Weapon.owen,
    (weapon) => changeOfMagazine(weapon, FROM_ABOVE, { grab: [-1.9, 10, -7], near: [-1, 5, 0], far: [-9, -30, 8] }),
  ],
  [Weapon.auto5, tubeReload],
  [Weapon.sawnOff, breakOpenReload],
  [Weapon.browning, beltReload],
  [Weapon.mg34, beltReload],
  [Weapon.maximTokarev, beltReload],
  [Weapon.obrez, singleRounds],
  [Weapon.piat, bombReload],
  [Weapon.panzerfaust, rocketReload],
  [Weapon.pocket88, rocketReload],
  [Weapon.pocketOrgan, rocketReload],
]);

const made = new Map<HandWeapon, Move>();

/** How a weapon is loaded. */
export function reloadOf(weapon: HandWeapon): Move {
  const move = made.get(weapon) ?? newReload(weapon);
  made.set(weapon, move);
  return move;
}

function newReload(weapon: HandWeapon): Move {
  const own = RELOADS.get(weapon);
  if (own !== undefined) {
    return own(weapon);
  }
  if (ARSENAL[weapon].hasScope) {
    return singleRounds(weapon);
  }
  if (carriageOf(weapon) === Carriage.short) {
    return pistolReload(weapon);
  }
  const [x, y, z] = lowestOf(weapon);
  return changeOfMagazine(weapon, FROM_BELOW, { grab: [x, y + 1.4, z], near: [0, -5, 1], far: TO_THE_BELT });
}

/** The right hand opens a bolt, lets go of it, and closes it at the end. */
export function boltWork(
  bolt: Spot,
  right: Spot,
  [open, opened]: readonly [number, number],
  [close, closed]: readonly [number, number],
): Required<Pick<Move, "right" | "bolt">> {
  const up: Spot = [-0.5, 1.1, 0];
  const back: Spot = [-0.5, 1.1, 8];
  const [opening, closing] = [opened - open, closed - close];
  const work: Track = [
    [open + opening * 0.4, NOWHERE],
    [open + opening * 0.6, up],
    [opened, back],
    [close + closing * 0.35, back],
    [close + closing * 0.62, up],
    [close + closing * 0.78, NOWHERE],
  ];
  const hand = work.map(([share, by]): Track[number] => [share, shifted(bolt, by)]);
  // If there is time for it, the hand goes back to the grip while the bolt is open.
  const pause = close - opened;
  const between: Track =
    pause > 0.2
      ? [
          [opened + pause * 0.2, right],
          [close - pause * 0.05, right],
        ]
      : [];
  return { bolt: work, right: [[open, right], ...hand.slice(0, 3), ...between, ...hand.slice(3), [closed, right]] };
}

/** Brings one thing after the other from the belt to where it goes in. */
function feeding(
  into: Spot,
  before: Spot,
  { from, to, times }: { from: number; to: number; times: number },
): Pick<Passing, "path" | "during"> & { hand: (by: Spot) => Track; clicks: number[] } {
  const each = (to - from) / times;
  const starts = Array.from({ length: times }, (_, index) => from + index * each);
  // The first comes from the belt, and the hand holds the others already.
  const path = starts.flatMap(
    (start, index): Track => [
      [start, index === 0 ? TO_THE_BELT : shifted(before, [-5, -9, 5])],
      [start + each * 0.5, before],
      [start + each * 0.8, into],
    ],
  );
  return {
    path,
    during: starts.map((start) => [start, start + each * 0.8]),
    hand: (by) => path.map(([share, spot]) => [share, shifted(spot, by)]),
    clicks: starts.map((start) => start + each * 0.76),
  };
}

/** Flies up to the right and falls out of sight. */
function thrownOut([x, y, z]: Spot, at: number): Track {
  return [
    [at, [x, y, z]],
    [at + 0.05, [x + 4, y + 8, z + 2]],
    [at + 0.17, [x + 12, y - 30, z + 8]],
  ];
}

function presented(spot: Spot): Track {
  return [
    [0, NOWHERE],
    [0.12, spot],
  ];
}

/** Something is pushed home so hard that the whole weapon feels it. */
function jolts(spot: Spot, at: number, by: Spot): Track {
  return [
    [at - 0.03, spot],
    [at + 0.01, shifted(spot, by)],
    [at + 0.035, spot],
  ];
}

function lowered(spot: Spot): Track {
  return [
    [0.9, spot],
    [1, NOWHERE],
  ];
}

function restOf(weapon: HandWeapon): { left: Spot; right: Spot } {
  const { left, right } = gripsOf(weapon);
  return { left: left ?? right, right };
}

/** Where a hand takes hold of a part, null for a weapon that has none. */
export function middleOf(weapon: HandWeapon, part: WeaponPart): Spot | null {
  const boxes = WEAPON_MODELS[weapon].filter((box) => box.part === part);
  if (boxes.length === 0) {
    return null;
  }
  const between = (axis: 0 | 1 | 2): number =>
    (Math.min(...boxes.map(({ from }) => from[axis])) + Math.max(...boxes.map(({ to }) => to[axis]))) / 2;
  // By its outer end, which sticks out of the weapon.
  const [across, up, along] = [between(0), between(1), between(2)];
  return [across + Math.sign(across) * 1.2, up, along];
}

/** The lower end of a magazine. */
function lowestOf(weapon: HandWeapon): Spot {
  const [x, , z] = middleOf(weapon, WeaponPart.magazine) ?? NOWHERE;
  const boxes = WEAPON_MODELS[weapon].filter(({ part }) => part === WeaponPart.magazine);
  return [x, Math.min(...boxes.map(({ from }) => from[1])), z];
}
