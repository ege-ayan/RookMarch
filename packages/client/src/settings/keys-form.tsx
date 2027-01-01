import type { JSX } from "preact";
import { useLayoutEffect, useState } from "preact/hooks";

import {
  ACTIONS,
  Action,
  buttonCode,
  isBindable,
  type KeyBindings,
  keyName,
  rebound,
  USUAL_KEYS,
} from "../controls/key-bindings.ts";

const DOES: Readonly<Record<Action, string>> = {
  [Action.forward]: "Forward, or fly faster",
  [Action.back]: "Back, or fly slower",
  [Action.left]: "Left",
  [Action.right]: "Right",
  [Action.sprint]: "Sprint. Nobody can fire on the run",
  [Action.jump]: "Jump, drop a bomb, or climb while you sprint",
  [Action.crouch]: "Crouch, or dive while you swim",
  [Action.prone]: "Lie down, and get up again",
  [Action.leanLeft]: "Lean to the left",
  [Action.leanRight]: "Lean to the right",
  [Action.fire]: "Fire",
  [Action.aim]: "Aim",
  [Action.reload]: "Reload",
  [Action.melee]: "Use your blade, or look out of the cockpit",
  [Action.utility]: "Your utility: throw, set down, or hold to repair",
  [Action.use]: "Get in or out, bail out, or take a weapon",
  [Action.pointOut]: "Point something out to your team",
  [Action.map]: "The whole map",
  [Action.scores]: "Scoreboard",
  [Action.light]: "Your torch or your headlamps, at night",
};

/** Those that always mean the same. */
const FIXED: readonly (readonly [keys: string, does: string])[] = [
  ["1 2 3", "Primary, secondary and blade, or seats"],
  ["Esc", "Pause, and back into the game"],
  ["F3", "Statistics"],
];

const LEFT_BUTTON = 0;
/** Takes back the question for a key. */
const ESCAPE = "Escape";

type KeysFormProps = { keys: KeyBindings; onChange: (keys: KeyBindings) => void };

/** What every key does. Whoever clicks on one can press another to take its place. */
export function KeysForm({ keys, onChange }: KeysFormProps): JSX.Element {
  const [asked, setAsked] = useState<Action | null>(null);
  const [refused, setRefused] = useState<string | null>(null);

  // With the very picture that asks for a key, as some people are faster than the next one.
  useLayoutEffect(() => {
    if (asked === null) {
      return;
    }
    const answer = (event: Event, code: string): void => {
      event.preventDefault();
      event.stopImmediatePropagation();
      const isBound = isBindable(code);
      if (isBound) {
        onChange(rebound(keys, asked, code));
      }
      setRefused(isBound || code === ESCAPE ? null : keyName(code));
      setAsked(null);
    };
    const listening = new AbortController();
    const how = { signal: listening.signal, capture: true };
    window.addEventListener(
      "keydown",
      (event) => {
        answer(event, event.code);
      },
      how,
    );
    window.addEventListener(
      "mousedown",
      (event) => {
        // The left one is not over before its click, which would press whatever is under it.
        if (event.button !== LEFT_BUTTON) {
          answer(event, buttonCode(event.button));
        }
      },
      how,
    );
    window.addEventListener(
      "click",
      (event) => {
        answer(event, buttonCode(LEFT_BUTTON));
      },
      how,
    );
    return () => {
      listening.abort();
    };
  }, [asked, keys, onChange]);

  return (
    <section class="keys" aria-label="Keys">
      <ul>
        {ACTIONS.map((action) => (
          <li key={action}>
            <button
              type="button"
              aria-label={`${DOES[action]}: ${keyName(keys[action])}`}
              aria-pressed={asked === action}
              onClick={() => {
                setRefused(null);
                setAsked(action);
              }}
            >
              {asked === action ? "Press a key" : keyName(keys[action])}
            </button>
            <span>{DOES[action]}</span>
          </li>
        ))}
        {FIXED.map(([names, does]) => (
          <li key={names}>
            <kbd>{names}</kbd>
            <span>{does}</span>
          </li>
        ))}
      </ul>
      <footer>
        <p role="status">
          {refused === null
            ? "Click on a key to change it. Two that change places swap what they do."
            : `${refused} belongs to the browser or the game. Take another one.`}
        </p>
        <button
          type="button"
          onClick={() => {
            onChange(USUAL_KEYS);
          }}
        >
          Usual keys
        </button>
      </footer>
    </section>
  );
}
