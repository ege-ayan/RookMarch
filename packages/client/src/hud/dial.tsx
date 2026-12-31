import type { ComponentChildren, JSX } from "preact";

/** Degrees from straight up to where a scale begins and ends, clockwise. */
export type Sweep = { from: number; to: number };

type DialProps = {
  /** What it measures, for whoever cannot see it. */
  name: string;
  className: string;
  /** Where the needle points, from 0 to 1. */
  share: number;
  sweep: Sweep;
  /** The large marks, with a figure or a letter at each. */
  figures: readonly string[];
  /** Small marks from one large one to the next. */
  between: number;
  /** The part of the scale that means danger. */
  danger: readonly [from: number, to: number] | null;
  children: ComponentChildren;
};

/** Where things are on the face, from its middle, of 50 to its edge. */
const RADIUS = { rim: 48, marks: 43, large: 36, small: 39, figures: 28.5, danger: 41 } as const;

/** A round instrument as in a cockpit of the time: a black face, light marks, and one needle. */
export function Dial({ name, className, share, sweep, figures, between, danger, children }: DialProps): JSX.Element {
  const angleOf = (part: number): number => sweep.from + (sweep.to - sweep.from) * Math.min(1, Math.max(0, part));
  const steps = (figures.length - 1) * between;
  return (
    <div class={`dial ${className}`}>
      <svg viewBox="-50 -50 100 100" aria-hidden="true">
        <circle class="rim" r={RADIUS.rim} />
        <circle class="face" r={RADIUS.rim - 3} />
        {danger !== null && <path class="danger" d={arc(RADIUS.danger, angleOf(danger[0]), angleOf(danger[1]))} />}
        {Array.from({ length: steps + 1 }, (_, step) => (
          <path
            key={step}
            class={step % between === 0 ? "mark large" : "mark"}
            d={spoke(angleOf(step / steps), step % between === 0 ? RADIUS.large : RADIUS.small, RADIUS.marks)}
          />
        ))}
        {figures.map((figure, index) => {
          const [x, y] = at(RADIUS.figures, angleOf(index / (figures.length - 1)));
          return (
            <text key={figure} x={x} y={y}>
              {figure}
            </text>
          );
        })}
        <g class="needle" style={{ transform: `rotate(${angleOf(share)}deg)` }}>
          <path d="M-2.4 9 L-1.1 -37 L0 -41 L1.1 -37 L2.4 9 Z" />
          <circle r="5" />
        </g>
      </svg>
      <output class="reading" aria-label={name}>
        {children}
      </output>
    </div>
  );
}

function at(radius: number, degrees: number): [x: number, y: number] {
  const angle = (degrees * Math.PI) / 180;
  return [Math.sin(angle) * radius, -Math.cos(angle) * radius];
}

function spoke(degrees: number, from: number, to: number): string {
  return `M${at(from, degrees).join(" ")} L${at(to, degrees).join(" ")}`;
}

function arc(radius: number, from: number, to: number): string {
  const isLong = Math.abs(to - from) > 180 ? 1 : 0;
  return `M${at(radius, from).join(" ")} A${radius} ${radius} 0 ${isLong} 1 ${at(radius, to).join(" ")}`;
}
