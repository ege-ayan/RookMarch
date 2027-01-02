import { BodyPart } from "@rookmarch/shared/combat/hit-boxes";
import { PRESETS, Trade } from "@rookmarch/shared/combat/loadouts";
import { atLastStand, positionOn } from "@rookmarch/shared/last-stand/positions";
import { pushAt, STAND_TICKS } from "@rookmarch/shared/last-stand/pushes";
import { MapId } from "@rookmarch/shared/maps/game-map";
import { mapOf } from "@rookmarch/shared/maps/maps";
import { buildStage, copyOf, groundedAt } from "@rookmarch/shared/maps/stage";
import type { Position } from "@rookmarch/shared/movement/collision";
import type { FallNews } from "@rookmarch/shared/protocol/night-messages";
import { type HitNews, KillMeans } from "@rookmarch/shared/protocol/server-message";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import { Team } from "@rookmarch/shared/team";

import { LastStand } from "#/last-stand/last-stand.ts";
import { Battle, type BattleEvents, FIRST_FOE_ID } from "#/match/battle.ts";
import type { Fighter } from "#/match/fighter.ts";

const nothing = (): void => undefined;
const DEAF: BattleEvents = {
  ...{ fired: nothing, hit: nothing, hurt: nothing, killed: nothing, wrecked: nothing, burst: nothing },
  ...{ built: nothing, crushed: nothing, struck: nothing, honoured: nothing },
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
export function shoot(battle: Battle, shooterId: number, victimId: number, damage = 9999): void {
  const from: Position = [0, 0, 0];
  const shooter = { id: shooterId, team: Team.allies, tankId: null };
  const injury = { shooter, from, victimId, damage, part: BodyPart.head, means: KillMeans.headshot, weapon: null };
  battle.injure(injury);
}

/** In seconds. */
export const PREPARATION = STAND_TICKS.preparation / TICKS_PER_SECOND;
export const PUSH = pushAt(1).ticks / TICKS_PER_SECOND;
export const MARCH = STAND_TICKS.march / TICKS_PER_SECOND;

/** Puts everybody at a position, wherever they are. */
export function bringTo({ battle, people }: Scene, leg: number): void {
  const { places } = positionOn(MapId.mortain, leg).start;
  for (const [index, fighter] of people.entries()) {
    const feet = groundedAt(battle.stage.world, places[index] ?? [0, 0]);
    fighter.place({ ...fighter.soldier.body, feet });
  }
}

/** Goes on until the push at that position has just begun, and lets nobody be hurt until then. */
export function goTo(scene: Scene, leg: number): void {
  pass(scene.battle, PREPARATION + 1, unharmed(scene));
  if (leg > 0) {
    pass(scene.battle, PUSH, unharmed(scene));
    bringTo(scene, leg);
    pass(scene.battle, MARCH + PREPARATION, unharmed(scene));
  }
}
