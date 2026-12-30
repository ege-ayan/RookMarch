import { RoomAvailability } from "@rookmarch/shared/lobby";
import { CloseCode } from "@rookmarch/shared/protocol/close-code";
import { Mode } from "@rookmarch/shared/rules";
import type { JSX } from "preact";
import { useCallback, useEffect, useState } from "preact/hooks";

import { ArmouryScreen } from "./armoury/armoury-screen.tsx";
import { FilmScreen } from "./film/film-screen.tsx";
import { hasSeenFilm, rememberFilm } from "./film/seen-film.ts";
import { toggleFullscreen } from "./fullscreen.ts";
import { invitedRoom, invitePath } from "./invite.ts";
import { openRoom, quickPlay, roomAvailability } from "./lobby-api.ts";
import { type Destination, DestinationKind, Menu } from "./menu/menu.tsx";
import { GameScreen } from "./play/game-screen.tsx";
import type { Visit } from "./play/match.ts";
import { loadSettings, type Settings, saveSettings } from "./settings/settings.ts";
import { SettingsDialog } from "./settings/settings-dialog.tsx";

const CLOSE_NOTICES: Readonly<Record<number, string>> = {
  [CloseCode.outdatedClient]: "The game was updated. Refresh the page to play.",
  [CloseCode.roomFull]: "That room is full.",
  [CloseCode.nameRefused]: "Pick another name.",
  [CloseCode.sentAway]: "The host sent you away.",
};

const AVAILABILITY_NOTICES = {
  [RoomAvailability.open]: null,
  [RoomAvailability.full]: "That room is full.",
  [RoomAvailability.missing]: "That room does not exist or has closed.",
} as const;

/** Together with Alt. */
const FULLSCREEN_KEY = "Enter";

/** The film, and where somebody goes once it is over: nowhere, if they only wanted to see it. */
type Showing = { next: { name: string; destination: Destination } | null };

export function App(): JSX.Element {
  const [visit, setVisit] = useState<Visit | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [settings, setSettings] = useState(loadSettings);
  const [isSetting, setIsSetting] = useState(false);
  const [isInArmoury, setIsInArmoury] = useState(false);
  const [showing, setShowing] = useState<Showing | null>(null);
  const [invitedTo, setInvitedTo] = useState(() => invitedRoom(location.pathname));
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
        setVisit({ code, name });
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
      setShowing({ next: { name, destination } });
    } else {
      void enter(name, destination);
    }
  };
  const endFilm = (): void => {
    const next = showing?.next ?? null;
    rememberFilm();
    setShowing(null);
    if (next !== null) {
      void enter(next.name, next.destination);
    }
  };

  const backToMenu = useCallback((reason: string | null, invitation: string | null = null) => {
    showAddress(invitation === null ? "/" : invitePath(invitation));
    setInvitedTo(invitation);
    setVisit(null);
    setNotice(reason);
  }, []);

  const closed = useCallback(
    (closeCode: number) => {
      // With another name the invitation still holds.
      const invitation = closeCode === CloseCode.nameRefused ? invitedTo : null;
      backToMenu(CLOSE_NOTICES[closeCode] ?? "The connection was lost.", invitation);
    },
    [backToMenu, invitedTo],
  );

  const isInMenu = isOpen && visit === null && !isInArmoury && showing === null;
  return (
    <>
      <GameScreen
        visit={visit}
        isHidden={isInMenu || showing !== null}
        settings={showing === null ? settings : { ...settings, musicVolume: 0 }}
        onOpen={open}
        onSettingsChange={change}
        onOpenSettings={openSettings}
        onLeave={() => {
          backToMenu(null);
        }}
        onClosed={closed}
      />
      {isInMenu && (
        <Menu
          invitedTo={invitedTo}
          notice={notice}
          busy={busy}
          onPlay={play}
          onWatchFilm={() => {
            setShowing({ next: null });
          }}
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
    </>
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
