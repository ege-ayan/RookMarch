import type { ComponentChildren, JSX } from "preact";

import { Action } from "../controls/key-bindings.ts";
import { useKeyNames } from "../controls/key-names.ts";
import type { HudPrompt } from "./hud-prompt.ts";

type PromptProps = {
  /** Whether the key has to be held. */
  isHeld?: boolean;
  prompt: HudPrompt;
  /** What there is to say below. */
  children?: ComponentChildren;
};

/** Below the crosshair, where the player looks anyway. */
export function Prompt({ isHeld = false, prompt: { before, name, after }, children }: PromptProps): JSX.Element {
  const key = useKeyNames()(Action.use);
  return (
    <p class="prompt">
      <kbd>{isHeld ? `Hold ${key}` : key}</kbd> {before} <strong>{name}</strong> {after} {children}
    </p>
  );
}
