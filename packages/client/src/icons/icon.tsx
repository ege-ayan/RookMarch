import type { Team } from "@rookmarch/shared/team";
import type { JSX } from "preact";

import { TEAM_NAMES } from "../hud/team-names.ts";
import { EMBLEMS } from "./emblems.ts";
import type { Outline } from "./outline.ts";

/** How much wider than its text an icon may be, and how high it is, in lines of text. */
const SIZE = { widest: 3.4, high: 1.3 } as const;
/** The dark edge around every layer, as a share of the height of the text. */
const EDGE = 0.13;

/** A drawing in the colour of the text around it. `name` is what it says to whoever cannot see it. */
export function Icon({ outline, name }: { outline: Outline; name: string }): JSX.Element {
  const { x, y, width, height, layers } = outline;
  const scale = Math.min(SIZE.high / height, SIZE.widest / width);
  const edge = EDGE / scale;
  const box = [x - edge / 2, y - edge / 2, width + edge, height + edge];
  return (
    <svg
      class="icon"
      viewBox={box.join(" ")}
      style={{ width: `${(width + edge) * scale}em`, height: `${(height + edge) * scale}em` }}
      role="img"
      aria-label={name}
    >
      {layers.map(({ path, isDim }) => (
        <g key={path} class={isDim ? "dim" : undefined}>
          <path class="edge" d={path} stroke-width={edge} />
          <path d={path} />
        </g>
      ))}
    </svg>
  );
}

/** The symbol of a side. */
export function EmblemIcon({ team }: { team: Team }): JSX.Element {
  return (
    <svg class="emblem" viewBox="-10 -10 20 20" role="img" aria-label={TEAM_NAMES[team]}>
      {EMBLEMS[team].map(({ path, color }) => (
        <path key={path} d={path} fill={color} />
      ))}
    </svg>
  );
}
