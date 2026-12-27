import type { JSX } from "preact";

import type { Trait } from "./traits.ts";

/** What something can do, with a bar for all that can be compared. */
export function TraitList({ traits }: { traits: readonly Trait[] }): JSX.Element {
  return (
    <dl class="traits">
      {traits.map(({ label, value, share }) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
          {share !== null && (
            <span class="bar" aria-hidden="true">
              <span style={{ width: `${Math.round(share * 100)}%` }} />
            </span>
          )}
        </div>
      ))}
    </dl>
  );
}
