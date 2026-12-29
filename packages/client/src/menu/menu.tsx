import { MAX_PLAYER_NAME_LENGTH, parsePlayerName } from "@rookmarch/shared/player-name";
import { parseRoomCode, ROOM_CODE_LENGTH } from "@rookmarch/shared/room-code";
import { Mode } from "@rookmarch/shared/rules";
import type { JSX } from "preact";
import { useState } from "preact/hooks";

import { rememberedName, rememberName } from "../remembered-name.ts";

export const DestinationKind = { quickPlay: "quick-play", newRoom: "new-room", room: "room" } as const;

export type Destination =
  | { kind: typeof DestinationKind.quickPlay; mode: Mode }
  | { kind: typeof DestinationKind.newRoom; mode: Mode }
  | { kind: typeof DestinationKind.room; code: string };

const WEBSITE = "https://rookmarch.party";

type MenuProps = {
  /** The room of the invite link this page was opened with. */
  invitedTo: string | null;
  notice: string | null;
  busy: boolean;
  onPlay: (name: string, destination: Destination) => void;
  onOpenArmoury: () => void;
  onOpenSettings: () => void;
};

/** A name, and five ways on. Everything else waits behind them. */
export function Menu({ invitedTo, notice, busy, onPlay, onOpenArmoury, onOpenSettings }: MenuProps): JSX.Element {
  const [name, setName] = useState(rememberedName);
  const [problem, setProblem] = useState<string | null>(null);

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
      <section class="panel">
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
          <div class="ways">
            <button type="submit" class="primary" disabled={busy}>
              {invitedTo === null ? "Quick match" : `Join room ${invitedTo}`}
            </button>
            {invitedTo === null && <OwnRooms busy={busy} play={play} />}
            <button type="button" onClick={onOpenSettings}>
              Settings
            </button>
            <button type="button" onClick={onOpenArmoury}>
              Armoury
            </button>
          </div>
        </form>
        {invitedTo === null ? (
          <CodeForm busy={busy} play={play} setProblem={setProblem} />
        ) : (
          <a href="/">Play somewhere else</a>
        )}
        <footer>
          <a href={WEBSITE}>rookmarch.party</a>
        </footer>
      </section>
    </main>
  );
}

type WayProps = { busy: boolean; play: (destination: Destination) => void };

/** Both lead to the same screen, where the host may still change everything. */
function OwnRooms({ busy, play }: WayProps): JSX.Element {
  return (
    <>
      <button
        type="button"
        disabled={busy}
        onClick={() => {
          play({ kind: DestinationKind.newRoom, mode: Mode.battle });
        }}
      >
        Custom lobby
      </button>
      <button
        type="button"
        class="night"
        disabled={busy}
        onClick={() => {
          play({ kind: DestinationKind.newRoom, mode: Mode.night });
        }}
      >
        Night Shift
      </button>
    </>
  );
}

/** For whoever was told a code instead of sent a link. */
function CodeForm({ busy, play, setProblem }: WayProps & { setProblem: (problem: string) => void }): JSX.Element {
  const [typedCode, setTypedCode] = useState("");
  return (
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
      {typedCode.length > 0 && (
        <button type="submit" disabled={busy}>
          Join
        </button>
      )}
    </form>
  );
}
