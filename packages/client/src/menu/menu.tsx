import { type OpenRoomRequest, RoomVisibility } from "@rookmarch/shared/lobby";
import type { MapId } from "@rookmarch/shared/maps/game-map";
import { BATTLE_MAP_IDS, mapOf } from "@rookmarch/shared/maps/maps";
import { MAX_PLAYER_NAME_LENGTH, parsePlayerName } from "@rookmarch/shared/player-name";
import { parseRoomCode, ROOM_CODE_LENGTH } from "@rookmarch/shared/room-code";
import { Mode } from "@rookmarch/shared/rules";
import type { JSX } from "preact";
import { useState } from "preact/hooks";

import { rememberedName, rememberName } from "../remembered-name.ts";

export const DestinationKind = { quickPlay: "quick-play", newRoom: "new-room", room: "room" } as const;

export type Destination =
  | { kind: typeof DestinationKind.quickPlay; mode: Mode }
  | { kind: typeof DestinationKind.newRoom; request: OpenRoomRequest }
  | { kind: typeof DestinationKind.room; code: string };

type MenuProps = {
  /** The room of the invite link this page was opened with. */
  invitedTo: string | null;
  notice: string | null;
  busy: boolean;
  onPlay: (name: string, destination: Destination) => void;
};

export function Menu({ invitedTo, notice, busy, onPlay }: MenuProps): JSX.Element {
  const [name, setName] = useState(rememberedName);
  const [problem, setProblem] = useState<string | null>(null);

  const play = (destination: Destination): void => {
    const shown = parsePlayerName(name);
    if (shown === null) {
      setProblem("Type a name to play.");
      return;
    }
    setProblem(null);
    rememberName(shown);
    onPlay(shown, destination);
  };

  const message = problem ?? notice;
  return (
    <main class="menu panel">
      <h1>Rookmarch</h1>
      <p role="alert" class="notice">
        {message}
      </p>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          play(
            invitedTo === null
              ? { kind: DestinationKind.quickPlay, mode: Mode.battle }
              : { kind: DestinationKind.room, code: invitedTo },
          );
        }}
      >
        <label>
          Your name
          <input
            type="text"
            value={name}
            maxLength={MAX_PLAYER_NAME_LENGTH}
            autoComplete="off"
            spellcheck={false}
            onInput={(event) => {
              setName(event.currentTarget.value);
            }}
          />
        </label>
        <button type="submit" class="primary" disabled={busy}>
          {invitedTo === null ? "Quick play" : `Join room ${invitedTo}`}
        </button>
        {invitedTo === null && (
          <button
            type="button"
            class="night"
            disabled={busy}
            onClick={() => {
              play({ kind: DestinationKind.quickPlay, mode: Mode.night });
            }}
          >
            Night Shift
            <small>Up to four against the dead</small>
          </button>
        )}
      </form>
      {invitedTo === null && <OtherWays busy={busy} play={play} setProblem={setProblem} />}
      {invitedTo !== null && <a href="/">Play somewhere else</a>}
    </main>
  );
}

type OtherWaysProps = {
  busy: boolean;
  play: (destination: Destination) => void;
  setProblem: (problem: string) => void;
};

function OtherWays({ busy, play, setProblem }: OtherWaysProps): JSX.Element {
  const [typedCode, setTypedCode] = useState("");
  const [mode, setMode] = useState<Mode>(Mode.battle);
  const [isPrivate, setIsPrivate] = useState(true);
  const [hasBots, setHasBots] = useState(true);
  const [hasFriendlyFire, setHasFriendlyFire] = useState(false);
  const [map, setMap] = useState<MapId | null>(null);
  return (
    <>
      <form
        class="row"
        onSubmit={(event) => {
          event.preventDefault();
          const code = parseRoomCode(typedCode);
          if (code === null) {
            setProblem(`A room code has ${ROOM_CODE_LENGTH} letters and digits.`);
          } else {
            play({ kind: DestinationKind.room, code });
          }
        }}
      >
        <label>
          Room code
          <input
            type="text"
            class="code"
            value={typedCode}
            maxLength={ROOM_CODE_LENGTH}
            autoComplete="off"
            spellcheck={false}
            onInput={(event) => {
              setTypedCode(event.currentTarget.value);
            }}
          />
        </label>
        <button type="submit" disabled={busy}>
          Join
        </button>
      </form>
      <div class="row own-room">
        <div class="checks">
          <ModeChoice mode={mode} onChange={setMode} />
          {mode === Mode.battle && <MapChoice map={map} onChange={setMap} />}
          <Check label="Private, by code or link only" isOn={isPrivate} onChange={setIsPrivate} />
          {mode === Mode.battle && <Check label="Fill the teams with bots" isOn={hasBots} onChange={setHasBots} />}
          <Check label="Friendly fire" isOn={hasFriendlyFire} onChange={setHasFriendlyFire} />
        </div>
        <button
          type="button"
          disabled={busy}
          onClick={() => {
            play({
              kind: DestinationKind.newRoom,
              request: {
                mode,
                visibility: isPrivate ? RoomVisibility.private : RoomVisibility.public,
                hasBots,
                hasFriendlyFire,
                map,
              },
            });
          }}
        >
          Create room
        </button>
      </div>
    </>
  );
}

const MODE_NAMES: Readonly<Record<Mode, string>> = {
  [Mode.battle]: "Team deathmatch",
  [Mode.night]: "Night Shift",
};

function ModeChoice({ mode, onChange }: { mode: Mode; onChange: (mode: Mode) => void }): JSX.Element {
  return (
    <label>
      Game
      <select
        value={mode}
        onChange={(event) => {
          onChange(event.currentTarget.value === Mode.night ? Mode.night : Mode.battle);
        }}
      >
        {Object.values(Mode).map((one) => (
          <option key={one} value={one}>
            {MODE_NAMES[one]}
          </option>
        ))}
      </select>
    </label>
  );
}

type MapChoiceProps = { map: MapId | null; onChange: (map: MapId | null) => void };

function MapChoice({ map, onChange }: MapChoiceProps): JSX.Element {
  return (
    <label>
      Map
      <select
        value={map === null ? "" : mapOf(map).name}
        onChange={(event) => {
          onChange(BATTLE_MAP_IDS.find((id) => mapOf(id).name === event.currentTarget.value) ?? null);
        }}
      >
        <option value="">Large maps in turns</option>
        {BATTLE_MAP_IDS.map((id) => (
          <option key={id} value={mapOf(id).name}>
            {mapOf(id).name}
          </option>
        ))}
      </select>
    </label>
  );
}

type CheckProps = { label: string; isOn: boolean; onChange: (isOn: boolean) => void };

function Check({ label, isOn, onChange }: CheckProps): JSX.Element {
  return (
    <label class="check">
      <input
        type="checkbox"
        checked={isOn}
        onChange={(event) => {
          onChange(event.currentTarget.checked);
        }}
      />
      {label}
    </label>
  );
}
