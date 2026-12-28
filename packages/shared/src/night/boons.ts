import { TICKS_PER_SECOND } from "../rules.ts";

/** What some of the dead have on them. Whoever walks over it wins it for everybody. */
export const Boon = {
  /** Everybody has all the ammunition that they can carry. */
  fullLoad: 0,
  /** Every hit kills, but for the large ones. */
  sureShot: 1,
  doublePay: 2,
  /** All ordinary ones lie down again. */
  quiet: 3,
  /** Every wall stands again. */
  goodAsNew: 4,
  /** Nobody can be hurt. */
  ironSkin: 5,
  /** All of the dead stand still. */
  coldSnap: 6,
  /** Points for everybody. */
  payday: 7,
} as const;
export type Boon = (typeof Boon)[keyof typeof Boon];
export const BOONS: readonly Boon[] = Object.values(Boon);

/** For how long each of them helps, 0 for what is done at once. */
export const BOON_TICKS: Readonly<Record<Boon, number>> = {
  [Boon.fullLoad]: 0,
  [Boon.sureShot]: TICKS_PER_SECOND * 20,
  [Boon.doublePay]: TICKS_PER_SECOND * 30,
  [Boon.quiet]: 0,
  [Boon.goodAsNew]: 0,
  [Boon.ironSkin]: TICKS_PER_SECOND * 12,
  [Boon.coldSnap]: TICKS_PER_SECOND * 9,
  [Boon.payday]: 0,
};
