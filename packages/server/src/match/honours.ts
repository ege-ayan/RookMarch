import { ARSENAL, HAND_WEAPONS, Weapon } from "@rookmarch/shared/combat/arsenal";
import { heldFirearm, heldWeapon } from "@rookmarch/shared/combat/soldier";
import { Medal, TITLE_DEEDS, Title } from "@rookmarch/shared/honours";
import { KillMeans } from "@rookmarch/shared/protocol/server-message";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import { TEAMS, type Team } from "@rookmarch/shared/team";
import { PLANE_KINDS } from "@rookmarch/shared/vehicles/plane-kinds";
import { planeTraits } from "@rookmarch/shared/vehicles/plane-traits";
import { type Berth, Seat } from "@rookmarch/shared/vehicles/seats";
import { TankOrgan } from "@rookmarch/shared/vehicles/tank-insides";
import { TANK_KINDS } from "@rookmarch/shared/vehicles/tank-kinds";
import { tankTraits } from "@rookmarch/shared/vehicles/tank-traits";

import type { Fighter } from "./fighter.ts";

/** Each kill of a series follows the one before within this time. */
const SERIES_TICKS = TICKS_PER_SECOND * 5;
/** Kills with one bullet or one blast are never further apart. */
const VOLLEY_TICKS = 2;
/** Metres. */
const FAR = { long: 110, eagle: 190 } as const;
/** Whoever kills with no more health than this has been lucky. */
const HARDLY_ALIVE = 15;
/** So many deaths in a row without a kill make the next one a comeback. */
const BAD_LUCK = 4;
/** The streak that somebody has to be on for its end to count. */
const FEARED = 5;
/** A medal for every so many blocks that a tank drives through. */
const BULLDOZED = 150;

const SERIES: ReadonlyMap<number, Medal> = new Map([
  [2, Medal.doubleKill],
  [3, Medal.tripleKill],
  [4, Medal.quadKill],
  [5, Medal.pentaKill],
]);
const STREAKS: ReadonlyMap<number, Medal> = new Map([
  [5, Medal.rampage],
  [10, Medal.unstoppable],
  [15, Medal.oneManArmy],
  [20, Medal.legend],
]);

const FROM_HAND: ReadonlySet<Weapon | null> = new Set([...HAND_WEAPONS, Weapon.grenade]);
const FLAK: ReadonlySet<Weapon | null> = new Set([
  Weapon.flak,
  Weapon.skinkGuns,
  Weapon.wirbelwindGuns,
  Weapon.zsu37Gun,
]);
const FROM_TANK: ReadonlySet<Weapon | null> = new Set(
  TEAMS.flatMap((make) => TANK_KINDS.map((kind) => tankTraits({ kind, make }).gun)),
);
const FROM_PLANE: ReadonlySet<Weapon | null> = new Set([
  Weapon.ram,
  ...TEAMS.flatMap((make) =>
    PLANE_KINDS.flatMap((kind) => {
      const { guns, bombs } = planeTraits({ kind, make });
      return [guns, ...(bombs === null ? [] : [bombs])];
    }),
  ),
]);
const PISTOLS: ReadonlySet<Weapon | null> = new Set([Weapon.colt, Weapon.luger, Weapon.tokarev]);

/** What one player has done to another. */
export type Slaying = {
  killer: Fighter;
  victim: Fighter;
  tick: number;
  means: KillMeans;
  weapon: Weapon | null;
  /** How far apart they were. */
  metres: number;
  /** Where the victim sat, null on foot. */
  victimBerth: Berth | null;
  isFromBehind: boolean;
  /** Who built the tank that the killer sits in, null for none. */
  tankMake: Team | null;
  /** The victim stood where a flag is. */
  isInZone: boolean;
};

/** A vehicle with someone in it that a player has destroyed. */
export type Wrecking = { killer: Fighter; weapon: Weapon | null };

/** What is remembered of a player during a match. */
type Career = {
  streak: number;
  series: number;
  lastKillAt: number;
  /** Those that they have killed with the same shot. */
  volley: number;
  deathsInRow: number;
  /** Who has killed them last. */
  nemesisId: number | null;
  crushed: number;
  tallies: Map<Title, number>;
};

type Case = Slaying & { record: Career; victimRecord: Career; isFirst: boolean };

