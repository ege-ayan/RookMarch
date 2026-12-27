import { RoomAvailability } from "@rookmarch/shared/lobby";
import { CloseCode } from "@rookmarch/shared/protocol/close-code";
import type { JSX } from "preact";
import { useCallback, useState } from "preact/hooks";

import { invitedRoom, invitePath } from "./invite.ts";
import { openRoom, quickPlay, roomAvailability } from "./lobby-api.ts";
import { type Destination, DestinationKind, Menu } from "./menu/menu.tsx";
import { GameScreen } from "./play/game-screen.tsx";
import type { RoomState, Visit } from "./play/match.ts";
import { Room } from "./room/room.tsx";

const CLOSE_NOTICES: Readonly<Record<number, string>> = {
  [CloseCode.outdatedClient]: "The game was updated. Refresh the page to play.",
  [CloseCode.roomFull]: "That room is full.",
  [CloseCode.nameRefused]: "Pick another name.",
};

const AVAILABILITY_NOTICES = {
  [RoomAvailability.open]: null,
  [RoomAvailability.full]: "That room is full.",
  [RoomAvailability.missing]: "That room does not exist or has closed.",
} as const;

export function App(): JSX.Element {
  const [visit, setVisit] = useState<Visit | null>(null);
  const [room, setRoom] = useState<RoomState | null>(null);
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

  const backToMenu = useCallback((reason: string | null, invitation: string | null = null) => {
    showAddress(invitation === null ? "/" : invitePath(invitation));
    setInvitedTo(invitation);
    setVisit(null);
    setRoom(null);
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

  return (
    <GameScreen visit={visit} onRoomChange={setRoom} onClosed={closed}>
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
          room={room}
          onLeave={() => {
            backToMenu(null);
          }}
        />
      )}
    </GameScreen>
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
      return openRoom(destination.request);
    case DestinationKind.room:
      return destination.code;
  }
}
