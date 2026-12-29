import type { JSX } from "preact";

import type { Inside } from "../scene/insides/inside.ts";
import { XRAY_MEASURE, type Xray } from "./xray.ts";

type XrayLegendProps = {
  xray: Xray;
  pointed: Inside | null;
  /** Somebody would like to see this one alone, or all of them again. */
  onPoint: (inside: Inside | null) => void;
};

/** What there is to see inside something, and what the colours of its armour mean. */
export function XrayLegend({ xray, pointed, onPoint }: XrayLegendProps): JSX.Element {
  const { plates } = xray;
  const stories = xray.stories();
  const story = stories.find(({ inside }) => inside === pointed);
  return (
    <div class="xray-legend">
      {plates !== null && (
        <>
          <p>{XRAY_MEASURE}</p>
          <ul class="plates">
            {plates.map(({ side, name, hits, color }) => (
              <li key={side} style={{ "--color": color }}>
                {name} <strong>{hits}</strong>
              </li>
            ))}
          </ul>
        </>
      )}
      <ul>
        {stories.map(({ inside, name, color }) => (
          <li
            key={inside}
            style={{ "--color": color }}
            onMouseEnter={() => {
              onPoint(inside);
            }}
            onMouseLeave={() => {
              onPoint(null);
            }}
          >
            {name}
          </li>
        ))}
      </ul>
      <p>{story?.text ?? "Point at a name to see it alone."}</p>
    </div>
  );
}
