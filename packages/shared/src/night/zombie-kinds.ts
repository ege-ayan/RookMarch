/** The dead that work nights. All of them share one body, the large ones a larger one. */
export const ZombieKind = {
  /** In evening dress, and in a hurry. */
  guest: 0,
  /** In field grey. Only somebody who sprints gets away from it. */
  runner: 1,
  /** Runs on all fours, below where people aim. */
  creeper: 2,
  /** Never took off its breastplate. */
  trencher: 3,
  /** Full of water that has gone bad. Bursts beside people. */
  drowned: 4,
  /** Calls more of them with a siren. */
  howler: 5,
  /** Jumps at people and holds them down. */
  leaper: 6,
  /** Walks behind a door. */
  doorman: 7,
  /** Burns, and leaves a fire where it falls. */
  cinder: 8,
  /** Runs at people with a satchel that is about to go off. */
  courier: 9,
  /** Goes under the ground and comes up beside people. */
  digger: 10,
  /** Throws lightning. */
  wireman: 11,
  /** Can hardly be seen but for its eyes. */
  shade: 12,
  /** Weeps, and wants to be left alone. */
  widow: 13,
  /** Only moves while nobody looks at it. */
  patient: 14,
  /** Carries a trunk with company in it. */
  porter: 15,
  /** Lies there under the name of a friend and calls for help. */
  impostor: 16,
  /** Jumps into a room with a cleaver. */
  butcher: 17,
  /** Breathes fire. */
  stoker: 18,
  /** The great ones, one at the end of each act. */
  concierge: 19,
  soprano: 20,
  foreman: 21,
  marshal: 22,
  /** One of the fallen of a battle, who walks slowly and never alone. */
  walker: 23,
  /** A giant that charges through walls. */
  ox: 24,
} as const;
export type ZombieKind = (typeof ZombieKind)[keyof typeof ZombieKind];

export const ZOMBIE_KINDS: readonly ZombieKind[] = Object.values(ZombieKind);

/** Those that come in crowds. */
export const COMMONS = [ZombieKind.guest, ZombieKind.runner, ZombieKind.creeper, ZombieKind.trencher] as const;
export type Common = (typeof COMMONS)[number];

/** Each of these breaks a habit of people. In the order in which they first come. */
export const SPECIALS = [
  ZombieKind.shade,
  ZombieKind.leaper,
  ZombieKind.porter,
  ZombieKind.courier,
  ZombieKind.drowned,
  ZombieKind.patient,
  ZombieKind.widow,
  ZombieKind.cinder,
  ZombieKind.howler,
  ZombieKind.impostor,
  ZombieKind.doorman,
  ZombieKind.digger,
  ZombieKind.wireman,
] as const;
export type Special = (typeof SPECIALS)[number];

/** One of these is a fight of its own. In the order in which they first come. */
export const MINIBOSSES = [ZombieKind.butcher, ZombieKind.stoker] as const;

/** At the end of each act one of these. */
export const BOSSES = [ZombieKind.concierge, ZombieKind.soprano, ZombieKind.foreman, ZombieKind.marshal] as const;
export type Boss = (typeof BOSSES)[number];

export const HEAVIES = [...MINIBOSSES, ...BOSSES, ZombieKind.ox] as const;
export type Heavy = (typeof HEAVIES)[number];

export function isSpecial(kind: ZombieKind): kind is Special {
  return SPECIALS.some((one) => one === kind);
}

export function isBoss(kind: ZombieKind): kind is Boss {
  return BOSSES.some((one) => one === kind);
}

export function isHeavy(kind: ZombieKind): kind is Heavy {
  return HEAVIES.some((one) => one === kind);
}

/** Those that wait to be found. A wave does not hold back others because of them. */
export function lurks(kind: ZombieKind): boolean {
  return kind === ZombieKind.patient || kind === ZombieKind.widow || kind === ZombieKind.impostor;
}

/** What one of the dead is busy with, as far as it can be seen. How it walks shows by itself. */
export const ZombieAction = {
  walk: 0,
  /** Lifts its arms, and strikes when that is over. */
  swipe: 1,
  climb: 2,
  /** Was hit hard. */
  stagger: 3,
  /** Comes out of the ground. */
  rise: 4,
  /** Cranks a siren, or calls out. */
  howl: 5,
  /** Is about to burst. */
  swell: 6,
  /** Crouches, and then flies. */
  leap: 7,
  /** Lies on somebody. */
  pin: 8,
  /** Scrapes the ground before it charges. */
  stamp: 9,
  charge: 10,
  /** Has run into something that did not give way, or has been struck by lightning. */
  stunned: 11,
  /** Points its gun at somebody. */
  aim: 12,
  /** Lifts everything it has, and brings it down on the ground. */
  slam: 13,
  /** Lets fire come out of its mouth. */
  breathe: 14,
  /** Goes under the ground. */
  sink: 15,
  /** Holds up both hands. */
  cast: 16,
  /** Sits there and weeps. */
  weep: 17,
  /** Throws or spits something. */
  hurl: 18,
  /** Cannot help it when the organ plays. */
  dance: 19,
  /** Strikes the desk bell. When the light comes back, it is elsewhere. */
  ring: 20,
  /** Does not stir, because somebody looks. */
  freeze: 21,
  /** Lies on the floor and holds out a hand. */
  plead: 22,
  /** Holds a note that no lamp survives. */
  sing: 23,
  /** Lays a card on the table. */
  deal: 24,
} as const;
export type ZombieAction = (typeof ZombieAction)[keyof typeof ZombieAction];

export const ZOMBIE_ACTIONS: readonly ZombieAction[] = Object.values(ZombieAction);
