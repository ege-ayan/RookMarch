import { waveAt } from "@rookmarch/shared/night/waves";
import { ZombieKind } from "@rookmarch/shared/night/zombie-kinds";
import { ZOMBIE_TRAITS } from "@rookmarch/shared/night/zombie-traits";
import { FallMeans } from "@rookmarch/shared/protocol/night-messages";
import { KillMeans } from "@rookmarch/shared/protocol/server-message";

import { FIRST_FOE_ID } from "../match/battle.ts";
import type { Blow, Prey } from "./horde.ts";
import type { Shift } from "./shift.ts";
import { type Deed, DeedKind } from "./tricks/trick.ts";
import type { Wounds } from "./wounds.ts";

/** Everything that the dead and the machines do in a tick. */
export class Attacks {
  readonly #shift: Shift;
  readonly #wounds: Wounds;

  constructor(shift: Shift, wounds: Wounds) {
    this.#shift = shift;
    this.#wounds = wounds;
  }

  step(prey: readonly Prey[]): void {
    const { battle, calls, director, horde, mischief, toys, current } = this.#shift;
    mischief.force = current.blow / waveAt(1).blow;
    const { blows, deeds, stuck, scorched } = horde.step(prey);
    for (const { zombie, culpritId, damage } of scorched) {
      this.#wounds.wear(zombie, culpritId, damage);
    }
    for (const blow of blows) {
      this.#land(blow);
    }
    for (const deed of deeds) {
      this.#commit(deed, prey);
      this.#shift.isStale = true;
    }
    for (const zombie of stuck) {
      this.#shift.lose(zombie, FallMeans.gone);
      director.recall(zombie);
    }
    this.#work();
    calls.step(battle.fighters.filter(({ isAlive }) => isAlive).map(({ soldier }) => soldier.body.feet));
    const news = [mischief.step(battle.fighters), toys.step()];
    this.#shift.isStale ||= news.includes(true);
  }

  #land({ zombie, preyId }: Blow): void {
    const { battle, current } = this.#shift;
    const victim = battle.fighters.find(({ id }) => id === preyId);
    if (victim === undefined) {
      return;
    }
    battle.injure({
      shooter: { id: FIRST_FOE_ID + zombie.id, team: null, tankId: null },
      from: zombie.feet,
      victimId: preyId,
      damage: current.blow * ZOMBIE_TRAITS[zombie.kind].force,
      means: KillMeans.mauled,
      weapon: null,
      part: null,
    });
    // A crowd would never let go of somebody whom nobody else can cut free.
    if (battle.fighters.length > 1) {
      victim.slow();
    }
  }

  #commit(deed: Deed, prey: readonly Prey[]): void {
    const { battle, director, mischief, omens } = this.#shift;
    if (deed.kind === DeedKind.omen) {
      omens.show(deed.omen, battle.tick + deed.ticks);
      return;
    }
    if (deed.kind !== DeedKind.summon) {
      mischief.commit(deed);
      if (deed.kind === DeedKind.burst) {
        this.#shift.lose(deed.zombie, FallMeans.blast);
      }
    } else if (deed.count === null) {
      director.summon(prey);
      mischief.excite(deed.zombie);
    } else {
      director.ambush(deed.count, deed.of ?? ZombieKind.guest, prey);
    }
  }

  /** Lets the machines do to everybody what they do. */
  #work(): void {
    const { battle, machines, current } = this.#shift;
    const before = machines.states;
    const { bitten, torn } = machines.step(current.health, battle.fighters);
    for (const { zombie, damage, culpritId, effect } of bitten) {
      this.#wounds.wear(zombie, culpritId, damage, effect);
    }
    for (const { fighter, damage } of torn.filter(({ fighter: { isAlive, isDown } }) => isAlive && !isDown)) {
      battle.injure({
        shooter: { id: FIRST_FOE_ID, team: null, tankId: null },
        from: fighter.soldier.body.feet,
        victimId: fighter.id,
        damage,
        means: KillMeans.mauled,
        weapon: null,
        part: null,
      });
    }
    this.#shift.isStale ||= before !== machines.states;
  }
}
