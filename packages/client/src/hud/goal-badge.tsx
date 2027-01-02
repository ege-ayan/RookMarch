import type { JSX } from "preact";

import { Icon } from "../icons/icon.tsx";
import { BOMB } from "../icons/pixel-icons.ts";
import type { Goal } from "./hud-news.ts";

/** Who has just scored, in the look of what a side has taken or lost. */
export function GoalBadge({ goal: { scorer, isOwnGoal, isOurs } }: { goal: Goal }): JSX.Element {
  const name = scorer?.isSelf === true ? "You" : (scorer?.name ?? "Nobody");
  return (
    <output class={isOurs ? "capture ours" : "capture theirs"}>
      <span class="shield">
        <span>
          <Icon outline={BOMB} name="" />
        </span>
      </span>
      <strong>{isOurs ? "Goal!" : "They scored"}</strong>
      <small>{isOwnGoal ? `${name}, into the wrong goal` : name}</small>
    </output>
  );
}
