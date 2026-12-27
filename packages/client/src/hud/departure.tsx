import type { JSX } from "preact";

import { Check } from "../check.tsx";

type DepartureProps = {
  /** The player has not been in this battle yet, and may come in at any time. */
  isBeginning: boolean;
  /** Until the player may come back. */
  seconds: number;
  isAutomatic: boolean;
  onAutomaticChange: (isAutomatic: boolean) => void;
  onRespawn: () => void;
};

/** When the player comes into the battle: by themselves, or once they have seen enough. */
export function Departure(props: DepartureProps): JSX.Element {
  const { isBeginning, seconds, isAutomatic, onAutomaticChange, onRespawn } = props;
  const isReady = isBeginning || seconds === 0;
  return (
    <div class="departure">
      <Check isOn={isAutomatic} onChange={onAutomaticChange}>
        Respawn automatically when ready
      </Check>
      {(isBeginning || !isAutomatic) && (
        <button type="button" class="primary" disabled={!isReady} onClick={onRespawn}>
          {isBeginning ? "Go into battle" : "Respawn"}
        </button>
      )}
    </div>
  );
}

/** How long the player still has to wait. */
export function waitingText({ isBeginning, seconds, isAutomatic }: Omit<DepartureProps, `on${string}`>): string {
  if (isAutomatic) {
    return isBeginning ? `Into battle in ${seconds}` : `Back in ${seconds}`;
  }
  return isBeginning || seconds === 0 ? "Ready" : `Ready in ${seconds}`;
}
