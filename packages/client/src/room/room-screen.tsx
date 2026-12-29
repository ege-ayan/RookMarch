import { mapOf } from "@rookmarch/shared/maps/maps";
import { teamsOf } from "@rookmarch/shared/maps/stage";
import { OrderType, type RoomOrder } from "@rookmarch/shared/protocol/room-messages";
import { SIDES, Side } from "@rookmarch/shared/room-plan";
import { Mode, ROOM_FOR, TEAM_SIZE } from "@rookmarch/shared/rules";
import type { JSX } from "preact";

import { LoadoutStage } from "../loadouts/loadout-stage.tsx";
import type { RoomState } from "../play/match.ts";
import type { Settings } from "../settings/settings.ts";
import { InviteButton } from "./invite-button.tsx";
import { NightStage } from "./night-stage.tsx";
import { MODE_NAMES, placeOf } from "./plan-names.ts";
import { RulesForm } from "./rules-form.tsx";
import { TeamColumn } from "./team-column.tsx";

type RoomScreenProps = {
  code: string;
  room: RoomState;
  settings: Settings;
  /** Whether the map can be played on already. */
  isLoaded: boolean;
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
  const { code, room, settings, order } = props;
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
      places={isNight ? ROOM_FOR[Mode.night] : TEAM_SIZE}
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
      {isNight ? (
        <NightStage team={teams[Side.west]}>
          <Begin {...props} isHost={isHost} />
        </NightStage>
      ) : (
        <LoadoutStage team={teams[self?.side ?? Side.west]} settings={settings} onChange={props.onSettingsChange}>
          <Begin {...props} isHost={isHost} />
        </LoadoutStage>
      )}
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

/** The way into the match, or whom it waits for. */
function Begin({ room, isHost, isLoaded, order, onPlay, onStart }: RoomScreenProps & { isHost: boolean }): JSX.Element {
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
  const canPlay = isLoaded && room.lineup !== null;
  const label = canPlay ? "Play" : "Loading map";
  return (
    <div class="begin">
      <button type="button" class="primary" disabled={!canPlay} aria-label={label} onClick={onPlay}>
        {label} {canPlay && <kbd>Esc</kbd>}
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
