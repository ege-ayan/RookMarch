import { TRADES } from "@rookmarch/shared/combat/loadouts";
import { type BotPlan, DIFFICULTIES } from "@rookmarch/shared/room-plan";
import type { JSX } from "preact";

import { TRADE_NAMES } from "../hud/weapon-names.ts";
import { DIFFICULTY_CLASSES, DIFFICULTY_NAMES } from "./plan-names.ts";

const ANY_TRADE = "Any loadout";

type BotRowProps = {
  bot: BotPlan;
  /** Null for whoever may not change it. */
  change: { apply: (change: Partial<BotPlan>) => void; remove: () => void } | null;
  hasLoadouts: boolean;
};

/** A bot in the list of a team, and for the host what to make of it. */
export function BotRow({ bot, change, hasLoadouts }: BotRowProps): JSX.Element {
  const { trade, difficulty } = bot;
  if (change === null) {
    return (
      <li class="bot">
        <span class="name">Bot</span>
        {hasLoadouts && <small>{trade === null ? ANY_TRADE : TRADE_NAMES[trade]}</small>}
        <small class={DIFFICULTY_CLASSES[difficulty]}>{DIFFICULTY_NAMES[difficulty]}</small>
      </li>
    );
  }
  return (
    <li class="bot">
      <span class="name">Bot</span>
      {hasLoadouts && (
        <select
          aria-label="Loadout of the bot"
          value={trade === null ? "" : TRADE_NAMES[trade]}
          onChange={(event) => {
            const wanted = event.currentTarget.value;
            change.apply({ trade: TRADES.find((one) => TRADE_NAMES[one] === wanted) ?? null });
          }}
        >
          <option value="">{ANY_TRADE}</option>
          {TRADES.map((one) => (
            <option key={one}>{TRADE_NAMES[one]}</option>
          ))}
        </select>
      )}
      <select
        aria-label="Difficulty of the bot"
        class={DIFFICULTY_CLASSES[difficulty]}
        value={DIFFICULTY_NAMES[difficulty]}
        onChange={(event) => {
          const wanted = event.currentTarget.value;
          change.apply({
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
