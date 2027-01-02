import { mapOf } from "@rookmarch/shared/maps/maps";
import { teamsOf } from "@rookmarch/shared/maps/stage";
import { OrderType, type PlanNews, type RoomOrder } from "@rookmarch/shared/protocol/room-messages";
import { Side } from "@rookmarch/shared/room-plan";
import { isAgainstTheDead, Mode, ROOM_FOR } from "@rookmarch/shared/rules";
import type { JSX } from "preact";

import type { RoomState } from "../play/match.ts";
import type { Settings } from "../settings/settings.ts";
import { DeadPanel } from "./dead-panel.tsx";
import { FootballStage } from "./football-stage.tsx";
import { InviteButton } from "./invite-button.tsx";
import { RoomStage } from "./room-stage.tsx";
import { RulesForm } from "./rules-form.tsx";
import { TeamPanel } from "./team-panel.tsx";

type RoomScreenProps = {
  code: string;
  room: RoomState;
  settings: Settings;
  order: (order: RoomOrder) => void;
  onSettingsChange: (settings: Settings) => void;
  onStart: () => void;
  onOpenSettings: () => void;
  onLeave: () => void;
};

/** Where a match is prepared: who plays on which side, as what, and by which rules. */
export function RoomScreen(props: RoomScreenProps): JSX.Element {
  const { code, room, settings, order } = props;
  const { plan, latency } = room;
  const { mode } = plan.settings;
  const teams = teamsOf(mapOf(plan.firstMap));
  const isHost = plan.hostId === plan.selfId;
  const own = teams[plan.members.find(({ id }) => id === plan.selfId)?.side ?? Side.west];
  const panel = (side: Side): JSX.Element => (
    <TeamPanel key={side} code={code} side={side} team={teams[side]} plan={plan} players={null} order={order} />
  );
  return (
    <main class={isAgainstTheDead(mode) ? "room by-night" : "room"}>
      <header class="room-bar">
        <h1>Lobby</h1>
        <p>
          Friends join with <output aria-label="Room code">{code}</output>
        </p>
        <InviteButton code={code} label="Copy invite link" />
        <span class="latency">{latency === null ? "Measuring ping" : `Ping ${latency} ms`}</span>
        <button type="button" onClick={props.onOpenSettings}>
          Settings
        </button>
        <button type="button" onClick={props.onLeave}>
          Leave
        </button>
      </header>
      {panel(Side.west)}
      {mode === Mode.football ? (
        <FootballStage team={own} />
      ) : (
        <RoomStage team={own} settings={settings} onChange={props.onSettingsChange} />
      )}
      {isAgainstTheDead(mode) ? <DeadPanel /> : panel(Side.east)}
      <footer>
        <RulesForm
          settings={plan.settings}
          firstMap={plan.firstMap}
          isDisabled={!isHost}
          onChange={(change) => {
            order({ order: OrderType.settle, settings: change });
          }}
        />
        {isHost ? (
          <button type="button" class="go" onClick={props.onStart}>
            {isAgainstTheDead(mode) ? "Start the stand" : "Start the match"}
            <small>{turnout(plan)}</small>
          </button>
        ) : (
          <p class="waiting">
            Waiting for {hostOf(plan)} to start
            <small>Only the host changes the rules</small>
          </p>
        )}
      </footer>
    </main>
  );
}

function hostOf({ members, hostId }: PlanNews): string {
  return members.find(({ id }) => id === hostId)?.name ?? "the host";
}

/** Who would be in the match if it began now. */
function turnout({ members, settings: { mode } }: PlanNews): string {
  const people = members.filter(({ name }) => name !== null).length;
  if (isAgainstTheDead(mode)) {
    const free = ROOM_FOR[mode] - people;
    return `${people === 1 ? "You alone" : `${people} of you`}, ${free === 0 ? "and no more room" : `room for ${free} more`}`;
  }
  if (members.length === 1) {
    return "You alone, without any bots";
  }
  return `${members.length} in battle, ${people === 1 ? "one of them a person" : `${people} of them people`}`;
}
