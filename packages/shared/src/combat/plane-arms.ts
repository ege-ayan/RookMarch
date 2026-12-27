import { TICKS_PER_SECOND } from "../rules.ts";
import type { Firearm } from "./firearm.ts";

/**
 * What aircraft carry. The Americans have many machine guns, the Germans heavy cannons, and the Soviets a few quick
 * ones in the nose.
 */

const PLAIN = { spares: null, needsRest: false, hasScope: false, pellets: 1, isBlade: false } as const;

const GUNS = {
  reloadTicks: TICKS_PER_SECOND * 5,
  isAutomatic: true,
  loadsItself: true,
  lifetimeTicks: TICKS_PER_SECOND,
  bounces: false,
  blast: null,
  fuseMetres: 0,
  ...PLAIN,
} as const;

/** Six Brownings in the wings. */
export const MUSTANG_GUNS = {
  ...GUNS,
  magazine: 220,
  /** 900 rounds a minute. */
  ticksPerShot: 4,
  muzzleSpeed: 880,
  spread: { aimed: 0.005, hip: 0.005 },
  force: { damage: 34, from: 120, to: 400, leastShare: 0.6 },
  planeDamage: 16,
} as const satisfies Firearm;

/** A cannon that fires through the propeller, and two machine guns over the engine. */
export const MESSERSCHMITT_GUNS = {
  ...GUNS,
  magazine: 70,
  /** 400 rounds a minute. */
  ticksPerShot: 9,
  muzzleSpeed: 760,
  spread: { aimed: 0.002, hip: 0.002 },
  force: { damage: 52, from: 120, to: 400, leastShare: 0.6 },
  planeDamage: 38,
} as const satisfies Firearm;

/** A light cannon and one machine gun, both in the nose. */
export const YAK9_GUNS = {
  ...GUNS,
  magazine: 120,
  /** 720 rounds a minute. */
  ticksPerShot: 5,
  reloadTicks: TICKS_PER_SECOND * 4,
  muzzleSpeed: 830,
  spread: { aimed: 0.002, hip: 0.002 },
  force: { damage: 36, from: 120, to: 400, leastShare: 0.6 },
  planeDamage: 19,
} as const satisfies Firearm;

/** Four machine guns and a cannon side by side in the nose, so that nothing strays. */
export const LIGHTNING_GUNS = {
  ...GUNS,
  magazine: 200,
  /** 900 rounds a minute. */
  ticksPerShot: 4,
  muzzleSpeed: 870,
  spread: { aimed: 0.0015, hip: 0.0015 },
  force: { damage: 36, from: 120, to: 400, leastShare: 0.6 },
  planeDamage: 19,
} as const satisfies Firearm;

/** Four cannons. Two short bursts are enough for anything that flies. */
export const FOCKE_WULF_GUNS = {
  ...GUNS,
  magazine: 100,
  /** 450 rounds a minute. */
  ticksPerShot: 8,
  reloadTicks: TICKS_PER_SECOND * 6,
  muzzleSpeed: 790,
  spread: { aimed: 0.005, hip: 0.005 },
  force: { damage: 50, from: 120, to: 400, leastShare: 0.6 },
  planeDamage: 48,
} as const satisfies Firearm;

/** Two cannons over the engine. */
export const LA5_GUNS = {
  ...GUNS,
  magazine: 110,
  /** 514 rounds a minute. */
  ticksPerShot: 7,
  reloadTicks: TICKS_PER_SECOND * 4.5,
  muzzleSpeed: 810,
  spread: { aimed: 0.003, hip: 0.003 },
  force: { damage: 44, from: 120, to: 400, leastShare: 0.6 },
  planeDamage: 34,
} as const satisfies Firearm;

/** Two Brownings that fire through the propeller. */
export const DAUNTLESS_GUNS = {
  ...GUNS,
  magazine: 150,
  /** 720 rounds a minute. */
  ticksPerShot: 5,
  muzzleSpeed: 870,
  spread: { aimed: 0.003, hip: 0.003 },
  force: { damage: 34, from: 120, to: 400, leastShare: 0.6 },
  planeDamage: 14,
} as const satisfies Firearm;

