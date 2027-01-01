import { mapOf } from "@rookmarch/shared/maps/maps";
import { teamsOf } from "@rookmarch/shared/maps/stage";
import { OrderType, type RoomOrder } from "@rookmarch/shared/protocol/room-messages";
import { SIDES, Side } from "@rookmarch/shared/room-plan";
import { Mode, SIDE_FOR } from "@rookmarch/shared/rules";
import type { Team } from "@rookmarch/shared/team";
import type { ComponentChildren, JSX } from "preact";

import { LoadoutStage } from "../loadouts/loadout-stage.tsx";
import type { RoomState } from "../play/match.ts";
import type { Settings } from "../settings/settings.ts";
import { FootballStage } from "./football-stage.tsx";
import { InviteButton } from "./invite-button.tsx";
import { NightStage } from "./night-stage.tsx";
import { MODE_NAMES, placeOf } from "./plan-names.ts";
import { RulesForm } from "./rules-form.tsx";
import { TeamColumn } from "./team-column.tsx";

type RoomScreenProps = {
  code: string;
  room: RoomState;
  settings: Settings;
  order: (order: RoomOrder) => void;
  onSettingsChange: (settings: Settings) => void;
  /** Lets the player into the match. */
  onPlay: () => void;
  onStart: () => void;
  onOpenSettings: () => void;
  onLeave: () => void;
};

/** Who plays on which side and as what: before a match to prepare it, and during one whenever the mouse is free. */
export function RoomScreen(props: RoomScreenProps): JSX.Element {
  const { code, room, order } = props;
  const { plan, lineup, latency } = room;
  const isNight = plan.settings.mode === Mode.night;
  const teams = teamsOf(mapOf(lineup?.map ?? plan.firstMap));
  const self = plan.members.find(({ id }) => id === plan.selfId);
  const isHost = plan.hostId === plan.selfId;
  const column = (side: Side): JSX.Element => (
    <TeamColumn
      key={side}
      side={side}
      team={teams[side]}
      places={SIDE_FOR[plan.settings.mode]}
      plan={plan}
      players={lineup?.players ?? null}
      order={order}
    />
  );
  return (
    <main class={isNight ? "room at-night" : "room"}>
      <header class="room-bar">
        <h1>Room {code}</h1>
        <p>
          {MODE_NAMES[plan.settings.mode]} on{" "}
          {placeOf(plan.settings, lineup ?? { map: plan.firstMap, hour: plan.firstHour })}
        </p>
        <span class="latency">{latency === null ? "Measuring ping" : `Ping ${latency} ms`}</span>
        <InviteButton code={code} />
        <button type="button" onClick={props.onOpenSettings}>
          Settings
        </button>
        <button type="button" onClick={props.onLeave}>
          Leave
        </button>
      </header>
      {column(SIDES[0] ?? Side.west)}
      <Stage mode={plan.settings.mode} team={teams[self?.side ?? Side.west]} {...props}>
        <Begin {...props} isHost={isHost} />
      </Stage>
      {!isNight && column(Side.east)}
      {plan.hostId !== null && (
        <RulesForm
          settings={plan.settings}
          isDisabled={!isHost || plan.isPlaying}
          onChange={(change) => {
            order({ order: OrderType.settle, settings: change });
          }}
        />
      )}
    </main>
  );
}

type StageProps = Pick<RoomScreenProps, "settings" | "onSettingsChange"> & {
  mode: Mode;
  team: Team;
  children: ComponentChildren;
};

/** What the player goes into the match with. */
function Stage({ mode, team, settings, onSettingsChange, children }: StageProps): JSX.Element {
  switch (mode) {
    case Mode.night:
      return <NightStage team={team}>{children}</NightStage>;
    case Mode.football:
      return <FootballStage team={team}>{children}</FootballStage>;
    case Mode.battle:
    case Mode.zones:
      return (
        <LoadoutStage team={team} settings={settings} onChange={onSettingsChange}>
          {children}
        </LoadoutStage>
      );
  }
}

/** The way into the match, or whom it waits for. */
function Begin({ room, isHost, order, onPlay, onStart }: RoomScreenProps & { isHost: boolean }): JSX.Element {
  const { plan } = room;
  if (!plan.isPlaying) {
    const host = plan.members.find(({ id }) => id === plan.hostId);
    return isHost ? (
      <button type="button" class="primary begin" onClick={onStart}>
        Start the match
      </button>
    ) : (
      <p class="begin">Waiting for {host?.name ?? "the host"} to start</p>
    );
  }
  // The server has not said yet who and where the player is.
  const canPlay = room.lineup !== null;
  return (
    <div class="begin">
      <button type="button" class="primary" disabled={!canPlay} onClick={onPlay}>
        {canPlay ? "Play" : "Joining"}
      </button>
      {isHost && (
        <button
          type="button"
          onClick={() => {
            order({ order: OrderType.gather });
          }}
        >
          End the match
        </button>
      )}
    </div>
  );
}
