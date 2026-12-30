import { MAX_PLAYER_NAME_LENGTH, parsePlayerName } from "@rookmarch/shared/player-name";
import { parseRoomCode, ROOM_CODE_LENGTH } from "@rookmarch/shared/room-code";
import { Mode } from "@rookmarch/shared/rules";
import type { ComponentChildren, JSX } from "preact";
import { useState } from "preact/hooks";

import { anyTip } from "../loading/tips.ts";
import { rememberedName, rememberName } from "../remembered-name.ts";
import { WEBSITE } from "../website.ts";
import { Backdrop } from "./backdrop.tsx";
import { Figure } from "./figures.ts";

export const DestinationKind = { quickPlay: "quick-play", newRoom: "new-room", room: "room" } as const;

export type Destination =
  | { kind: typeof DestinationKind.quickPlay; mode: Mode }
  | { kind: typeof DestinationKind.newRoom; mode: Mode }
  | { kind: typeof DestinationKind.room; code: string };

type MenuProps = {
  /** The room of the invite link this page was opened with. */
  invitedTo: string | null;
  notice: string | null;
  busy: boolean;
  onPlay: (name: string, destination: Destination) => void;
  onWatchFilm: () => void;
  onOpenArmoury: () => void;
  onOpenSettings: () => void;
};

/** What one can point at, what it turns the bricks behind the menu into, and what is said about it there. */
const WAYS = {
  quickMatch: {
    figure: Figure.rook,
    about: "Twelve against twelve, and three zones to hold. Bots take the empty places.",
  },
  invitation: { figure: Figure.rook, about: "Straight into the room that you were sent a link to." },
  ownRoom: { figure: Figure.flag, about: "A room of your own. You pick the map, the rules, the sides and every bot." },
  night: { figure: Figure.skull, about: "One to four of you, one grand hotel, and everybody who ever died in it." },
  armoury: { figure: Figure.gun, about: "Every weapon and vehicle to turn around, and your five loadouts." },
  settings: { figure: Figure.spanner, about: "The mouse, the picture, the sound, and what every key does." },
} as const;
type Way = (typeof WAYS)[keyof typeof WAYS];

/** A name, and five ways on. Everything else waits behind them. */
export function Menu(props: MenuProps): JSX.Element {
  const { invitedTo, notice, busy, onPlay, onWatchFilm, onOpenArmoury, onOpenSettings } = props;
  const [name, setName] = useState(rememberedName);
  const [problem, setProblem] = useState<string | null>(null);
  const [pointed, setPointed] = useState<Way | null>(null);
  const [tip] = useState(anyTip);

  const play = (destination: Destination): void => {
    const shown = parsePlayerName(name);
    if (shown === null) {
      setProblem("Type a name to play.");
      return;
    }
    setProblem(null);
    onPlay(shown, destination);
  };
  const first = invitedTo === null ? WAYS.quickMatch : WAYS.invitation;

  return (
    <main class="menu">
      <Backdrop figure={pointed?.figure ?? Figure.rook} />
      <section class="orders">
        <h1>Rookmarch</h1>
        <p role="alert" class="notice">
          {problem ?? notice}
        </p>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            play(
              invitedTo === null
                ? { kind: DestinationKind.quickPlay, mode: Mode.zones }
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
            <WayButton way={first} look="primary" disabled={busy} onPoint={setPointed}>
              {invitedTo === null ? "Quick match" : `Join room ${invitedTo}`}
            </WayButton>
            {invitedTo === null && <OwnRooms busy={busy} play={play} onPoint={setPointed} />}
            <WayButton way={WAYS.armoury} onPoint={setPointed} onClick={onOpenArmoury}>
              Armoury
            </WayButton>
            <WayButton way={WAYS.settings} onPoint={setPointed} onClick={onOpenSettings}>
              Settings
            </WayButton>
          </div>
        </form>
        <footer>
          {invitedTo === null ? (
            <CodeForm busy={busy} play={play} setProblem={setProblem} />
          ) : (
            <a href="/">Play somewhere else</a>
          )}
          <button type="button" class="link" onClick={onWatchFilm}>
            Watch the film
          </button>
          <a href={WEBSITE}>rookmarch.party</a>
        </footer>
      </section>
      <p class="briefing" aria-hidden="true" key={pointed?.about ?? tip}>
        {pointed?.about ?? tip}
      </p>
    </main>
  );
}

type Pointing = { onPoint: (way: Way | null) => void };

type WayButtonProps = Pointing & {
  way: Way;
  look?: "primary" | "night";
  disabled?: boolean;
  /** Without one it sends the form. */
  onClick?: () => void;
  children: ComponentChildren;
};

function WayButton({ way, look, disabled = false, onPoint, onClick, children }: WayButtonProps): JSX.Element {
  const point = (): void => {
    onPoint(way);
  };
  const leave = (): void => {
    onPoint(null);
  };
  return (
    <button
      type={onClick === undefined ? "submit" : "button"}
      class={look}
      disabled={disabled}
      aria-description={way.about}
      onMouseEnter={point}
      onMouseLeave={leave}
      onFocus={point}
      onBlur={leave}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

type WayProps = { busy: boolean; play: (destination: Destination) => void };

/** Both lead to the same screen, where the host may still change everything. */
function OwnRooms({ busy, play, onPoint }: WayProps & Pointing): JSX.Element {
  return (
    <>
      <WayButton
        way={WAYS.ownRoom}
        disabled={busy}
        onPoint={onPoint}
        onClick={() => {
          play({ kind: DestinationKind.newRoom, mode: Mode.zones });
        }}
      >
        Custom lobby
      </WayButton>
      <WayButton
        way={WAYS.night}
        look="night"
        disabled={busy}
        onPoint={onPoint}
        onClick={() => {
          play({ kind: DestinationKind.newRoom, mode: Mode.night });
        }}
      >
        Night Shift
      </WayButton>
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
