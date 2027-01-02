import type { JSX } from "preact";
import { useRef } from "preact/hooks";

/** A bar that gets shorter until somebody who is down dies. It is full when it is first seen. */
export function Lifeline({ seconds }: { seconds: number }): JSX.Element {
  const most = useRef(seconds);
  most.current = Math.max(most.current, seconds, 1);
  return (
    <span class="lifeline" aria-hidden="true">
      <i style={{ width: `${(seconds / most.current) * 100}%` }} />
    </span>
  );
}
