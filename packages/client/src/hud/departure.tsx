import { RESPAWN_TICKS, TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import type { JSX } from "preact";

type DepartureProps = {
  /** The player has not been in this battle yet, and may come in at any time. */
  isBeginning: boolean;
  /** Until the player may come back. */
  seconds: number;
  onRespawn: () => void;
};

/** Nobody comes into a battle who has not asked for it. The button fills up until they may. */
export function Departure({ isBeginning, seconds, onRespawn }: DepartureProps): JSX.Element {
  const mustWait = !isBeginning && seconds > 0;
  const waited = mustWait ? 1 - (seconds * TICKS_PER_SECOND) / RESPAWN_TICKS : 1;
  return (
    <div class="departure">
      <button
        type="button"
        class="primary"
        disabled={mustWait}
        style={{ "--waited": Math.max(0, waited) }}
        onClick={onRespawn}
      >
        {isBeginning ? "Go into battle" : "Respawn"}
        {mustWait && <span role="timer"> in {seconds}</span>}
      </button>
    </div>
  );
}
