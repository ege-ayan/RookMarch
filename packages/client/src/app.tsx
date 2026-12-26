import { RoomAvailability } from "@rookmarch/shared/lobby";
import { CloseCode } from "@rookmarch/shared/protocol/close-code";
import type { JSX } from "preact";
import { useCallback, useState } from "preact/hooks";

import { invitedRoom, invitePath } from "./invite.ts";
import { openRoom, quickPlay, roomAvailability } from "./lobby-api.ts";
import { type Destination, DestinationKind, Menu } from "./menu/menu.tsx";
import { GameScreen } from "./play/game-screen.tsx";
import { Room } from "./room/room.tsx";

type Visit = { code: string; name: string };

const CLOSE_NOTICES: Readonly<Record<number, string>> = {
  [CloseCode.outdatedClient]: "The game was updated. Refresh the page to play.",
  [CloseCode.roomFull]: "That room is full.",
};

const AVAILABILITY_NOTICES = {
  [RoomAvailability.open]: null,
  [RoomAvailability.full]: "That room is full.",
  [RoomAvailability.missing]: "That room does not exist or has closed.",
} as const;

export function App(): JSX.Element {
  const [visit, setVisit] = useState<Visit | null>(null);
  const [invitedTo, setInvitedTo] = useState(() => invitedRoom(location.pathname));
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const enter = async (name: string, destination: Destination): Promise<void> => {
    setBusy(true);
    setNotice(null);
    try {
      const code = await roomFor(destination);
      const refusal = AVAILABILITY_NOTICES[await roomAvailability(code)];
      if (refusal === null) {
        history.replaceState(null, "", invitePath(code));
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

  const backToMenu = useCallback((reason: string | null) => {
    history.replaceState(null, "", "/");
    setInvitedTo(null);
    setVisit(null);
    setNotice(reason);
  }, []);

  const closed = useCallback(
    (closeCode: number) => {
      backToMenu(CLOSE_NOTICES[closeCode] ?? "The connection was lost.");
    },
    [backToMenu],
  );

  return (
    <GameScreen isPlaying={visit !== null}>
      {visit === null ? (
        <Menu
          invitedTo={invitedTo}
          notice={notice}
          busy={busy}
          onPlay={(name, destination) => {
            void enter(name, destination);
          }}
        />
      ) : (
        <Room
          code={visit.code}
          name={visit.name}
          onClosed={closed}
          onLeave={() => {
            backToMenu(null);
          }}
        />
      )}
    </GameScreen>
  );
}

function roomFor(destination: Destination): Promise<string> | string {
  switch (destination.kind) {
    case DestinationKind.quickPlay:
      return quickPlay();
    case DestinationKind.newRoom:
      return openRoom(destination.visibility);
    case DestinationKind.room:
      return destination.code;
  }
}
