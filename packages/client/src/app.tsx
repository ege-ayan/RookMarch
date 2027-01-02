import { RoomAvailability } from "@rookmarch/shared/lobby";
import { CloseCode } from "@rookmarch/shared/protocol/close-code";
import { Mode } from "@rookmarch/shared/rules";
import type { JSX } from "preact";
import { useCallback, useEffect, useRef, useState } from "preact/hooks";

import { ArmouryScreen } from "./armoury/armoury-screen.tsx";
import { Keys } from "./controls/key-names.ts";
import { FilmScreen } from "./film/film-screen.tsx";
import { hasSeenFilm, rememberFilm } from "./film/seen-film.ts";
import { toggleFullscreen } from "./fullscreen.ts";
import { invitedRoom, invitePath } from "./invite.ts";
import { openRoom, quickPlay, roomAvailability } from "./lobby-api.ts";
import { type Destination, DestinationKind, Menu } from "./menu/menu.tsx";
import { GameScreen } from "./play/game-screen.tsx";
import type { Visit } from "./play/match.ts";
import { Attempts, isAccident } from "./room/return.ts";
import { loadSettings, type Settings, saveSettings } from "./settings/settings.ts";
import { SettingsDialog } from "./settings/settings-dialog.tsx";

const AWAY = "You were away for a while, so your place went to somebody else.";

const CLOSE_NOTICES: Readonly<Record<number, string>> = {
  [CloseCode.outdatedClient]: "The game was updated. Refresh the page to play.",
  [CloseCode.roomFull]: "That room is full.",
  [CloseCode.nameRefused]: "Pick another name.",
  [CloseCode.sentAway]: "The host sent you away.",
  [CloseCode.silent]: AWAY,
  [CloseCode.votedOut]: "The others in that room voted to play without you.",
};

const CONNECTION_LOST = "The connection was lost.";

const AVAILABILITY_NOTICES = {
  [RoomAvailability.open]: null,
  [RoomAvailability.full]: "That room is full.",
  [RoomAvailability.missing]: "That room does not exist or has closed.",
} as const;

/** Together with Alt. */
const FULLSCREEN_KEY = "Enter";

/** Where somebody goes once the film is over. */
type Showing = { name: string; destination: Destination };

