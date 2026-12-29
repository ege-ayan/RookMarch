import { TICKS_PER_SECOND } from "../rules.ts";
import { LAUNCHER, MACHINE_GUN, PISTOL, SCOPED, SEMI_AUTOMATIC, SUBMACHINE_GUN } from "./arm-presets.ts";
import type { Firearm } from "./firearm.ts";

/** Its magazine sticks out of the top. It has never jammed, whatever anybody poured into it. */
export const OWEN = {
  ...SUBMACHINE_GUN,
  magazine: 33,
  /** 600 rounds a minute. */
  ticksPerShot: 6,
  reloadTicks: TICKS_PER_SECOND * 1.9,
  muzzleSpeed: 380,
  spread: { aimed: 0.0045, hip: 0.014 },
  force: { damage: 28, from: 16, to: 75, leastShare: 0.5 },
} as const satisfies Firearm;

/** A spring throws its bomb. It is slow and falls early, but the tube gives nobody away. */
export const PIAT = {
  ...LAUNCHER,
  reloadTicks: TICKS_PER_SECOND * 4.4,
  muzzleSpeed: 58,
  spread: { aimed: 0.003, hip: 0.04 },
  blast: { damage: 260, metres: 7, armour: { front: 470, side: 640, rear: 880 }, nearArmour: 60, power: 5 },
  spares: 4,
} as const satisfies Firearm;

/** Hardly louder than a cough. Each shot takes a turn of the knob at its back. */
export const WELROD = {
  ...PISTOL,
  magazine: 6,
  ticksPerShot: 50,
  reloadTicks: TICKS_PER_SECOND * 1.8,
  muzzleSpeed: 300,
  spread: { aimed: 0.0015, hip: 0.02 },
  force: { damage: 90, from: 12, to: 45, leastShare: 0.5 },
} as const satisfies Firearm;

/** Steadier than the one that followed it, and slower. */
export const MG34 = {
  ...MACHINE_GUN,
  magazine: 50,
  /** 720 rounds a minute. */
  ticksPerShot: 5,
  reloadTicks: TICKS_PER_SECOND * 3.9,
  muzzleSpeed: 765,
  spread: { aimed: 0.0016, hip: 0.025 },
  force: { damage: 36, from: 90, to: 220, leastShare: 0.7 },
  needsRest: true,
  spares: 3,
} as const satisfies Firearm;

/** Made with more care than any other of its kind, which its long barrel shows. */
export const BERETTA_38 = {
  ...SUBMACHINE_GUN,
  magazine: 40,
  /** 600 rounds a minute. */
  ticksPerShot: 6,
  reloadTicks: TICKS_PER_SECOND * 2.6,
  muzzleSpeed: 430,
  spread: { aimed: 0.0035, hip: 0.018 },
  force: { damage: 27, from: 22, to: 95, leastShare: 0.55 },
} as const satisfies Firearm;

export const P38 = {
  ...PISTOL,
  magazine: 8,
  reloadTicks: TICKS_PER_SECOND * 1.4,
  muzzleSpeed: 350,
  spread: { aimed: 0.003, hip: 0.017 },
  force: { damage: 34, from: 16, to: 62, leastShare: 0.5 },
} as const satisfies Firearm;

/** The last rifle of a country that had run out of everything else. It strays, but thirty rounds are many. */
export const VOLKSSTURMGEWEHR = {
  ...SEMI_AUTOMATIC,
  magazine: 30,
  ticksPerShot: 13,
  reloadTicks: TICKS_PER_SECOND * 2.6,
  muzzleSpeed: 660,
  spread: { aimed: 0.003, hip: 0.024 },
  force: { damage: 40, from: 50, to: 150, leastShare: 0.6 },
  spares: 3,
} as const satisfies Firearm;

/** A rifle that fires as long as its trigger is held, which its magazine does not do for long. */
export const AVS_36 = {
  ...SEMI_AUTOMATIC,
  isAutomatic: true,
  magazine: 15,
  /** 600 rounds a minute. */
  ticksPerShot: 6,
  reloadTicks: TICKS_PER_SECOND * 2.4,
  muzzleSpeed: 835,
  spread: { aimed: 0.003, hip: 0.032 },
  force: { damage: 40, from: 60, to: 180, leastShare: 0.65 },
  spares: 5,
} as const satisfies Firearm;

/** Thirty years ahead of its time, and hardly anybody had one. */
export const FEDOROV = {
  ...SUBMACHINE_GUN,
  magazine: 25,
  /** 514 rounds a minute. */
  ticksPerShot: 7,
  reloadTicks: TICKS_PER_SECOND * 2.5,
  muzzleSpeed: 654,
  spread: { aimed: 0.002, hip: 0.02 },
  force: { damage: 43, from: 50, to: 160, leastShare: 0.65 },
  spares: 4,
} as const satisfies Firearm;

/** Built in a city under siege, out of sheets and with hardly any tools. */
export const PPS_43 = {
  ...SUBMACHINE_GUN,
  magazine: 35,
  /** 600 rounds a minute. */
  ticksPerShot: 6,
  reloadTicks: TICKS_PER_SECOND * 2.1,
  muzzleSpeed: 500,
  spread: { aimed: 0.005, hip: 0.015 },
  force: { damage: 29, from: 15, to: 75, leastShare: 0.5 },
} as const satisfies Firearm;

/** A machine gun for a tripod that has been given a stock. A belt of a hundred rounds hangs from it. */
export const MAXIM_TOKAREV = {
  ...MACHINE_GUN,
  magazine: 100,
  /** 600 rounds a minute. */
  ticksPerShot: 6,
  reloadTicks: TICKS_PER_SECOND * 5.4,
  muzzleSpeed: 840,
  spread: { aimed: 0.0028, hip: 0.032 },
  force: { damage: 36, from: 90, to: 220, leastShare: 0.7 },
  needsRest: true,
  spares: 2,
} as const satisfies Firearm;

/** Seven shots, each of which takes a strong finger. No gas gets lost, so it hits hard for its size. */
export const NAGANT = {
  ...PISTOL,
  magazine: 7,
  ticksPerShot: 16,
  reloadTicks: TICKS_PER_SECOND * 2.6,
  muzzleSpeed: 290,
  spread: { aimed: 0.0025, hip: 0.018 },
  force: { damage: 52, from: 16, to: 60, leastShare: 0.55 },
} as const satisfies Firearm;

/** A rifle that somebody has sawn down until it fits under a coat. */
export const OBREZ = {
  ...SCOPED,
  hasScope: false,
  reloadTicks: TICKS_PER_SECOND * 2.8,
  ticksPerShot: 62,
  muzzleSpeed: 560,
  spread: { aimed: 0.012, hip: 0.035 },
  force: { damage: 105, from: 14, to: 60, leastShare: 0.45 },
  pierces: 1,
  spares: 2,
} as const satisfies Firearm;
