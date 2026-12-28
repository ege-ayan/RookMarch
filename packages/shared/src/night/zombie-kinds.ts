/** The dead that get up again. All of them share one body, the large ones a larger one. */
export const ZombieKind = {
  /** Walks. */
  shambler: 0,
  jogger: 1,
  sprinter: 2,
  /** Full of water that has gone bad. Bursts beside people. */
  drowned: 3,
  /** Calls more of them with a siren. */
  howler: 4,
  /** Jumps at people and holds them down. */
  leaper: 5,
  /** Walks behind a door. */
  doorman: 6,
  /** Runs through walls. */
  ox: 7,
  /** Wears what is left of a tank, and its gun. */
  oldIron: 8,
  /** Runs on all fours, below where people aim. */
  creeper: 9,
  /** Never took off its breastplate. */
  trencher: 10,
  /** Still fires its rifle, more or less at people. */
  conscript: 11,
  /** Burns, and leaves a fire where it falls. */
  cinder: 12,
  /** Runs at people with a satchel that is about to go off. */
  courier: 13,
  /** Goes under the ground and comes up beside people. */
  digger: 14,
  /** Sews the others together again. */
  sawbones: 15,
  /** Drives on whoever hears its drum. */
  drummer: 16,
  /** Spits puddles from afar. */
  spitter: 17,
  /** Frozen through. The ground freezes with it where it breaks. */
  frostbite: 18,
  /** Throws lightning. */
  wireman: 19,
  /** Can hardly be seen but for its eyes. */
  shade: 20,
  /** Weeps, and wants to be left alone. */
  widow: 21,
  /** Jumps into a room with a cleaver. */
  butcher: 22,
  /** Calls up others right where people stand. */
  undertaker: 23,
  /** Breathes fire. */
  stoker: 24,
  /** Its bell throws everybody down who stands near. */
  bellringer: 25,
  /** Throws one satchel after the other. */
  sapper: 26,
  /** Makes all the others whole again. */
  matron: 27,
  /** Charges again and again. */
  hussar: 28,
  /** The great ones, one for each hour of the night. Old Iron is the first of them. */
  organist: 29,
  millpond: 30,
  bertha: 31,
  baron: 32,
  boilerman: 33,
  elmo: 34,
  colossus: 35,
  winter: 36,
  miller: 37,
} as const;
export type ZombieKind = (typeof ZombieKind)[keyof typeof ZombieKind];

export const ZOMBIE_KINDS: readonly ZombieKind[] = Object.values(ZombieKind);

/** Those that come in crowds. */
export const COMMONS = [
  ZombieKind.shambler,
  ZombieKind.jogger,
  ZombieKind.sprinter,
  ZombieKind.creeper,
  ZombieKind.trencher,
] as const;

/** Each of these breaks a habit of people. Only a few are up at the same time. They are in the order in which they first come. */
export const SPECIALS = [
  ZombieKind.drowned,
  ZombieKind.howler,
  ZombieKind.leaper,
  ZombieKind.doorman,
  ZombieKind.conscript,
  ZombieKind.cinder,
  ZombieKind.courier,
  ZombieKind.digger,
  ZombieKind.sawbones,
  ZombieKind.drummer,
  ZombieKind.spitter,
  ZombieKind.frostbite,
  ZombieKind.wireman,
  ZombieKind.shade,
  ZombieKind.widow,
] as const;
export type Special = (typeof SPECIALS)[number];

/** One of these is a fight of its own. In the order in which they first come. */
export const MINIBOSSES = [
  ZombieKind.ox,
  ZombieKind.butcher,
  ZombieKind.undertaker,
  ZombieKind.stoker,
  ZombieKind.bellringer,
  ZombieKind.sapper,
  ZombieKind.matron,
  ZombieKind.hussar,
] as const;

/** At the end of each hour one of these. */
export const BOSSES = [
  ZombieKind.oldIron,
  ZombieKind.organist,
  ZombieKind.millpond,
  ZombieKind.bertha,
  ZombieKind.baron,
  ZombieKind.boilerman,
  ZombieKind.elmo,
  ZombieKind.colossus,
  ZombieKind.winter,
  ZombieKind.miller,
] as const;

export const HEAVIES = [...MINIBOSSES, ...BOSSES] as const;
export type Heavy = (typeof HEAVIES)[number];

export function isSpecial(kind: ZombieKind): kind is Special {
  return SPECIALS.some((one) => one === kind);
}

export function isBoss(kind: ZombieKind): boolean {
  return BOSSES.some((one) => one === kind);
}

export function isHeavy(kind: ZombieKind): kind is Heavy {
  return HEAVIES.some((one) => one === kind);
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
} as const;
export type ZombieAction = (typeof ZombieAction)[keyof typeof ZombieAction];

export const ZOMBIE_ACTIONS: readonly ZombieAction[] = Object.values(ZombieAction);
