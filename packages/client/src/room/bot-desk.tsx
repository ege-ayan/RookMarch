import { OrderType, type RoomOrder } from "@rookmarch/shared/protocol/room-messages";
import { DIFFICULTIES, Difficulty, type Side } from "@rookmarch/shared/room-plan";
import type { Team } from "@rookmarch/shared/team";
import type { ComponentChildren, JSX } from "preact";
import { useState } from "preact/hooks";

import { BotRow } from "./bot-row.tsx";
import { DIFFICULTY_CLASSES, DIFFICULTY_NAMES } from "./plan-names.ts";
import type { PlannedBot } from "./team-panel.tsx";

type BotDeskProps = {
  side: Side;
  team: Team;
  bots: readonly PlannedBot[];
  /** How many more the side has room for. */
  free: number;
  order: (order: RoomOrder) => void;
};

/** Where the host says how many bots a side has, and how good they are: all of them alike, or each on its own. */
export function BotDesk({ side, team, bots, free, order }: BotDeskProps): JSX.Element {
  const [wanted, setWanted] = useState<Difficulty>(Difficulty.regular);
  const [isOpen, setIsOpen] = useState(false);
  const shared = sharedDifficulty(bots);
  const current = bots.length === 0 ? wanted : shared;
  const add = (howMany: number): void => {
    for (let added = 0; added < howMany; added += 1) {
      order({ order: OrderType.addBot, bot: { side, trade: null, difficulty: current ?? wanted } });
    }
  };
  const remove = (leaving: readonly PlannedBot[]): void => {
    for (const { id } of leaving) {
      order({ order: OrderType.remove, id });
    }
  };
  return (
    <div class="bot-desk">
      <div class="count">
        <span>Bots</span>
        <DeskButton
          name="Clear bots"
          isDisabled={bots.length === 0}
          onClick={() => {
            remove(bots);
          }}
        >
          None
        </DeskButton>
        <DeskButton
          name="Take out a bot"
          isDisabled={bots.length === 0}
          onClick={() => {
            remove(bots.slice(-1));
          }}
        >
          −
        </DeskButton>
        <output aria-label="Number of bots">{bots.length}</output>
        <DeskButton
          name="Add a bot"
          isDisabled={free === 0}
          onClick={() => {
            add(1);
          }}
        >
          +
        </DeskButton>
        <DeskButton
          name="Fill up"
          isDisabled={free === 0}
          onClick={() => {
            add(free);
          }}
        >
          Full
        </DeskButton>
      </div>
      <fieldset class="difficulty" aria-label="Difficulty of the bots">
        {DIFFICULTIES.map((difficulty) => (
          <button
            key={difficulty}
            type="button"
            class={DIFFICULTY_CLASSES[difficulty]}
            aria-pressed={difficulty === current}
            onClick={() => {
              setWanted(difficulty);
              for (const bot of bots.filter((one) => one.difficulty !== difficulty)) {
                order({ order: OrderType.changeBot, id: bot.id, bot: { difficulty } });
              }
            }}
          >
            {DIFFICULTY_NAMES[difficulty]}
          </button>
        ))}
      </fieldset>
      {bots.length > 0 && (
        <button
          type="button"
          class="each"
          aria-expanded={isOpen}
          onClick={() => {
            setIsOpen(!isOpen);
          }}
        >
          Set up each bot{shared === null && ", as they are mixed"}
        </button>
      )}
      {isOpen && bots.length > 0 && (
        <ul class="bots">
          {bots.map((bot) => (
            <BotRow
              key={bot.id}
              bot={bot}
              team={team}
              onChange={(change) => {
                order({ order: OrderType.changeBot, id: bot.id, bot: change });
              }}
              onRemove={() => {
                remove([bot]);
              }}
            />
          ))}
        </ul>
      )}
    </div>
  );
}

type DeskButtonProps = { name: string; isDisabled: boolean; onClick: () => void; children: ComponentChildren };

function DeskButton({ name, isDisabled, onClick, children }: DeskButtonProps): JSX.Element {
  return (
    <button type="button" aria-label={name} title={name} disabled={isDisabled} onClick={onClick}>
      {children}
    </button>
  );
}

/** How many bots there are, for whoever may not change that. */
export function BotSummary({ count, bots }: { count: number; bots: readonly PlannedBot[] }): JSX.Element {
  const shared = sharedDifficulty(bots);
  return (
    <p class="bot-summary">
      <span>{count === 1 ? "1 bot" : `${count} bots`}</span>
      {shared !== null && <span class={DIFFICULTY_CLASSES[shared]}>{DIFFICULTY_NAMES[shared]}</span>}
      {shared === null && bots.length > 0 && <span>Mixed</span>}
    </p>
  );
}

/** Null when they differ, and for none at all. */
function sharedDifficulty(bots: readonly PlannedBot[]): Difficulty | null {
  const [first, ...others] = bots;
  return first !== undefined && others.every(({ difficulty }) => difficulty === first.difficulty)
    ? first.difficulty
    : null;
}
