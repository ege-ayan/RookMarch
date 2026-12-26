import { DAMAGE_SHARE } from "@rookmarch/shared/combat/hit-boxes";
import { damageAt } from "@rookmarch/shared/combat/rifle";
import { FULL_HEALTH } from "@rookmarch/shared/combat/soldier";
import type { PlayerPose } from "@rookmarch/shared/protocol/server-message";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import type { Team } from "@rookmarch/shared/team";

import type { BulletHit } from "./bullets.ts";
import { Pawn } from "./pawn.ts";
import type { Spawn } from "./spawns.ts";

const RESPAWN_TICKS = TICKS_PER_SECOND * 5;

/** Health comes back after this long without a hit. */
const RECOVERY_DELAY_TICKS = TICKS_PER_SECOND * 5;
const TICKS_PER_RECOVERED_HEALTH = 3;

/** A player's part in the match: their soldier, its health, and the wait after its death. */
export class Fighter {
  readonly id: number;
  readonly team: Team;
  readonly pawn: Pawn;
  #health = FULL_HEALTH;
  #respawnTicks = 0;
  #ticksSinceHit = 0;

  constructor(id: number, team: Team, { feet, yaw }: Spawn) {
    this.id = id;
    this.team = team;
    this.pawn = new Pawn(id, feet, yaw);
  }

  get health(): number {
    return this.#health;
  }

  /** Ticks until the soldier may come back, 0 while they live. */
  get respawnTicks(): number {
    return this.#respawnTicks;
  }

  get isAlive(): boolean {
    return this.#health > 0;
  }

  get pose(): PlayerPose {
    const { feet, isCrouched } = this.pawn.soldier.body;
    const { yaw, pitch, aim } = this.pawn.look;
    return { id: this.id, feet, yaw, pitch, isCrouched, isAiming: aim, isAlive: this.isAlive };
  }

  /** Lets one tick pass. True when it is time to come back. */
  recover(): boolean {
    if (!this.isAlive) {
      this.#respawnTicks -= 1;
      return this.#respawnTicks <= 0;
    }
    this.#ticksSinceHit += 1;
    const isHealing =
      this.#ticksSinceHit > RECOVERY_DELAY_TICKS && this.#ticksSinceHit % TICKS_PER_RECOVERED_HEALTH === 0;
    if (isHealing && this.#health < FULL_HEALTH) {
      this.#health += 1;
    }
    return false;
  }

  suffer({ part, metres }: Pick<BulletHit, "part" | "metres">): void {
    this.#ticksSinceHit = 0;
    this.#health = Math.max(0, this.#health - Math.round(damageAt(metres) * DAMAGE_SHARE[part]));
    if (!this.isAlive) {
      this.#respawnTicks = RESPAWN_TICKS;
      this.pawn.die();
    }
  }

  respawn({ feet, yaw }: Spawn): void {
    this.#health = FULL_HEALTH;
    this.#respawnTicks = 0;
    this.pawn.respawn(feet, yaw);
  }
}