/** Which medals a kill is worth, whatever came before it. */
const RULES: readonly { medal: Medal; isDue: (kill: Case) => boolean }[] = [
  { medal: Medal.firstBlood, isDue: ({ isFirst }) => isFirst },
  { medal: Medal.twoForOne, isDue: (kill) => isPiercing(kill) && kill.record.volley === 2 },
  { medal: Medal.shishKebab, isDue: (kill) => isPiercing(kill) && kill.record.volley === 3 },
  { medal: Medal.fireInTheHole, isDue: ({ means, record }) => means === KillMeans.blast && record.volley === 3 },
  { medal: Medal.headshot, isDue: ({ means }) => means === KillMeans.headshot },
  { medal: Medal.noScope, isDue: isFromHip },
  { medal: Medal.eagleEye, isDue: (kill) => isAimedShot(kill) && kill.metres >= FAR.eagle },
  {
    medal: Medal.longShot,
    isDue: (kill) => isAimedShot(kill) && kill.metres >= FAR.long && kill.metres < FAR.eagle,
  },
  { medal: Medal.backstab, isDue: ({ isFromBehind }) => isFromBehind },
  { medal: Medal.gravedigger, isDue: ({ means, weapon }) => means === KillMeans.blade && weapon === Weapon.spade },
  { medal: Medal.cutthroat, isDue: ({ means, weapon }) => means === KillMeans.blade && weapon === Weapon.knife },
  { medal: Medal.lightsOut, isDue: ({ means }) => means === KillMeans.struck },
  { medal: Medal.roadkill, isDue: ({ means }) => means === KillMeans.crush },
  { medal: Medal.kamikaze, isDue: ({ weapon }) => weapon === Weapon.ram },
  { medal: Medal.deathFromAbove, isDue: ({ weapon }) => FROM_PLANE.has(weapon) && weapon !== Weapon.ram },
  { medal: Medal.overkill, isDue: isOverkill },
  { medal: Medal.gunslinger, isDue: ({ means, weapon }) => PISTOLS.has(weapon) && means !== KillMeans.struck },
  { medal: Medal.clayPigeon, isDue: ({ victim }) => victim.soldier.body.isParachuting },
  { medal: Medal.knockKnock, isDue: (kill) => isShot(kill) && kill.victimBerth?.seat === Seat.gunner },
  { medal: Medal.lastRound, isDue: isLastRound },
  { medal: Medal.grandTheftPanzer, isDue: ({ tankMake, killer }) => tankMake !== null && tankMake !== killer.team },
  { medal: Medal.fromTheGrave, isDue: ({ killer, weapon }) => !killer.isAlive && weapon !== Weapon.ram },
  { medal: Medal.closeCall, isDue: ({ killer }) => killer.isAlive && killer.health <= HARDLY_ALIVE },
  { medal: Medal.buzzkill, isDue: ({ victimRecord }) => victimRecord.streak >= FEARED },
  { medal: Medal.payback, isDue: ({ record, victim }) => record.nemesisId === victim.id },
  { medal: Medal.comeback, isDue: ({ record }) => record.deathsInRow >= BAD_LUCK },
  { medal: Medal.evictionNotice, isDue: ({ isInZone, victimBerth }) => isInZone && victimBerth === null },
];

/** What earns a title when it is done often enough. */
const FAME: readonly { title: Title; isDue: (kill: Slaying, medals: ReadonlySet<Medal>) => boolean }[] = [
  { title: Title.sharpshooter, isDue: (_, medals) => medals.has(Medal.longShot) || medals.has(Medal.eagleEye) },
  { title: Title.headhunter, isDue: (_, medals) => medals.has(Medal.headshot) },
  {
    title: Title.gravedigger,
    isDue: ({ means }) => means === KillMeans.blade || means === KillMeans.struck,
  },
  { title: Title.steamroller, isDue: ({ means }) => means === KillMeans.crush },
  { title: Title.bombardier, isDue: ({ weapon }) => FROM_PLANE.has(weapon) },
  {
    title: Title.demolitionist,
    isDue: ({ means, weapon }) => means === KillMeans.blast && (FROM_HAND.has(weapon) || weapon === Weapon.charge),
  },
  {
    title: Title.trickster,
    isDue: (_, medals) =>
      [Medal.noScope, Medal.twoForOne, Medal.clayPigeon, Medal.lastRound, Medal.fromTheGrave].some((medal) =>
        medals.has(medal),
      ),
  },
];

export type HonourEvents = {
  honoured: (playerId: number, medals: Medal[]) => void;
  entitled: (playerId: number, title: Title) => void;
};

/** Notices what is remarkable about what people do in a match. */
export class Honours {
  readonly #events: HonourEvents;
  readonly #records = new Map<number, Career>();
  #hasBegun = false;

  constructor(events: HonourEvents) {
    this.#events = events;
  }

  /** Forgets somebody who has left. */
  forget(playerId: number): void {
    this.#records.delete(playerId);
  }

