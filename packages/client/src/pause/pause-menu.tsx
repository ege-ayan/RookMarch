import { mapOf } from "@rookmarch/shared/maps/maps";
import { teamsOf } from "@rookmarch/shared/maps/stage";
import { OrderType, type RoomOrder } from "@rookmarch/shared/protocol/room-messages";
import { SIDES, Side } from "@rookmarch/shared/room-plan";
import { isAgainstTheDead, Mode } from "@rookmarch/shared/rules";
import type { Standings } from "@rookmarch/shared/standings";
import type { JSX } from "preact";
import { useState } from "preact/hooks";

import type { HudState } from "../hud/hud-state.ts";
import { Armament } from "../loadouts/armament.tsx";
import { SlotTiles } from "../loadouts/slot-tiles.tsx";
import type { Lineup, RoomState } from "../play/match.ts";
import { InviteButton } from "../room/invite-button.tsx";
import { TeamPanel } from "../room/team-panel.tsx";
import type { Settings } from "../settings/settings.ts";
import { MatchCard } from "./match-card.tsx";

/** What stands beside the ways out of the pause. */
const Page = { match: "match", weapons: "weapons", players: "players" } as const;
type Page = (typeof Page)[keyof typeof Page];

type PauseMenuProps = {
  code: string;
  room: RoomState;
  lineup: Lineup;
  hud: HudState | null;
  standings: Standings | null;
  settings: Settings;
  order: (order: RoomOrder) => void;
  onSettingsChange: (settings: Settings) => void;
  onPlay: () => void;
  onOpenSettings: () => void;
  onLeave: () => void;
};

/** Over a match while the mouse is free. Nothing waits for whoever is here. */
export function PauseMenu(props: PauseMenuProps): JSX.Element {
  const { code, room, lineup, settings, hud, onSettingsChange } = props;
  const { plan } = room;
  const { mode } = plan.settings;
  const [page, setPage] = useState<Page>(Page.match);
  const isTogether = isAgainstTheDead(mode);
  // In football everybody has the same.
  const hasLoadouts = mode !== Mode.football;
  const teams = teamsOf(mapOf(lineup.map));
  const own = teams[plan.members.find(({ id }) => id === plan.selfId)?.side ?? Side.west];
  const turnTo = (wanted: Page): void => {
    setPage(page === wanted ? Page.match : wanted);
  };
  return (
    <main class="pause">
      <nav class="ways" aria-label="Menu">
        <h1>Menu</h1>
        <p>{isTogether ? "The dead do not wait for you" : "The battle goes on without you"}</p>
        <button type="button" class="primary" onClick={props.onPlay}>
          {hud?.deployment?.isBeginning === true ? "Play" : "Back into battle"}
        </button>
        {hasLoadouts && (
          <Way
            name="Change weapons"
            isOpen={page === Page.weapons}
            onClick={() => {
              turnTo(Page.weapons);
            }}
          />
        )}
        <Way
          name={isTogether ? "Players" : "Players and sides"}
          isOpen={page === Page.players}
          onClick={() => {
            turnTo(Page.players);
          }}
        />
        <InviteButton code={code} label="Invite friends" />
        <button type="button" onClick={props.onOpenSettings}>
          Settings
        </button>
        <button type="button" onClick={props.onLeave}>
          Leave the room
        </button>
        {plan.hostId === plan.selfId && (
          <EndButton
            onEnd={() => {
              props.order({ order: OrderType.gather });
            }}
          />
        )}
      </nav>
      {page === Page.match && (
        <MatchCard plan={plan} lineup={lineup} hud={hud} standings={props.standings}>
          {hasLoadouts && (
            <section>
              <h3>Your next life</h3>
              <SlotTiles team={own} kept={settings} onChange={onSettingsChange} />
            </section>
          )}
        </MatchCard>
      )}
      {page === Page.weapons && (
        <section class="card weapons" aria-label="Weapons">
          <h2>Who you are</h2>
          <SlotTiles team={own} kept={settings} onChange={onSettingsChange} />
          <h2>What you carry</h2>
          <Armament team={own} kept={settings} onChange={onSettingsChange} />
          <p>You have it at once near the start, and otherwise with your next life</p>
        </section>
      )}
      {page === Page.players && (
        <div class="both-sides">
          {(isTogether ? [Side.west] : SIDES).map((side) => (
            <TeamPanel
              key={side}
              code={code}
              side={side}
              team={teams[side]}
              plan={plan}
              players={lineup.players}
              order={props.order}
            />
          ))}
        </div>
      )}
    </main>
  );
}

function Way({ name, isOpen, onClick }: { name: string; isOpen: boolean; onClick: () => void }): JSX.Element {
  return (
    <button type="button" aria-expanded={isOpen} onClick={onClick}>
      {name}
    </button>
  );
}

/** Asks once more, as it ends the match for everybody in it. */
function EndButton({ onEnd }: { onEnd: () => void }): JSX.Element {
  const [isAsking, setIsAsking] = useState(false);
  return (
    <button
      type="button"
      class={isAsking ? "sure" : undefined}
      onClick={() => {
        if (isAsking) {
          onEnd();
        } else {
          setIsAsking(true);
        }
      }}
      onBlur={() => {
        setIsAsking(false);
      }}
    >
      {isAsking ? "Yes, end it for everybody" : "End the match for all"}
    </button>
  );
}
