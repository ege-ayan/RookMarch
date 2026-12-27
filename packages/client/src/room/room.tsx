import { mapOf } from "@rookmarch/shared/maps/maps";
import { teamsOf } from "@rookmarch/shared/maps/stage";
import type { RosterEntry } from "@rookmarch/shared/protocol/server-message";
import { TEAM_SIZE } from "@rookmarch/shared/rules";
import type { Team } from "@rookmarch/shared/team";
import type { JSX } from "preact";
import { useState } from "preact/hooks";

import { TEAM_CLASSES, TEAM_NAMES } from "../hud/team-names.ts";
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
  const { map, playerId, players, latency } = room;
  return (
    <aside class="panel room">
      <h1>Room {code}</h1>
      <InviteButton code={code} />
      {teamsOf(mapOf(map)).map((team) => (
        <TeamList
          key={team}
          team={team}
          members={players.filter((player) => player.team === team)}
          playerId={playerId}
        />
      ))}
      <p class="latency">{latency === null ? "Measuring ping" : `Ping ${latency} ms`}</p>
      <button type="button" onClick={onLeave}>
        Leave
      </button>
    </aside>
  );
}

type TeamListProps = { team: Team; members: readonly RosterEntry[]; playerId: number };

function TeamList({ team, members, playerId }: TeamListProps): JSX.Element {
  const people = members.filter(({ isBot }) => !isBot);
  const bots = members.length - people.length;
  return (
    <section>
      <h2 class={TEAM_CLASSES[team]}>
        {TEAM_NAMES[team]} {members.length}/{TEAM_SIZE}
      </h2>
      <ul>
        {people.map((member) => (
          <li key={member.id} class={member.id === playerId ? "self" : undefined}>
            {member.name}
          </li>
        ))}
      </ul>
      {bots > 0 && <p class="bots">{bots === 1 ? "1 bot" : `${bots} bots`}</p>}
    </section>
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
