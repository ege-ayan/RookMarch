import { KITS } from "@rookmarch/shared/combat/kits";
import { type BotPlan, DIFFICULTIES } from "@rookmarch/shared/room-plan";
import type { JSX } from "preact";

import { KIT_NAMES } from "../hud/weapon-names.ts";
import { DIFFICULTY_CLASSES, DIFFICULTY_NAMES } from "./plan-names.ts";

const ANY_CLASS = "Any class";

type BotRowProps = {
  bot: BotPlan;
  /** Null for whoever may not change it. */
  change: { apply: (bot: BotPlan) => void; remove: () => void } | null;
};

/** A bot in the list of a team, and for the host what to make of it. */
export function BotRow({ bot, change }: BotRowProps): JSX.Element {
  const { kit, difficulty } = bot;
  if (change === null) {
    return (
      <li class="bot">
        <span class="name">Bot</span>
        <small>{kit === null ? ANY_CLASS : KIT_NAMES[kit]}</small>
        <small class={DIFFICULTY_CLASSES[difficulty]}>{DIFFICULTY_NAMES[difficulty]}</small>
      </li>
    );
  }
  return (
    <li class="bot">
      <span class="name">Bot</span>
      <select
        aria-label="Class of the bot"
        value={kit === null ? "" : KIT_NAMES[kit]}
        onChange={(event) => {
          const wanted = event.currentTarget.value;
          change.apply({ ...bot, kit: KITS.find((one) => KIT_NAMES[one] === wanted) ?? null });
        }}
      >
        <option value="">{ANY_CLASS}</option>
        {KITS.map((one) => (
          <option key={one}>{KIT_NAMES[one]}</option>
        ))}
      </select>
      <select
        aria-label="Difficulty of the bot"
        class={DIFFICULTY_CLASSES[difficulty]}
        value={DIFFICULTY_NAMES[difficulty]}
        onChange={(event) => {
          const wanted = event.currentTarget.value;
          change.apply({
            ...bot,
            difficulty: DIFFICULTIES.find((one) => DIFFICULTY_NAMES[one] === wanted) ?? difficulty,
          });
        }}
      >
        {DIFFICULTIES.map((one) => (
          <option key={one}>{DIFFICULTY_NAMES[one]}</option>
        ))}
      </select>
      <button type="button" class="remove" aria-label="Take out the bot" onClick={change.remove}>
        ×
      </button>
    </li>
  );
}