  /** Must be told before the victim is taken out of their seat. */
  killed(slaying: Slaying): void {
    const { killer, victim, tick } = slaying;
    const record = this.#recordOf(killer.id);
    const sinceLast = tick - record.lastKillAt;
    record.streak += 1;
    record.series = sinceLast <= SERIES_TICKS ? record.series + 1 : 1;
    record.volley = sinceLast <= VOLLEY_TICKS ? record.volley + 1 : 1;
    record.lastKillAt = tick;
    const kill = { ...slaying, record, victimRecord: this.#recordOf(victim.id), isFirst: !this.#hasBegun };
    this.#hasBegun = true;
    const inSeries = record.series > SERIES.size + 1 ? Medal.massacre : SERIES.get(record.series);
    const medals = [
      ...[inSeries, STREAKS.get(record.streak)].filter((medal) => medal !== undefined),
      ...RULES.filter(({ isDue }) => isDue(kill)).map(({ medal }) => medal),
    ];
    record.deathsInRow = 0;
    if (record.nemesisId === victim.id) {
      record.nemesisId = null;
    }
    this.#honour(killer.id, medals);
    const earned = new Set(medals);
    for (const { title, isDue } of FAME) {
      if (isDue(slaying, earned)) {
        this.#count(killer.id, title);
      }
    }
    if (record.streak === TITLE_DEEDS[Title.warHero]) {
      this.#events.entitled(killer.id, Title.warHero);
    }
  }

  /** Must be told after `killed`. */
  died(victimId: number, killerId: number | null): void {
    const record = this.#recordOf(victimId);
    record.streak = 0;
    record.series = 0;
    record.deathsInRow += 1;
    record.nemesisId = killerId;
  }

  wreckedTank({ killer, weapon }: Wrecking, organs: readonly TankOrgan[]): void {
    const medals: Medal[] = organs.includes(TankOrgan.ammunition) ? [Medal.cookOff] : [];
    if (FROM_HAND.has(weapon)) {
      medals.unshift(Medal.tankHunter);
      this.#count(killer.id, Title.tankHunter);
    } else if (FROM_TANK.has(weapon)) {
      medals.unshift(Medal.tankDuel);
      this.#count(killer.id, Title.tankAce);
    } else if (FROM_PLANE.has(weapon)) {
      medals.unshift(Medal.tankBuster);
    }
    this.#honour(killer.id, medals);
  }

  shotDown({ killer, weapon }: Wrecking): void {
    if (FLAK.has(weapon)) {
      this.#honour(killer.id, [Medal.flakMaster]);
      this.#count(killer.id, Title.flakMaster);
    } else if (FROM_PLANE.has(weapon)) {
      this.#honour(killer.id, [Medal.dogfight]);
      this.#count(killer.id, Title.flyingAce);
    } else if (weapon !== null) {
      this.#honour(killer.id, [ARSENAL[weapon].blast === null ? Medal.duckHunt : Medal.skeetShooting]);
      this.#count(killer.id, Title.duckHunter);
    }
  }

  tookZone(playerId: number): void {
    this.#honour(playerId, [Medal.zoneTaken]);
    this.#count(playerId, Title.flagBearer);
  }

  /** A tank with somebody at its wheel has driven through so many blocks. */
  broke(driverId: number, blocks: number): void {
    const record = this.#recordOf(driverId);
    const before = Math.floor(record.crushed / BULLDOZED);
    record.crushed += blocks;
    if (Math.floor(record.crushed / BULLDOZED) > before) {
      this.#honour(driverId, [Medal.bulldozer]);
    }
    this.#count(driverId, Title.wreckingBall, blocks);
  }

  #honour(playerId: number, medals: Medal[]): void {
    if (medals.length > 0) {
      this.#events.honoured(playerId, medals);
    }
  }

  #count(playerId: number, title: Title, deeds = 1): void {
    const { tallies } = this.#recordOf(playerId);
    const before = tallies.get(title) ?? 0;
    tallies.set(title, before + deeds);
    const needed = TITLE_DEEDS[title];
    if (before < needed && before + deeds >= needed) {
      this.#events.entitled(playerId, title);
    }
  }

  #recordOf(playerId: number): Career {
    const known = this.#records.get(playerId);
    if (known !== undefined) {
      return known;
    }
    const record: Career = {
      streak: 0,
      series: 0,
      lastKillAt: Number.NEGATIVE_INFINITY,
      volley: 0,
      deathsInRow: 0,
      nemesisId: null,
      crushed: 0,
      tallies: new Map(),
    };
    this.#records.set(playerId, record);
    return record;
  }
}

function isShot({ means }: Slaying): boolean {
  return means === KillMeans.shot || means === KillMeans.headshot;
}

/** From a weapon that somebody holds. */
function isAimedShot(kill: Slaying): boolean {
  return isShot(kill) && FROM_HAND.has(kill.weapon);
}

function isPiercing(kill: Slaying): boolean {
  return isShot(kill) && kill.weapon !== null && ARSENAL[kill.weapon].pierces > 0;
}

/** With a telescope that nobody looked through. */
function isFromHip(kill: Slaying): boolean {
  return isAimedShot(kill) && kill.weapon !== null && ARSENAL[kill.weapon].hasScope && !kill.killer.look.aim;
}

/** A rocket or a shell for one person on foot. */
function isOverkill({ means, weapon, victimBerth, record }: Case): boolean {
  const isHeavy = weapon !== Weapon.grenade && (FROM_HAND.has(weapon) || FROM_TANK.has(weapon));
  return means === KillMeans.blast && isHeavy && victimBerth === null && record.volley === 1;
}

function isLastRound(kill: Slaying): boolean {
  const { arms } = kill.killer.soldier;
  const isInHand = isAimedShot(kill) && kill.weapon === heldWeapon(arms);
  return isInHand && ARSENAL[heldWeapon(arms)].magazine > 2 && heldFirearm(arms).rounds === 0;
}
