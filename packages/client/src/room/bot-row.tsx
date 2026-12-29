import { PRESETS, TRADES, type Trade } from "@rookmarch/shared/combat/loadouts";
import type { BotPlan } from "@rookmarch/shared/room-plan";
import { Team } from "@rookmarch/shared/team";
import type { JSX } from "preact";

import { TRADE_NAMES } from "../hud/weapon-names.ts";
import { type ChoiceGroup, ungrouped } from "../picker/choices.ts";
import { Picker } from "../picker/picker.tsx";
import { weaponPicture } from "../pictures/pictures.ts";
import { DIFFICULTY_CLASSES, DIFFICULTY_NAMES } from "./plan-names.ts";
import { DIFFICULTY_CHOICES } from "./rule-choices.ts";

const ANY_TRADE = "Any loadout";

/** With the weapon that each side gives them. Null takes whatever the team lacks. */
const TRADE_CHOICES: Readonly<Record<Team, readonly ChoiceGroup<Trade | null>[]>> = {
  [Team.allies]: tradeChoices(Team.allies),
  [Team.axis]: tradeChoices(Team.axis),
  [Team.comintern]: tradeChoices(Team.comintern),
};

type BotRowProps = {
  bot: BotPlan;
  team: Team;
  /** Null for whoever may not change it. */
  change: { apply: (change: Partial<BotPlan>) => void; remove: () => void } | null;
  hasLoadouts: boolean;
};

/** A bot in the list of a team, and for the host what to make of it. */
export function BotRow({ bot, team, change, hasLoadouts }: BotRowProps): JSX.Element {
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
        <Picker
          label="Loadout of the bot"
          value={trade}
          groups={TRADE_CHOICES[team]}
          onChange={(wanted) => {
            change.apply({ trade: wanted });
          }}
        />
      )}
      <Picker
        label="Difficulty of the bot"
        value={difficulty}
        groups={DIFFICULTY_CHOICES}
        onChange={(wanted) => {
          change.apply({ difficulty: wanted });
        }}
      />
      <button type="button" class="remove" aria-label="Take out the bot" onClick={change.remove}>
        ×
      </button>
    </li>
  );
}

function tradeChoices(team: Team): readonly ChoiceGroup<Trade | null>[] {
  const trades = TRADES.map((trade) => ({
    value: trade,
    name: TRADE_NAMES[trade],
    pictures: [weaponPicture(PRESETS[trade][team].primary)],
  }));
  return ungrouped<Trade | null>([{ value: null, name: ANY_TRADE }, ...trades]);
}
