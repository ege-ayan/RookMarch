import type { Weapon } from "@rookmarch/shared/combat/arsenal";
import { BodyPart } from "@rookmarch/shared/combat/hit-boxes";
import { PRESETS, Trade } from "@rookmarch/shared/combat/loadouts";
import { Condition } from "@rookmarch/shared/last-stand/conditions";
import { atLastStand, metresBetween, positionOn, type StandPosition } from "@rookmarch/shared/last-stand/positions";
import { drawPush, marchTicks, STAND_TICKS } from "@rookmarch/shared/last-stand/pushes";
import { MapId } from "@rookmarch/shared/maps/game-map";
import { mapOf } from "@rookmarch/shared/maps/maps";
import { buildStage, copyOf, groundedAt } from "@rookmarch/shared/maps/stage";
import type { Position } from "@rookmarch/shared/movement/collision";
import type { FallNews } from "@rookmarch/shared/protocol/horde-messages";
import { type HitNews, KillMeans } from "@rookmarch/shared/protocol/server-message";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import { Team } from "@rookmarch/shared/team";

import { LastStand } from "#/last-stand/last-stand.ts";
import { Battle, type BattleEvents, FIRST_FOE_ID } from "#/match/battle.ts";
import type { Fighter } from "#/match/fighter.ts";

const nothing = (): void => undefined;
const DEAF: BattleEvents = {
  ...{ fired: nothing, hit: nothing, hurt: nothing, killed: nothing, wrecked: nothing, burst: nothing },
  ...{ built: nothing, crushed: nothing, struck: nothing, honoured: nothing, scored: nothing },
  ...{ respawned: nothing, restarted: nothing },
};

/** The same numbers in every run. */
function seeded(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 48_271) % 2_147_483_647;
    return state / 2_147_483_647;
  };
}

/** Takes a while to build, so that every test gets a copy. */
const MORTAIN = buildStage(mapOf(MapId.mortain));

export type Scene = { battle: Battle; stand: LastStand; people: Fighter[]; falls: FallNews[]; hits: HitNews[] };

/** So many people at their position, who stand where they start. */
export function standWith(count: number, seed = 7): Scene {
  const [falls, hits]: [FallNews[], HitNews[]] = [[], []];
  const battle = new Battle(atLastStand(copyOf(MORTAIN)), { ...DEAF, hit: (_, news) => hits.push(news) });
  const stand = new LastStand({ battle, random: seeded(seed), events: { fell: (news) => falls.push(news) } });
  const people = Array.from({ length: count }, (_, id) => {
    return battle.enlist(id, { team: Team.allies, loadouts: PRESETS[Trade.rifleman] }).fighter;
  });
  return { battle, stand, people, falls, hits };
}

export function pass(battle: Battle, seconds: number, each?: () => void): void {
  for (let tick = 0; tick < seconds * TICKS_PER_SECOND; tick += 1) {
    each?.();
    battle.step();
  }
}

/** Lets people stand there for as long as somebody likes, whatever is done to them. */
export function unharmed({ people }: Scene): () => void {
  return () => {
    for (const fighter of people) {
      if (fighter.isDown) {
        fighter.getUp(100);
      }
      fighter.heal(100);
    }
  };
}

export function strike(battle: Battle, victimId: number, damage: number): void {
  const shooter = { id: FIRST_FOE_ID, team: null, tankId: null };
  battle.injure({ shooter, from: [0, 0, 0], victimId, damage, means: KillMeans.mauled, weapon: null, part: null });
}

/** One of the people shoots one of the dead in the head. */
export function shoot(
  battle: Battle,
  shooterId: number,
  victimId: number,
  damage = 9999,
  weapon: Weapon | null = null,
): void {
  const from: Position = [0, 0, 0];
  const shooter = { id: shooterId, team: Team.allies, tankId: null };
  const injury = { shooter, from, victimId, damage, part: BodyPart.head, means: KillMeans.headshot, weapon };
  battle.injure(injury);
}

/** In seconds. */
export const PREPARATION = STAND_TICKS.preparation / TICKS_PER_SECOND;
export const PUSH = pushSeconds(1);
export const CROSSROADS = STAND_TICKS.crossroads / TICKS_PER_SECOND;

/** How long any push with that number takes. */
export function pushSeconds(number: number): number {
  return drawPush(number, Condition.none, seeded(1)).ticks / TICKS_PER_SECOND;
}

/** The position that is held, or to which everybody is going. */
export function goalOf({ stand }: Scene): StandPosition {
  return positionOn(MapId.mortain, stand.state.position);
}

/** Puts everybody there, wherever they are. */
export function bringToGoal(scene: Scene): void {
  const { places } = goalOf(scene).start;
  for (const [index, fighter] of scene.people.entries()) {
    const feet = groundedAt(scene.battle.stage.world, places[index] ?? [0, 0]);
    fighter.place({ ...fighter.soldier.body, feet });
  }
}

/** Everybody wants the same at a crossroads. Returns how many seconds they have to get there. */
export function choose(scene: Scene, choice = 0): number {
  const before = goalOf(scene).at;
  for (const fighter of scene.people) {
    scene.stand.vote(fighter, choice);
  }
  pass(scene.battle, 1 / TICKS_PER_SECOND, unharmed(scene));
  return marchTicks(metresBetween(before, goalOf(scene).at)) / TICKS_PER_SECOND;
}

/** Goes on until the push with that number has just begun, and lets nobody be hurt until then. */
export function goTo(scene: Scene, push: number): void {
  pass(scene.battle, PREPARATION + 1, unharmed(scene));
  for (let number = 1; number < push; number += 1) {
    pass(scene.battle, pushSeconds(number), unharmed(scene));
    const march = choose(scene);
    bringToGoal(scene);
    pass(scene.battle, march + PREPARATION, unharmed(scene));
  }
}
