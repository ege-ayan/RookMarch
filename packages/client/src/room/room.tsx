import type { RosterEntry } from "@rookmarch/shared/protocol/server-message";
import { MAX_PLAYERS } from "@rookmarch/shared/rules";
import type { JSX } from "preact";
import { useEffect, useState } from "preact/hooks";

import { invitePath } from "../invite.ts";
import { RoomConnection } from "./room-connection.ts";

type RoomProps = {
  code: string;
  name: string;
  onLeave: () => void;
  onClosed: (closeCode: number) => void;
};

/** Connected to the room for as long as it is on the page. */
export function Room({ code, name, onLeave, onClosed }: RoomProps): JSX.Element {
  const [playerId, setPlayerId] = useState<number | null>(null);
  const [players, setPlayers] = useState<RosterEntry[]>([]);
  const [latency, setLatency] = useState<number | null>(null);

  useEffect(() => {
    const connection = new RoomConnection(code, name, {
      welcomed: setPlayerId,
      rosterChanged: setPlayers,
      latencyMeasured: setLatency,
      closed: onClosed,
    });
    return () => {
      connection.leave();
    };
  }, [code, name, onClosed]);

  if (playerId === null) {
    return <p class="panel joining">Joining {code}…</p>;
  }
  return (
    <aside class="panel room">
      <h1>Room {code}</h1>
      <InviteButton code={code} />
      <h2>
        Players {players.length}/{MAX_PLAYERS}
      </h2>
      <ul>
        {players.map((player) => (
          <li key={player.id} class={player.id === playerId ? "self" : undefined}>
            {player.name}
          </li>
        ))}
      </ul>
      <p class="latency">{latency === null ? "Measuring ping" : `Ping ${latency} ms`}</p>
      <button type="button" onClick={onLeave}>
        Leave
      </button>
    </aside>
  );
}

const CopyResult = { copied: "Link copied", failed: "Copy the address bar" } as const;

function InviteButton({ code }: { code: string }): JSX.Element {
  const [result, setResult] = useState<string | null>(null);
  const copy = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(new URL(invitePath(code), location.origin).href);
      setResult(CopyResult.copied);
    } catch (error) {
      // Browsers may refuse the clipboard; the address bar holds the same link.
      console.warn(error);
      setResult(CopyResult.failed);
    }
  };
  return (
    <button
      type="button"
      class="primary"
      onClick={() => {
        void copy();
      }}
    >
      {result ?? "Copy invite link"}
    </button>
  );
}
