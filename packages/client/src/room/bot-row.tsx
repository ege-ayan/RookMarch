import { PRESETS, TRADES, type Trade } from "@rookmarch/shared/combat/loadouts";
import type { BotPlan } from "@rookmarch/shared/room-plan";
import { Team } from "@rookmarch/shared/team";
import type { JSX } from "preact";

import { TRADE_NAMES } from "../hud/weapon-names.ts";
import { type ChoiceGroup, ungrouped } from "../picker/choices.ts";
import { Picker } from "../picker/picker.tsx";
import { weaponPicture } from "../pictures/pictures.ts";
import { DIFFICULTY_CHOICES } from "./rule-choices.ts";

const ANY_TRADE = "Any loadout";

/** With the weapon that each side gives them. Null takes whatever the team lacks. */
const TRADE_CHOICES: Readonly<Record<Team, readonly ChoiceGroup<Trade | null>[]>> = {
  [Team.allies]: tradeChoices(Team.allies),
  [Team.axis]: tradeChoices(Team.axis),
  [Team.comintern]: tradeChoices(Team.comintern),
};

type BotRowProps = {
  bot: Pick<BotPlan, "trade" | "difficulty">;
  team: Team;
  /** In some games nobody chooses what to carry. */
  hasLoadouts: boolean;
  onChange: (change: Partial<BotPlan>) => void;
  onRemove: () => void;
};

/** One bot, and what the host makes of it. */
export function BotRow({
  bot: { trade, difficulty },
  team,
  hasLoadouts,
  onChange,
  onRemove,
}: BotRowProps): JSX.Element {
  return (
    <li>
      {hasLoadouts && (
        <Picker
          label="Loadout of the bot"
          value={trade}
          groups={TRADE_CHOICES[team]}
          onChange={(wanted) => {
            onChange({ trade: wanted });
          }}
        />
      )}
      <Picker
        label="Difficulty of the bot"
        value={difficulty}
        groups={DIFFICULTY_CHOICES}
        onChange={(wanted) => {
          onChange({ difficulty: wanted });
        }}
      />
      <button type="button" class="remove" aria-label="Take out the bot" onClick={onRemove}>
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
