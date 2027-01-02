import { PRESETS } from "@rookmarch/shared/combat/loadouts";
import { OrderType, type PlanNews, type RoomOrder } from "@rookmarch/shared/protocol/room-messages";
import type { RosterEntry } from "@rookmarch/shared/protocol/server-message";
import { type RoomMember, type Side, votesNeeded } from "@rookmarch/shared/room-plan";
import { isAgainstTheDead, Mode, SIDE_FOR } from "@rookmarch/shared/rules";
import type { Team } from "@rookmarch/shared/team";
import type { JSX } from "preact";

import { TEAM_CLASSES, TEAM_NAMES } from "../hud/team-names.ts";
import { TRADE_NAMES } from "../hud/weapon-names.ts";
import { EmblemIcon, Icon } from "../icons/icon.tsx";
import { weaponOutline } from "../icons/weapon-outlines.ts";
import { BotDesk, BotSummary } from "./bot-desk.tsx";
import { currentTrade } from "./current-trade.ts";
import { InviteButton } from "./invite-button.tsx";

type Person = Extract<RoomMember, { name: string }>;
export type PlannedBot = Extract<RoomMember, { name: null }>;

type TeamPanelProps = {
  code: string;
  side: Side;
  team: Team;
  plan: PlanNews;
  /** Whoever plays now, null before a match. */
  players: readonly RosterEntry[] | null;
  order: (order: RoomOrder) => void;
};

/** With more people than this, their rows get lower so that a full team fits. */
const MOST_IN_TALL_ROWS = 6;

/** Everybody on one side, and what can be done about them. */
export function TeamPanel({ code, side, team, plan, players, order }: TeamPanelProps): JSX.Element {
  const { mode } = plan.settings;
  const places = SIDE_FOR[mode];
  const everybody = plan.members.filter(isPerson);
  const people = everybody.filter((member) => member.side === side);
  const planned = plan.members.filter(isBot).filter((member) => member.side === side);
  // Where nobody has planned a match, the server fills it with bots that no plan tells of.
  const bots = players?.filter((player) => player.isBot && player.team === team).length ?? planned.length;
  const isHost = plan.hostId === plan.selfId;
  const isOwn = everybody.find(({ id }) => id === plan.selfId)?.side === side;
  // Strangers may not leave the smaller team.
  const canJoin =
    !isOwn && people.length < places && (plan.hostId !== null || people.length < everybody.length - people.length);
  return (
    <section class={`team ${TEAM_CLASSES[team]}`} aria-label={TEAM_NAMES[team]}>
      <header>
        <h2>
          <EmblemIcon team={team} /> {TEAM_NAMES[team]}
        </h2>
        <span>
          {people.length + bots} of {places}
        </span>
      </header>
      <Places people={people.length} bots={bots} places={places} />
      <ul class={people.length > MOST_IN_TALL_ROWS ? "people tight" : "people"}>
        {people.map((person) => (
          <PersonRow key={person.id} person={person} team={team} plan={plan} players={players} order={order} />
        ))}
      </ul>
      {isOwn && people.length < places && <InviteButton code={code} label="+ Invite a friend" />}
      {canJoin && (
        <button
          type="button"
          class="offer"
          onClick={() => {
            order({ order: OrderType.move, side });
          }}
        >
          + Join this side
        </button>
      )}
      {!isAgainstTheDead(mode) &&
        people.length < places &&
        (isHost ? (
          <BotDesk
            side={side}
            team={team}
            bots={planned}
            free={places - people.length - planned.length}
            hasLoadouts={mode !== Mode.football}
            order={order}
          />
        ) : (
          bots > 0 && <BotSummary count={bots} bots={planned} />
        ))}
    </section>
  );
}

function isPerson(member: RoomMember): member is Person {
  return member.name !== null;
}

function isBot(member: RoomMember): member is PlannedBot {
  return member.name === null;
}

/** One mark for each place in a team: people first, then bots, then nobody. */
function Places({ people, bots, places }: { people: number; bots: number; places: number }): JSX.Element {
  return (
    <div class="places" aria-hidden="true">
      {Array.from({ length: places }, (_, place) => (
        <i key={place} class={placeClass(place, people, bots)} />
      ))}
    </div>
  );
}

function placeClass(place: number, people: number, bots: number): string | undefined {
  if (place < people) {
    return "person";
  }
  return place < people + bots ? "bot" : undefined;
}

type PersonRowProps = { person: Person } & Pick<TeamPanelProps, "team" | "plan" | "players" | "order">;

function PersonRow({ person, team, plan, players, order }: PersonRowProps): JSX.Element {
  const { id, name } = person;
  const trade = currentTrade(person, players);
  const isSelf = id === plan.selfId;
  const isHost = plan.hostId === plan.selfId;
  return (
    <li class={isSelf ? "self" : undefined}>
      <span class="name">{isSelf ? "You" : name}</span>
      {id === plan.hostId && <small class="host">Host</small>}
      {/* In football everybody has the same. */}
      {plan.settings.mode !== Mode.football && (
        <>
          <small class="trade">{TRADE_NAMES[trade]}</small>
          <Icon outline={weaponOutline(PRESETS[trade][team].primary)} name="" />
        </>
      )}
      {plan.hostId === null && plan.isPlaying && <VoteButton person={person} plan={plan} order={order} />}
      {isHost && !isSelf && (
        <button
          type="button"
          class="remove"
          aria-label={`Send ${name} away`}
          onClick={() => {
            order({ order: OrderType.remove, id });
          }}
        >
          ×
        </button>
      )}
    </li>
  );
}

type VoteButtonProps = { person: Person; plan: PlanNews; order: (order: RoomOrder) => void };

/** For strangers among themselves, who have no host to send somebody away. */
function VoteButton({ person, plan: { members, selfId, votedId }, order }: VoteButtonProps): JSX.Element | null {
  const { id, name, votes } = person;
  const people = members.filter(isPerson).length;
  const needed = votesNeeded(people);
  if (id === selfId || needed > people - 1) {
    return null;
  }
  const isWanted = votedId === id;
  return (
    <button
      type="button"
      class="vote"
      aria-pressed={isWanted}
      aria-label={`Vote ${name} out`}
      title={`${needed} votes send ${name} out of this room`}
      onClick={() => {
        order({ order: OrderType.vote, id: isWanted ? null : id });
      }}
    >
      {votes > 0 ? `Vote out ${votes}/${needed}` : "Vote out"}
    </button>
  );
}
