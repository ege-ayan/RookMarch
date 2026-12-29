import type { ModelBox } from "../solid/box-model.ts";
import { Axis } from "../solid/loft.ts";
import { box, tube } from "../solid/shapes.ts";
import { type WeaponBox, WeaponPart } from "../weapons/weapon-part.ts";
import { Inside, type InsideModel, METAL } from "./inside.ts";
import { around, inRow, moved, type Piece, piece, turned } from "./piece.ts";
import { filled, round, shell } from "./rounds.ts";
import { coil } from "./tank-insides.ts";
import { type Feed, FeedType, type GunPlan, Works } from "./weapon-plans.ts";

const { iron, bright, dark, black, brass, copper } = METAL;
const PAPER = "#c8472f";
/** A shotgun has shells, and everything else has rounds of brass. */
const SHOTGUN = 0.5;
/** Its bolt, if it is not one that is turned by hand. */
const BOLT = 4.4;

type Span = readonly [from: number, to: number];

/** Everything between the muzzle and the shoulder that a shot needs. */
export function gunInsides(plan: GunPlan, model: readonly WeaponBox[]): InsideModel[] {
  const parts: InsideModel[] = [
    { inside: Inside.barrel, pieces: barrelsOf(plan) },
    { inside: Inside.bolt, pieces: worksOf(plan) },
    { inside: Inside.ammunition, pieces: [...roundsIn(plan, model), ...chambered(plan)] },
    { inside: Inside.spring, pieces: springsOf(plan) },
    { inside: Inside.trigger, pieces: triggerOf(plan) },
    { inside: Inside.gas, pieces: gasOf(plan) },
  ];
  return parts.filter(({ pieces }) => pieces.length > 0);
}

/** Smooth for shells. Whatever fires bullets has grooves that turn them. */
function barrelsOf({ bores, calibre, muzzle, chamber, baffles }: GunPlan): Piece[] {
  const long = chamber - muzzle;
  const neck = Math.min(3.4, long * 0.4);
  const grooves = calibre === SHOTGUN ? [] : coil(long - neck, calibre * 1.04, Math.round(long / 2.6), copper);
  const one = [
    ...piece(
      tube([0, 0], [muzzle, chamber - neck], calibre, iron),
      tube([0, 0], [chamber - neck, chamber - neck * 0.75], [calibre, calibre * 1.55], bright),
      tube([0, 0], [chamber - neck * 0.75, chamber], calibre * 1.55, bright),
    ),
    ...moved([0, 0, muzzle], grooves),
  ];
  const rings = baffles === null ? [] : bafflesIn(baffles);
  return bores.flatMap(([x, y]) => moved([x, y, 0], [...one, ...rings]));
}

function bafflesIn([from, to]: Span): Piece[] {
  const count = 8;
  return Array.from({ length: count }, (_, index) => {
    const z = from + ((to - from) * index) / count;
    return piece(tube([0, 0], [z, z + 0.45], [0.82, 0.4], index % 2 === 0 ? brass : dark));
  }).flat();
}

/** The one that is fired next. It lies in the barrel. */
function chambered({ bores, calibre, chamber, feed }: GunPlan): Piece[] {
  if (feed.type === FeedType.cylinder) {
    return [];
  }
  const length = Math.min(3.8, calibre * 11);
  const one =
    calibre === SHOTGUN
      ? shell({ length: 3.2, radius: calibre * 0.92, tip: PAPER })
      : round({ length, radius: calibre * 0.95, tip: copper });
  // Its case has to be seen, so the barrel around it is thinner than it would be.
  return bores.flatMap(([x, y]) => moved([x, y + calibre * 0.75, chamber - length + 0.1], one));
}

