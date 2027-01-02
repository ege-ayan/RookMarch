import { OrderType, type RoomOrder } from "@rookmarch/shared/protocol/room-messages";
import { DIFFICULTIES, type Side } from "@rookmarch/shared/room-plan";
import type { Team } from "@rookmarch/shared/team";
import type { ComponentChildren, JSX } from "preact";
import { useState } from "preact/hooks";

import { commonDifficulty, NO_REQUEST, sharedDifficulty } from "./bot-difficulty.ts";
import { BotRow } from "./bot-row.tsx";
import { DIFFICULTY_CLASSES, DIFFICULTY_NAMES } from "./plan-names.ts";
import type { PlannedBot } from "./team-panel.tsx";

type BotDeskProps = {
  side: Side;
  team: Team;
  bots: readonly PlannedBot[];
  /** How many more the side has room for. */
  free: number;
  hasLoadouts: boolean;
  order: (order: RoomOrder) => void;
};

/** Where the host says how many bots a side has, and how good they are: all of them alike, or each on its own. */
export function BotDesk({ side, team, bots, free, hasLoadouts, order }: BotDeskProps): JSX.Element {
  const [request, setRequest] = useState(NO_REQUEST);
  const [isOpen, setIsOpen] = useState(false);
  const current = commonDifficulty(bots, request);
  const add = (howMany: number): void => {
    for (let added = 0; added < howMany; added += 1) {
      order({ order: OrderType.addBot, bot: { side, trade: null, difficulty: current ?? request.difficulty } });
    }
  };
  const last = bots.at(-1);
  return (
    <div class="bot-desk">
      <div class="count">
        <span>Bots</span>
        <DeskButton
          name="Clear bots"
          isDisabled={bots.length === 0}
          onClick={() => {
            order({ order: OrderType.clearBots, side });
          }}
        >
          None
        </DeskButton>
        <DeskButton
          name="Take out a bot"
          isDisabled={last === undefined}
          onClick={() => {
            if (last !== undefined) {
              order({ order: OrderType.remove, id: last.id });
            }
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
              setRequest({ difficulty, ids: bots.map(({ id }) => id) });
              // To those who are like that already as well, as an earlier request may still be on its way.
              for (const { id } of bots) {
                order({ order: OrderType.changeBot, id, bot: { difficulty } });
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
          Set up each bot{current === null && ", as they are mixed"}
        </button>
      )}
      {isOpen && bots.length > 0 && (
        <ul class="bots">
          {bots.map((bot) => (
            <BotRow
              key={bot.id}
              bot={bot}
              team={team}
              hasLoadouts={hasLoadouts}
              onChange={(change) => {
                setRequest({ ...request, ids: [] });
                order({ order: OrderType.changeBot, id: bot.id, bot: change });
              }}
              onRemove={() => {
                order({ order: OrderType.remove, id: bot.id });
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
