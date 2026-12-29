import type { JSX } from "preact";

type DepartureProps = {
  /** The player has not been in this battle yet, and may come in at any time. */
  isBeginning: boolean;
  /** Until the player may come back. */
  seconds: number;
  onRespawn: () => void;
};

/** Nobody comes into a battle who has not asked for it. */
export function Departure({ isBeginning, seconds, onRespawn }: DepartureProps): JSX.Element {
  return (
    <div class="departure">
      <button type="button" class="primary" disabled={!isBeginning && seconds > 0} onClick={onRespawn}>
        {isBeginning ? "Go into battle" : "Respawn"}
      </button>
    </div>
  );
}

/** How long the player still has to wait. */
export function waitingText(isBeginning: boolean, seconds: number): string {
  return isBeginning || seconds === 0 ? "Ready" : `Ready in ${seconds}`;
}
