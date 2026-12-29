/** What a player is told at once for a remarkable deed. */
export const Medal = {
  /** So many kills, each within a few seconds of the one before. */
  doubleKill: 0,
  tripleKill: 1,
  quadKill: 2,
  pentaKill: 3,
  massacre: 4,
  /** So many kills in one life. */
  rampage: 5,
  unstoppable: 6,
  oneManArmy: 7,
  legend: 8,
  firstBlood: 9,
  headshot: 10,
  longShot: 11,
  eagleEye: 12,
  /** One bullet through several people. */
  twoForOne: 13,
  shishKebab: 14,
  noScope: 15,
  gravedigger: 16,
  cutthroat: 17,
  backstab: 18,
  /** A rocket or a shell for somebody on foot. */
  overkill: 19,
  /** One blast for three or more. */
  fireInTheHole: 20,
  tankHunter: 21,
  tankDuel: 22,
  tankBuster: 23,
  /** The ammunition of a tank has gone off. */
  cookOff: 24,
  dogfight: 25,
  flakMaster: 26,
  /** An aircraft brought down with a rifle or a machine gun. */
  duckHunt: 27,
  /** The same with the main gun of a tank, or with a rocket. */
  skeetShooting: 28,
  deathFromAbove: 29,
  roadkill: 30,
  kamikaze: 31,
  /** Somebody under a parachute. */
  clayPigeon: 32,
  payback: 33,
  closeCall: 34,
  fromTheGrave: 35,
  /** The end of somebody's rampage. */
  buzzkill: 36,
  lastRound: 37,
  /** The gunner in the hatch of a tank. */
  knockKnock: 38,
  /** In a tank of the enemy. */
  grandTheftPanzer: 39,
  comeback: 40,
  gunslinger: 41,
  /** Somebody who stood in a zone. */
  evictionNotice: 42,
  zoneTaken: 43,
  /** For driving through walls. */
  bulldozer: 44,
} as const;
export type Medal = (typeof Medal)[keyof typeof Medal];

export const MEDALS: readonly Medal[] = Object.values(Medal);

/** What a player is known for in a match, for everyone to see. */
export const Title = {
  tankHunter: 0,
  tankAce: 1,
  flyingAce: 2,
  flakMaster: 3,
  duckHunter: 4,
  bombardier: 5,
  sharpshooter: 6,
  headhunter: 7,
  gravedigger: 8,
  demolitionist: 9,
  steamroller: 10,
  wreckingBall: 11,
  flagBearer: 12,
  warHero: 13,
  trickster: 14,
} as const;
export type Title = (typeof Title)[keyof typeof Title];

export const TITLES: readonly Title[] = Object.values(Title);

/** How often someone has to do what a title is for. */
export const TITLE_DEEDS: Readonly<Record<Title, number>> = {
  /** Tanks destroyed on foot, from another tank. */
  [Title.tankHunter]: 2,
  [Title.tankAce]: 3,
  /** Aircraft shot down from another one, with a flak gun, and with a rifle or a machine gun. */
  [Title.flyingAce]: 3,
  [Title.flakMaster]: 3,
  [Title.duckHunter]: 2,
  /** Kills from the air. */
  [Title.bombardier]: 5,
  [Title.sharpshooter]: 3,
  [Title.headhunter]: 8,
  [Title.gravedigger]: 3,
  /** Kills with grenades and rockets. */
  [Title.demolitionist]: 5,
  [Title.steamroller]: 3,
  /** Blocks of walls that their tank went through. */
  [Title.wreckingBall]: 500,
  /** Zones taken. */
  [Title.flagBearer]: 3,
  /** Kills in one life. */
  [Title.warHero]: 10,
  /** Shots that nobody would believe. */
  [Title.trickster]: 3,
};
