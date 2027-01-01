import { BodyPart } from "@rookmarch/shared/combat/hit-boxes";
import { PRESETS, Trade } from "@rookmarch/shared/combat/loadouts";
import type { GameMap } from "@rookmarch/shared/maps/game-map";
import { atNight, buildStage } from "@rookmarch/shared/maps/stage";
import { NightPhase } from "@rookmarch/shared/night/night-state";
import type { FallNews } from "@rookmarch/shared/protocol/night-messages";
import { KillMeans } from "@rookmarch/shared/protocol/server-message";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import { Team } from "@rookmarch/shared/team";
import { VILLAGE } from "@rookmarch/shared/testing/village";

import { Battle, type BattleEvents, FIRST_FOE_ID } from "#/match/battle.ts";
import type { Fighter } from "#/match/fighter.ts";
import { Night } from "#/night/night.ts";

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

export type Scene = { battle: Battle; night: Night; people: Fighter[]; falls: FallNews[] };

/** A night with so many people, who stand where they start. */
export function nightWith(count: number, map: GameMap = VILLAGE, act = 1): Scene {
  const stage = atNight(buildStage(map));
  const { night: plan } = map;
  if (plan === null) {
    throw new Error("There is no night on this map.");
  }
  const battle = new Battle(stage, DEAF);
  const falls: FallNews[] = [];
  const night = new Night({ battle, plan, random: seeded(7), events: { fell: (news) => falls.push(news) } }, act);
  const people = Array.from({ length: count }, (_, id) => {
    return battle.enlist(id, { team: Team.allies, loadouts: PRESETS[Trade.rifleman] }).fighter;
  });
  return { battle, night, people, falls };
}

export function pass(battle: Battle, seconds: number): void {
  for (let tick = 0; tick < seconds * TICKS_PER_SECOND; tick += 1) {
    battle.step();
  }
}

export function strike(battle: Battle, victimId: number, damage: number): void {
  const shooter = { id: FIRST_FOE_ID, team: null, tankId: null };
  battle.injure({ shooter, from: [0, 0, 0], victimId, damage, means: KillMeans.mauled, weapon: null, part: null });
}

/** Shoots everyone in the head who is up. */
export function shootAll({ battle, night }: Scene): void {
  const shooter = { id: 0, team: Team.allies, tankId: null };
  for (const { id } of night.targets) {
    const injury = { shooter, from: [0, 0, 0], victimId: id, damage: 9999, part: BodyPart.head } as const;
    battle.injure({ ...injury, means: KillMeans.headshot, weapon: null });
  }
}

/** Does so until the wave is over. */
export function mowDown(scene: Scene): void {
  const { battle, night } = scene;
  for (let tick = 0; tick < 90 * TICKS_PER_SECOND && night.state.phase === NightPhase.wave; tick += 1) {
    shootAll(scene);
    battle.step();
  }
}