export function App(): JSX.Element {
  const [visit, setVisit] = useState<Visit | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [settings, setSettings] = useState(loadSettings);
  const [isSetting, setIsSetting] = useState(false);
  const [isInArmoury, setIsInArmoury] = useState(false);
  const [showing, setShowing] = useState<Showing | null>(null);
  const [invitedTo, setInvitedTo] = useState(() => invitedRoom(location.pathname));
  /** Where the player goes back to as soon as the server can be reached. */
  const [lost, setLost] = useState<(Visit & { waitMs: number }) | null>(null);
  const attempts = useRef(new Attempts());
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const listen = (event: KeyboardEvent): void => {
      if (event.altKey && event.key === FULLSCREEN_KEY) {
        event.preventDefault();
        void toggleFullscreen();
      }
    };
    window.addEventListener("keydown", listen);
    return () => {
      window.removeEventListener("keydown", listen);
    };
  }, []);

  const open = useCallback(() => {
    setIsOpen(true);
  }, []);

  const change = (changed: Settings): void => {
    setSettings(changed);
    saveSettings(changed);
  };
  const openSettings = (): void => {
    setIsSetting(true);
  };

  const enter = async (name: string, destination: Destination): Promise<void> => {
    setBusy(true);
    setNotice(null);
    try {
      const code = await roomFor(destination);
      const refusal = AVAILABILITY_NOTICES[await roomAvailability(code)];
      if (refusal === null) {
        showAddress(invitePath(code));
        // In a quick match there is nothing to prepare.
        setVisit({ code, name, isEager: destination.kind === DestinationKind.quickPlay });
      } else {
        setNotice(refusal);
      }
    } catch (error) {
      console.error(error);
      setNotice("Could not reach the server. Try again.");
    } finally {
      setBusy(false);
    }
  };

  const play = (name: string, destination: Destination): void => {
    const isFirstNight = destination.kind !== DestinationKind.room && destination.mode === Mode.night && !hasSeenFilm();
    if (isFirstNight) {
      setShowing({ name, destination });
    } else {
      void enter(name, destination);
    }
  };
  const endFilm = (): void => {
    rememberFilm();
    setShowing(null);
    if (showing !== null) {
      void enter(showing.name, showing.destination);
    }
  };

  const backToMenu = useCallback((reason: string | null, invitation: string | null = null) => {
    showAddress(invitation === null ? "/" : invitePath(invitation));
    setInvitedTo(invitation);
    setVisit(null);
    setLost(null);
    setNotice(reason);
  }, []);

  const away = useCallback(() => {
    backToMenu(AWAY);
  }, [backToMenu]);

  const closed = useCallback(
    (closeCode: number, { code, name, isEager }: Visit) => {
      const waitMs = isAccident(closeCode) ? attempts.current.next(performance.now()) : null;
      if (waitMs !== null) {
        setVisit(null);
        setLost({ code, name, isEager, waitMs });
        return;
      }
      // With another name the invitation still holds.
      const invitation = closeCode === CloseCode.nameRefused ? invitedTo : null;
      backToMenu(CLOSE_NOTICES[closeCode] ?? CONNECTION_LOST, invitation);
    },
    [backToMenu, invitedTo],
  );

  useEffect(() => {
    if (lost === null) {
      return;
    }
    const { waitMs, ...former } = lost;
    let isCurrent = true;
    const comeBack = async (): Promise<void> => {
      let refusal: string | null = null;
      try {
        refusal = AVAILABILITY_NOTICES[await roomAvailability(former.code)];
      } catch (error) {
        console.warn(error);
        const nextMs = attempts.current.next(performance.now());
        if (isCurrent && nextMs !== null) {
          setLost({ ...former, waitMs: nextMs });
          return;
        }
        refusal = CONNECTION_LOST;
      }
      if (!isCurrent) {
        return;
      }
      if (refusal === null) {
        setLost(null);
        setVisit(former);
      } else {
        backToMenu(refusal);
      }
    };
    const timer = setTimeout(() => void comeBack(), waitMs);
    return () => {
      isCurrent = false;
      clearTimeout(timer);
    };
  }, [lost, backToMenu]);

  const isInMenu = isOpen && visit === null && lost === null && !isInArmoury && showing === null;
  return (
    <Keys.Provider value={settings.keys}>
      <GameScreen
        visit={visit}
        isHidden={isInMenu || showing !== null}
        settings={settings}
        onOpen={open}
        onSettingsChange={change}
        onOpenSettings={openSettings}
        onLeave={() => {
          backToMenu(null);
        }}
        onAway={away}
        onClosed={closed}
      />
      {lost !== null && (
        <section class="panel joining" role="status">
          <p>The connection was lost. Going back to room {lost.code}…</p>
          <button
            type="button"
            onClick={() => {
              backToMenu(null);
            }}
          >
            To the menu
          </button>
        </section>
      )}
      {isInMenu && (
        <Menu
          invitedTo={invitedTo}
          notice={notice}
          busy={busy}
          onPlay={play}
          onOpenArmoury={() => {
            setIsInArmoury(true);
          }}
          onOpenSettings={openSettings}
        />
      )}
      {visit === null && isInArmoury && (
        <ArmouryScreen
          settings={settings}
          onSettingsChange={change}
          onClose={() => {
            setIsInArmoury(false);
          }}
        />
      )}
      {showing !== null && <FilmScreen settings={settings} onEnd={endFilm} />}
      {isSetting && (
        <SettingsDialog
          settings={settings}
          onChange={change}
          onClose={() => {
            setIsSetting(false);
          }}
        />
      )}
    </Keys.Provider>
  );
}

/** Keeps the query, which may ask for a simulated network. */
function showAddress(path: string): void {
  history.replaceState(null, "", path + location.search);
}

function roomFor(destination: Destination): Promise<string> | string {
  switch (destination.kind) {
    case DestinationKind.quickPlay:
      return quickPlay(destination.mode);
    case DestinationKind.newRoom:
      return openRoom(destination.mode);
    case DestinationKind.room:
      return destination.code;
  }
}