/** Two rifle-calibre machine guns, which are only there so that nobody feels unarmed. */
export const STUKA_GUNS = {
  ...GUNS,
  magazine: 160,
  /** 900 rounds a minute. */
  ticksPerShot: 4,
  muzzleSpeed: 820,
  spread: { aimed: 0.005, hip: 0.005 },
  force: { damage: 22, from: 120, to: 400, leastShare: 0.6 },
  planeDamage: 8,
} as const satisfies Firearm;

/** Two long cannons made for armoured cars. Whoever stands in the open has no time to notice. */
export const IL2_GUNS = {
  ...GUNS,
  magazine: 120,
  /** 514 rounds a minute. */
  ticksPerShot: 7,
  muzzleSpeed: 900,
  spread: { aimed: 0.004, hip: 0.004 },
  force: { damage: 64, from: 120, to: 400, leastShare: 0.6 },
  planeDamage: 30,
} as const satisfies Firearm;

const BOMB = {
  ticksPerShot: TICKS_PER_SECOND / 2,
  isAutomatic: false,
  loadsItself: true,
  /** It has the speed of whoever drops it. */
  muzzleSpeed: 0,
  lifetimeTicks: TICKS_PER_SECOND * 10,
  bounces: false,
  spread: { aimed: 0, hip: 0 },
  force: null,
  planeDamage: 400,
  fuseMetres: 0,
  ...PLAIN,
} as const;

/** One of 500 pounds under each wing. */
export const MUSTANG_BOMB = {
  ...BOMB,
  magazine: 2,
  reloadTicks: TICKS_PER_SECOND * 20,
  blast: {
    damage: 170,
    metres: 9,
    armour: { front: 600, side: 700, rear: 800 },
    nearArmour: 500,
    power: 8,
  },
} as const satisfies Firearm;

/** A single one of 250 kg under the belly. */
export const MESSERSCHMITT_BOMB = {
  ...BOMB,
  magazine: 1,
  reloadTicks: TICKS_PER_SECOND * 16,
  blast: {
    damage: 190,
    metres: 10,
    armour: { front: 800, side: 900, rear: 1000 },
    nearArmour: 620,
    power: 8.5,
  },
} as const satisfies Firearm;

/** Two small ones of 100 kg. */
export const YAK9_BOMB = {
  ...BOMB,
  magazine: 2,
  reloadTicks: TICKS_PER_SECOND * 14,
  blast: {
    damage: 150,
    metres: 7.5,
    armour: { front: 450, side: 550, rear: 650 },
    nearArmour: 360,
    power: 7,
  },
} as const satisfies Firearm;

/** 1000 pounds, let go in a steep dive. */
export const DAUNTLESS_BOMB = {
  ...BOMB,
  magazine: 1,
  reloadTicks: TICKS_PER_SECOND * 13,
  blast: {
    damage: 230,
    metres: 12,
    armour: { front: 1200, side: 1450, rear: 1700 },
    nearArmour: 850,
    power: 10,
  },
} as const satisfies Firearm;

/** 500 kg. No tank survives it from above, whatever it is called. */
export const STUKA_BOMB = {
  ...BOMB,
  magazine: 1,
  reloadTicks: TICKS_PER_SECOND * 17,
  blast: {
    damage: 250,
    metres: 14,
    armour: { front: 1700, side: 2000, rear: 2200 },
    nearArmour: 1100,
    power: 11,
  },
} as const satisfies Firearm;

/** Four small ones, made to be strewn over a column of tanks. */
export const IL2_BOMB = {
  ...BOMB,
  magazine: 4,
  reloadTicks: TICKS_PER_SECOND * 20,
  blast: {
    damage: 150,
    metres: 8,
    armour: { front: 520, side: 680, rear: 850 },
    nearArmour: 420,
    power: 6.5,
  },
} as const satisfies Firearm;