function worksOf(plan: GunPlan): Piece[] {
  const { bores, chamber, calibre, back, works } = plan;
  const y = bores[0]?.[1] ?? 0;
  const wide = calibre * 1.5;
  switch (works) {
    case Works.sliding: {
      const long = Math.min(BOLT, (back - chamber) * 0.62);
      return moved([0, y, chamber], slidingBolt(long, wide));
    }
    case Works.turning:
      return moved([0, y, chamber], turningBolt(back - chamber, wide));
    case Works.toggle:
      return moved(
        [0, y, chamber],
        [
          ...slidingBolt(1, wide),
          ...moved([0, 0.1, 1.1], turned(Axis.x, 24, piece(box([-0.3, -0.2, 0], [0.3, 0.2, 1.1], bright)))),
          ...moved([0, 0.1, 2.9], turned(Axis.x, 156, piece(box([-0.3, -0.2, 0], [0.3, 0.2, 1.1], iron)))),
          ...around(6, Axis.x, piece(box([-0.5, 0.1, -0.1], [0.5, 0.28, 0.1], brass))).flatMap((one) =>
            moved([0, 0.55, 2], [one]),
          ),
        ],
      );
    case Works.fixed:
      // Only a pin for each barrel, and the hammer that falls on it.
      return bores.flatMap(([x, at]) => {
        const face = Math.max(chamber, plan.feed.type === FeedType.cylinder ? plan.feed.z[1] : chamber);
        return moved(
          [x, at, face],
          [
            ...piece(tube([0, 0], [0.1, 1.6], 0.14, bright), box([-0.3, -1.1, 1.6], [0.3, 0.7, 2.2], iron)),
            ...moved([0, -1.1, 1.9], around(8, Axis.x, piece(box([-0.3, 0.2, -0.12], [0.3, 0.42, 0.12], dark)))),
          ],
        );
      });
  }
}

/** A block of steel with a claw for the empty case, and the pin through its middle. */
function slidingBolt(long: number, wide: number): Piece[] {
  return piece(
    box([-wide, -wide, 0.05], [wide, wide, long], bright),
    box([-wide * 1.15, -wide * 0.4, long * 0.18], [wide * 1.15, wide * 0.4, long * 0.5], iron),
    box([wide, wide * 0.5, 0], [wide * 1.2, wide * 0.8, long * 0.55], brass),
    box([-wide * 0.7, wide, long * 0.3], [wide * 0.7, wide * 1.15, long * 0.9], dark),
    tube([0, 0], [long, long + 0.5], wide * 0.35, brass),
  );
}

/** Two lugs lock it in front. The spring in its back drives the pin. */
function turningBolt(long: number, wide: number): Piece[] {
  return [
    ...piece(
      tube([0, 0], [0, long * 0.5], wide * 0.85, bright),
      box([-wide * 1.5, -0.2, 0.1], [wide * 1.5, 0.2, 0.9], iron),
      tube([0, 0], [0.4, long], 0.13, brass),
      tube([0, 0], [long * 0.5, long * 0.55], wide, dark),
      tube([0, 0], [long * 0.88, long + 0.6], wide * 0.9, iron),
      box([wide * 0.4, -0.18, long * 0.92], [2.2, 0.18, long * 0.98], bright),
    ),
    ...moved([0, 0, long * 0.56], coil(long * 0.32, wide * 0.7, 9, brass)),
  ];
}

function springsOf(plan: GunPlan): Piece[] {
  const { bores, chamber, back, works, spring, trigger } = plan;
  const leaf = piece(box([-0.12, trigger + 1.3, -0.9], [0.12, trigger + 1.45, 1.1], bright));
  if (spring !== null) {
    const { y, z, radius } = spring;
    const long = z[1] - z[0];
    const rod = radius > SHOTGUN ? [] : piece(tube([0, y], [z[0], z[1]], radius * 0.4, dark));
    return [...rod, ...moved([0, y, z[0]], coil(long, radius, Math.round(long / 0.75))), ...leaf];
  }
  if (works !== Works.sliding) {
    return leaf;
  }
  const y = bores[0]?.[1] ?? 0;
  const from = chamber + Math.min(BOLT, (back - chamber) * 0.62) + 0.4;
  return [
    ...piece(tube([0, y], [from, back], 0.14, dark)),
    ...moved([0, y, from], coil(back - from, 0.38, Math.max(6, Math.round((back - from) / 0.62)), bright)),
    ...leaf,
  ];
}

