import type { JSX } from "preact";
import { useEffect, useState } from "preact/hooks";

/** After so many seconds without a sign of somebody they are asked whether they are there, and after more they leave. */
export const ABSENCE = { asked: 150, over: 180 } as const;

const SIGNS = ["mousemove", "mousedown", "wheel", "keydown"] as const;
const CHECK_MS = 1000;

/** Seconds until somebody has to leave who has been away for `away` seconds. Null while nobody minds. */
export function secondsToLeave(away: number): number | null {
  return away < ABSENCE.asked ? null : Math.max(0, Math.ceil(ABSENCE.over - away));
}

/** Gives the place of whoever has left their computer to somebody else, after a warning. */
export function AbsenceWatch({ onAway }: { onAway: () => void }): JSX.Element | null {
  const [left, setLeft] = useState<number | null>(null);

  useEffect(() => {
    let seenAt = performance.now();
    const check = (): void => {
      setLeft(secondsToLeave((performance.now() - seenAt) / 1000));
    };
    const see = (): void => {
      const wasAway = secondsToLeave((performance.now() - seenAt) / 1000) !== null;
      seenAt = performance.now();
      if (wasAway) {
        check();
      }
    };
    const watching = new AbortController();
    for (const sign of SIGNS) {
      window.addEventListener(sign, see, { signal: watching.signal, capture: true, passive: true });
    }
    const timer = setInterval(check, CHECK_MS);
    return () => {
      watching.abort();
      clearInterval(timer);
    };
  }, []);

  const isOver = left === 0;
  useEffect(() => {
    if (isOver) {
      onAway();
    }
  }, [isOver, onAway]);

  return left === null ? null : (
    <p class="panel absence" role="alert">
      Are you still there? Move the mouse, or your place goes to somebody else in {left}
    </p>
  );
}
