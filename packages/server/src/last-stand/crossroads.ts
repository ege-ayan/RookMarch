import { decided, type StandChoice } from "@rookmarch/shared/last-stand/choices";

import type { Random } from "../bots/aim.ts";

const NO_CHOICES: readonly StandChoice[] = [];

/** Where people decide together what comes next, each with one vote that they may change. */
export class Crossroads {
  #choices = NO_CHOICES;
  /** The numbers of what people want, by their ids. */
  readonly #votes = new Map<number, number>();

  /** Nothing while there is nothing to decide. */
  get choices(): readonly StandChoice[] {
    return this.#choices;
  }

  open(choices: readonly StandChoice[]): void {
    this.#choices = choices;
    this.#votes.clear();
  }

  /** True if that has changed anything. */
  vote(playerId: number, choice: number): boolean {
    if (this.#choices[choice] === undefined || this.#votes.get(playerId) === choice) {
      return false;
    }
    this.#votes.set(playerId, choice);
    return true;
  }

  /** Somebody else may come in with the id of whoever has left. */
  forget(playerId: number): void {
    this.#votes.delete(playerId);
  }

  voteOf(playerId: number): number | null {
    return this.#votes.get(playerId) ?? null;
  }

  /** Whether all of these people have said what they want. */
  hasHeard(playerIds: readonly number[]): boolean {
    return this.#choices.length > 0 && playerIds.every((id) => this.#votes.has(id));
  }

  /** Counts the votes of these people. After that there is nothing left to decide. */
  close(playerIds: readonly number[], random: Random): StandChoice | undefined {
    const votes = playerIds.map((id) => this.#votes.get(id)).filter((vote) => vote !== undefined);
    const choice = this.#choices[decided(this.#choices, votes, random)];
    this.open(NO_CHOICES);
    return choice;
  }
}
