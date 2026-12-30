/** From this much health on somebody hears their own heart, and it beats faster the less there is. */
const HEARD_BELOW = 30;
const PAUSE_SECONDS = { calm: 1, last: 0.52 } as const;

/** The heart of the player, which they only notice when they are about to die. */
export class Heart {
  #beatsIn = 0;

  /** How hard it beats just now, from 0 to 1, or null between two beats. `health` is null for whoever has none to lose. */
  advance(health: number | null, seconds: number): number | null {
    if (health === null || health <= 0 || health > HEARD_BELOW) {
      this.#beatsIn = 0;
      return null;
    }
    this.#beatsIn -= seconds;
    if (this.#beatsIn > 0) {
      return null;
    }
    const danger = 1 - health / HEARD_BELOW;
    this.#beatsIn = PAUSE_SECONDS.calm + (PAUSE_SECONDS.last - PAUSE_SECONDS.calm) * danger;
    return danger;
  }
}
