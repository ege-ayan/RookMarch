import type { JSX } from "preact";
import { useRef } from "preact/hooks";

type LifelineProps = { seconds: number; isHidden?: boolean };

/** A bar that gets shorter until somebody who is down dies. It is full when it is first seen. */
export function Lifeline({ seconds, isHidden = false }: LifelineProps): JSX.Element {
  const most = useRef(seconds);
  most.current = Math.max(most.current, seconds, 1);
  return (
    <span class="lifeline" aria-hidden="true" hidden={isHidden}>
      <i style={{ width: `${(seconds / most.current) * 100}%` }} />
    </span>
  );
}
