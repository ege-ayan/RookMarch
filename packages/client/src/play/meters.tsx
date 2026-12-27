import type { JSX } from "preact";

/** Null for what is not to be shown, or is not known yet. */
type MetersProps = { framesPerSecond: number | null; ping: number | null };

const SLOW = { framesPerSecond: 45, ping: 130 } as const;

/** How well the computer and the line keep up, in a corner of the picture. */
export function Meters({ framesPerSecond, ping }: MetersProps): JSX.Element {
  return (
    <p class="meters">
      {framesPerSecond !== null && (
        <span class={framesPerSecond < SLOW.framesPerSecond ? "slow" : undefined}>
          {framesPerSecond.toFixed(0)} fps
        </span>
      )}
      {ping !== null && <span class={ping > SLOW.ping ? "slow" : undefined}>{ping} ms</span>}
    </p>
  );
}
