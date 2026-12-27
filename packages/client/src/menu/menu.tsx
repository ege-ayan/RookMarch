import { MAX_PLAYER_NAME_LENGTH, parsePlayerName } from "@rookmarch/shared/player-name";
import { parseRoomCode, ROOM_CODE_LENGTH } from "@rookmarch/shared/room-code";
import { Mode } from "@rookmarch/shared/rules";
import { TEAMS, Team } from "@rookmarch/shared/team";
import type { JSX } from "preact";
import { useState } from "preact/hooks";

import { TEAM_CLASSES, TEAM_NAMES } from "../hud/team-names.ts";
import { ClassStage } from "../play/class-stage.tsx";
import { rememberedName, rememberName } from "../remembered-name.ts";
import type { Settings } from "../settings/settings.ts";

export const DestinationKind = { quickPlay: "quick-play", newRoom: "new-room", room: "room" } as const;

export type Destination =
  | { kind: typeof DestinationKind.quickPlay; mode: Mode }
  | { kind: typeof DestinationKind.newRoom }
  | { kind: typeof DestinationKind.room; code: string };

const WEBSITE = "https://rookmarch.party";

type MenuProps = {
  /** The room of the invite link this page was opened with. */
  invitedTo: string | null;
  notice: string | null;
  busy: boolean;
  settings: Settings;
  onSettingsChange: (settings: Settings) => void;
  onPlay: (name: string, destination: Destination) => void;
  onOpenArmoury: () => void;
  onOpenSettings: () => void;
};

export function Menu(props: MenuProps): JSX.Element {
  const { invitedTo, notice, busy, settings, onSettingsChange, onPlay } = props;
  const [name, setName] = useState(rememberedName);
  const [problem, setProblem] = useState<string | null>(null);
  const [team, setTeam] = useState<Team>(Team.allies);

  const play = (destination: Destination): void => {
    const shown = parsePlayerName(name);
    if (shown === null) {
      setProblem("Type a name to play.");
      return;
    }
    setProblem(null);
    onPlay(shown, destination);
  };

  return (
    <main class="menu">
      <section class="panel ways">
        <h1>Rookmarch</h1>
        <p role="alert" class="notice">
          {problem ?? notice}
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
                // The menu goes away while somebody looks at the armoury.
                rememberName(event.currentTarget.value);
              }}
            />
          </label>
          <button type="submit" class="primary" disabled={busy}>
            {invitedTo === null ? "Quick play" : `Join room ${invitedTo}`}
          </button>
        </form>
        {invitedTo === null ? (
          <OtherWays busy={busy} play={play} setProblem={setProblem} />
        ) : (
          <a href="/">Play somewhere else</a>
        )}
        <nav aria-label="More">
          <button type="button" onClick={props.onOpenArmoury}>
            Armoury
          </button>
          <button type="button" onClick={props.onOpenSettings}>
            Settings
          </button>
          <a href={WEBSITE}>Website</a>
        </nav>
      </section>
      <ClassStage
        team={team}
        wanted={settings.kit}
        granted={null}
        onChange={(kit) => {
          onSettingsChange({ ...settings, kit });
        }}
      >
        <UniformChoice team={team} onChange={setTeam} />
      </ClassStage>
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
  return (
    <>
      <div class="modes">
        <button
          type="button"
          disabled={busy}
          onClick={() => {
            play({ kind: DestinationKind.quickPlay, mode: Mode.zones });
          }}
        >
          Zone capture
          <small>Hold three flags</small>
        </button>
        <button
          type="button"
          class="night"
          disabled={busy}
          onClick={() => {
            play({ kind: DestinationKind.quickPlay, mode: Mode.night });
          }}
        >
          Night Shift
          <small>Survive the dead</small>
        </button>
      </div>
      <button
        type="button"
        disabled={busy}
        onClick={() => {
          play({ kind: DestinationKind.newRoom });
        }}
      >
        Create a room
        <small>Pick the map, the sides and every bot</small>
      </button>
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
    </>
  );
}

/** Which side a match puts somebody on is not known yet, so this is only to look at. */
function UniformChoice({ team, onChange }: { team: Team; onChange: (team: Team) => void }): JSX.Element {
  return (
    <fieldset class="uniforms">
      <legend>Uniform</legend>
      {TEAMS.map((one) => (
        <label key={one} class={TEAM_CLASSES[one]}>
          <input
            type="radio"
            name="uniform"
            checked={one === team}
            onChange={() => {
              onChange(one);
            }}
          />
          {TEAM_NAMES[one]}
        </label>
      ))}
    </fieldset>
  );
}
