import { MAX_PLAYERS } from "@rookmarch/shared/rules";
import type { JSX } from "preact";
import { useState } from "preact/hooks";

import { invitePath } from "../invite.ts";
import type { RoomState } from "../play/match.ts";

type RoomProps = {
  code: string;
  /** Null until the room has let the player in. */
  room: RoomState | null;
  onLeave: () => void;
};

export function Room({ code, room, onLeave }: RoomProps): JSX.Element {
  if (room === null) {
    return <p class="panel joining">Joining {code}…</p>;
  }
  const { playerId, players, latency } = room;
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