/** The trigger, the catch that it pulls down, and the hammer behind it. */
function triggerOf({ trigger, bores, works }: GunPlan): Piece[] {
  const top = trigger + 1.7;
  const high = Math.max(0.6, (bores[0]?.[1] ?? 0) - top - 0.4);
  const hammer =
    works === Works.fixed
      ? []
      : moved(
          [0, top + 0.1, 1.5],
          [
            ...turned(Axis.x, 22, piece(box([-0.22, 0, -0.2], [0.22, high, 0.2], iron))),
            ...around(8, Axis.x, piece(box([-0.24, 0.12, -0.12], [0.24, 0.34, 0.12], dark))),
          ],
        );
  return [
    ...moved(
      [0, trigger, -1.7],
      [
        ...piece(box([-0.16, 0.7, -0.14], [0.16, 1.7, 0.2], bright)),
        ...turned(Axis.x, 14, piece(box([-0.16, 0, -0.12], [0.16, 0.8, 0.16], bright))),
      ],
    ),
    ...piece(
      box([-0.14, top - 0.1, -1.8], [0.14, top + 0.2, 1.2], iron),
      box([-0.4, top - 0.05, -1.35], [0.4, top + 0.12, -1.18], brass),
      box([-0.4, top - 0.05, 0.4], [0.4, top + 0.12, 0.57], brass),
      box([-0.14, top + 0.2, 0.8], [0.14, top + 0.7, 1.2], bright),
    ),
    ...hammer,
  ];
}

/** Gas goes through a hole in the barrel, and pushes a rod. */
function gasOf({ gas, bores }: GunPlan): Piece[] {
  if (gas === null) {
    return [];
  }
  const { y, z } = gas;
  const [from, to] = z;
  const bore = bores[0]?.[1] ?? 0;
  const [low, high] = y < bore ? [y, bore] : [bore, y];
  return piece(
    tube([0, y], [from, from + 2.6], 0.36, brass),
    tube([0, y], [from + 2.6, to], 0.17, bright),
    tube([0, y], [to - 0.8, to], 0.3, iron),
    box([-0.16, low, from + 0.5], [0.16, high, from + 0.85], brass),
  );
}

function roundsIn({ feed, calibre, bores, chamber }: GunPlan, model: readonly WeaponBox[]): Piece[] {
  const boxes = model.filter(({ part }) => part === WeaponPart.magazine);
  switch (feed.type) {
    case FeedType.magazine:
      return boxes.flatMap(stackIn);
    case FeedType.room:
      return stackIn(feed);
    case FeedType.belt:
      return beltFrom(boxes, bores[0]?.[1] ?? 0, chamber);
    case FeedType.barrels:
      return [];
    case FeedType.drum:
    case FeedType.pan:
    case FeedType.cylinder:
    case FeedType.tube:
      return roundFeed(feed, calibre);
  }
}

type Room = Pick<ModelBox, "from" | "to">;

/** Two columns that lean on each other, with the spring that pushes them on. Lids and floors have no room. */
function stackIn({ from, to }: Room): Piece[] {
  const [wide, high, deep] = [to[0] - from[0], to[1] - from[1], to[2] - from[2]];
  const isLying = wide > high;
  const [thick, long] = isLying ? [high, wide] : [wide, high];
  if (long < 1.6 || deep < 1.2) {
    return [];
  }
  const radius = Math.min(thick * 0.27, 0.34);
  const aside = Math.max(0, thick / 2 - radius - 0.1);
  const step = radius * (aside > radius * 0.5 ? 1.5 : 2.1);
  const count = Math.floor((long - 0.3) / step);
  const one = round({ length: deep * 0.86, radius, tip: copper });
  const middle = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2, from[2] + deep * 0.07] as const;
  const rounds = Array.from({ length: count }, (_, index) => {
    const along = (index - (count - 1) / 2) * step;
    const across = index % 2 === 0 ? aside : -aside;
    return moved(isLying ? [along, across, 0] : [across, along, 0], one);
  }).flat();
  return moved(middle, rounds);
}

