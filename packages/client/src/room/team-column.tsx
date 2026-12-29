import { OrderType, type PlanNews, type RoomOrder } from "@rookmarch/shared/protocol/room-messages";
import type { RosterEntry } from "@rookmarch/shared/protocol/server-message";
import { type BotPlan, DIFFICULTIES, Difficulty, type RoomMember, type Side } from "@rookmarch/shared/room-plan";
import { Mode } from "@rookmarch/shared/rules";
import type { Team } from "@rookmarch/shared/team";
import type { ComponentChildren, JSX } from "preact";
import { useState } from "preact/hooks";

import { TEAM_CLASSES, TEAM_NAMES } from "../hud/team-names.ts";
import { TRADE_NAMES } from "../hud/weapon-names.ts";
import { EmblemIcon } from "../icons/icon.tsx";
import { BotRow } from "./bot-row.tsx";
import { DIFFICULTY_NAMES } from "./plan-names.ts";

type TeamColumnProps = {
  side: Side;
  team: Team;
  /** How many the team has room for. */
  places: number;
  plan: PlanNews;
  /** Whoever plays now, null before a match. */
  players: readonly RosterEntry[] | null;
  order: (order: RoomOrder) => void;
};

/** Everybody on one side, and what can be done about them. */
export function TeamColumn({ side, team, places, plan, players, order }: TeamColumnProps): JSX.Element {
  const members = plan.members.filter((member) => member.side === side);
  const people = members.filter(({ name }) => name !== null);
  const self = plan.members.find(({ id }) => id === plan.selfId);
  const isHost = plan.hostId === plan.selfId;
  const roster = isHost ? null : (players?.filter((player) => player.team === team) ?? null);
  const count = roster?.length ?? members.length;
  // Everybody has the same in a night.
  const hasLoadouts = plan.settings.mode !== Mode.night;
  const others = plan.members.filter(({ name, side: where }) => name !== null && where !== side);
  // Strangers may not leave the smaller team.
  const canJoin =
    self?.side !== side && people.length < places && (plan.hostId !== null || people.length < others.length);
  return (
    <section class="team" aria-label={TEAM_NAMES[team]}>
      <header>
        <h2 class={TEAM_CLASSES[team]}>
          <EmblemIcon team={team} /> {TEAM_NAMES[team]}
        </h2>
        <span>
          {count}/{places}
        </span>
        {canJoin && (
          <button
            type="button"
            onClick={() => {
              order({ order: OrderType.move, side });
            }}
          >
            Join this side
          </button>
        )}
      </header>
      <ul>
        {roster?.map((player) => <PlayerRow key={player.id} player={player} hasLoadouts={hasLoadouts} />) ??
          members.map((member) => (
            <MemberRow key={member.id} member={member} plan={plan} order={order} hasLoadouts={hasLoadouts} />
          ))}
      </ul>
      {count < places && <p class="free">{count + 1 === places ? "1 place free" : `${places - count} places free`}</p>}
      {isHost && places > people.length && (
        <BotDesk
          free={places - members.length}
          onAdd={(difficulty, howMany) => {
            for (let added = 0; added < howMany; added += 1) {
              order({ order: OrderType.addBot, bot: { side, trade: null, difficulty } });
            }
          }}
          onClear={() => {
            for (const { id, name } of members) {
              if (name === null) {
                order({ order: OrderType.remove, id });
              }
            }
          }}
        />
      )}
    </section>
  );
}

type PlayerRowProps = { player: RosterEntry; hasLoadouts: boolean };

function PlayerRow({ player: { name, trade, isBot }, hasLoadouts }: PlayerRowProps): JSX.Element {
  return (
    <li class={isBot ? "bot" : "person"}>
      <span class="name">{name}</span>
      {hasLoadouts && <small>{TRADE_NAMES[trade]}</small>}
      {isBot && <small>Bot</small>}
    </li>
  );
}

type MemberRowProps = { member: RoomMember; plan: PlanNews; order: (order: RoomOrder) => void; hasLoadouts: boolean };

function MemberRow({ member, plan, order, hasLoadouts }: MemberRowProps): JSX.Element {
  const { id } = member;
  const isHost = plan.hostId === plan.selfId;
  const remove = (): void => {
    order({ order: OrderType.remove, id });
  };
  if (member.name === null) {
    const { side, trade, difficulty } = member;
    const apply = (bot: Partial<BotPlan>): void => {
      order({ order: OrderType.changeBot, id, bot });
    };
    return (
      <BotRow bot={{ side, trade, difficulty }} change={isHost ? { apply, remove } : null} hasLoadouts={hasLoadouts} />
    );
  }
  return (
    <li class={id === plan.selfId ? "person self" : "person"}>
      <span class="name">{member.name}</span>
      {hasLoadouts && <small>{TRADE_NAMES[member.trade]}</small>}
      {id === plan.hostId && <small class="host">Host</small>}
      {isHost && id !== plan.selfId && (
        <button type="button" class="remove" aria-label={`Send ${member.name} away`} onClick={remove}>
          ×
        </button>
      )}
    </li>
  );
}

type BotDeskProps = {
  free: number;
  onAdd: (difficulty: Difficulty, howMany: number) => void;
  onClear: () => void;
};

/** Where the host adds bots to a side, one by one or all at once. */
function BotDesk({ free, onAdd, onClear }: BotDeskProps): JSX.Element {
  const [difficulty, setDifficulty] = useState<Difficulty>(Difficulty.regular);
  return (
    <footer>
      <select
        aria-label="Difficulty of new bots"
        value={DIFFICULTY_NAMES[difficulty]}
        onChange={(event) => {
          const wanted = event.currentTarget.value;
          setDifficulty(DIFFICULTIES.find((one) => DIFFICULTY_NAMES[one] === wanted) ?? difficulty);
        }}
      >
        {DIFFICULTIES.map((one) => (
          <option key={one}>{DIFFICULTY_NAMES[one]}</option>
        ))}
      </select>
      <DeskButton
        isDisabled={free === 0}
        onClick={() => {
          onAdd(difficulty, 1);
        }}
      >
        Add a bot
      </DeskButton>
      <DeskButton
        isDisabled={free === 0}
        onClick={() => {
          onAdd(difficulty, free);
        }}
      >
        Fill up
      </DeskButton>
      <DeskButton isDisabled={false} onClick={onClear}>
        Clear bots
      </DeskButton>
    </footer>
  );
}

type DeskButtonProps = { isDisabled: boolean; onClick: () => void; children: ComponentChildren };

function DeskButton({ isDisabled, onClick, children }: DeskButtonProps): JSX.Element {
  return (
    <button type="button" disabled={isDisabled} onClick={onClick}>
      {children}
    </button>
  );
}
