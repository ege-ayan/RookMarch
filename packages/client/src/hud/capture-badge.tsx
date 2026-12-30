import type { StrongholdKind } from "@rookmarch/shared/strongholds";
import type { JSX } from "preact";

import { Icon } from "../icons/icon.tsx";
import type { Capture } from "./hud-news.ts";
import { STRONGHOLDS } from "./stronghold-looks.ts";

/** What the player's side has just taken or lost, and what that means for them. */
export function CaptureBadge({ capture: { name, stronghold, isOurs } }: { capture: Capture }): JSX.Element {
  return (
    <output class={isOurs ? "capture ours" : "capture theirs"}>
      <span class="shield">
        <span>{stronghold === null ? name : <Icon outline={STRONGHOLDS[stronghold].icon} name="" />}</span>
      </span>
      <strong>{headline(name, stronghold, isOurs)}</strong>
      <small>{meaning(stronghold, isOurs)}</small>
    </output>
  );
}

function headline(name: string, stronghold: StrongholdKind | null, isOurs: boolean): string {
  return `${stronghold === null ? `Zone ${name}` : name} ${isOurs ? "captured" : "lost"}`;
}

function meaning(stronghold: StrongholdKind | null, isOurs: boolean): string {
  if (stronghold === null) {
    return isOurs ? "It earns points for your side now" : "It earns points for them now";
  }
  const { effect } = STRONGHOLDS[stronghold];
  return isOurs ? effect : `No more of this: ${effect.charAt(0).toLowerCase()}${effect.slice(1)}`;
}