function roomIn({ from, to }: Room): number {
  return (to[0] - from[0]) * (to[1] - from[1]) * (to[2] - from[2]);
}

/** The box or the drum is full of it, and the first few are on their way in. */
function beltFrom(boxes: readonly WeaponBox[], bore: number, chamber: number): Piece[] {
  const [store] = boxes.toSorted((one, other) => roomIn(other) - roomIn(one));
  if (store === undefined) {
    return [];
  }
  const { from, to } = store;
  const size = { length: Math.min(3.9, (to[2] - from[2]) * 0.85), radius: 0.27, tip: copper };
  const inner = [
    [from[0] + 0.25, from[1] + 0.25, from[2] + 0.2],
    [to[0] - 0.25, to[1] - 0.25, to[2] - 0.2],
  ] as const;
  const step = 0.62;
  const links = Math.max(3, Math.round(-to[0] / step) + 1);
  const way = moved(
    [-links * step, bore + 1.05, chamber],
    [
      ...inRow(links, [step, 0, 0], round(size)),
      ...inRow(
        links,
        [step, 0, 0],
        piece(box([-0.36, -0.05, size.length * 0.5], [0.36, 0.05, size.length * 0.8], black)),
      ),
    ],
  );
  return [...filled(inner[0], inner[1], size), ...way];
}

function roundFeed(
  feed: Exclude<Feed, { type: typeof FeedType.magazine | typeof FeedType.belt | typeof FeedType.barrels } | RoomFeed>,
  calibre: number,
): Piece[] {
  switch (feed.type) {
    case FeedType.drum: {
      // They stand in two rings around the spring that turns them.
      const lying = turned(Axis.y, 90, moved([0, 0, -1.2], round({ length: 2.4, radius: 0.3, tip: copper })));
      return moved(feed.middle, [
        ...around(30, Axis.x, moved([0, feed.reach, 0], lying)),
        ...around(21, Axis.x, moved([0, feed.reach - 0.85, 0], lying), 8),
        ...turned(Axis.y, 90, moved([0, 0, -0.9], coil(1.8, feed.reach - 2, 5, brass))),
      ]);
    }
    case FeedType.pan: {
      const inwards = moved([0, 0, 1.5], round({ length: feed.reach - 1.6, radius: 0.27, tip: copper }));
      return moved(feed.middle, [...around(36, Axis.y, inwards), ...turned(Axis.x, 90, coil(0.4, 0.9, 3, brass))]);
    }
    case FeedType.cylinder: {
      const [from, to] = feed.z;
      const one = round({ length: to - from - 0.3, radius: 0.28, tip: iron });
      return moved(
        [0, feed.y, from + 0.15],
        [
          ...around(feed.count, Axis.z, moved([0, 0.66, 0], one)),
          ...piece(tube([0, 0], [-0.4, to - from], 0.14, bright)),
        ],
      );
    }
    case FeedType.tube: {
      const [from, to] = feed.z;
      const length = 3.1;
      const count = Math.min(5, Math.floor((to - from) / (length + 0.1)));
      const spare = to - from - count * (length + 0.1);
      const shells = inRow(count, [0, 0, length + 0.1], shell({ length, radius: calibre * 0.88, tip: PAPER }));
      return [
        ...moved([0, feed.y, to - count * (length + 0.1)], shells),
        ...moved([0, feed.y, from + 0.2], spare < 0.8 ? [] : coil(spare - 0.4, calibre * 0.7, 6)),
      ];
    }
  }
}

type RoomFeed = Extract<Feed, { type: typeof FeedType.room }>;
