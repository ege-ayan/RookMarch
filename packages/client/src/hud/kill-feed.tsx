import { KillMeans } from "@rookmarch/shared/protocol/server-message";
import type { Team } from "@rookmarch/shared/team";
import type { VehicleModel } from "@rookmarch/shared/vehicles/vehicle-model";
import type { ComponentChildren, JSX } from "preact";

import { TITLE_LOOKS } from "../honours/title-looks.ts";
import { EmblemIcon, Icon } from "../icons/icon.tsx";
import { BOLT, BOMB, EXPLOSION, OPEN_DOOR } from "../icons/pixel-icons.ts";
import { vehicleOutline } from "../icons/vehicle-outlines.ts";
import { meansOutline, vehicleArmedWith, weaponOutline } from "../icons/weapon-outlines.ts";
import {
  type FeedEntry,
  type Goal,
  HudNewsKind,
  type Kill,
  type KillParty,
  type RecentNews,
  type Wreck,
} from "./hud-news.ts";
import { BOON_NAMES } from "./night-words.ts";
import { TEAM_CLASSES, TEAM_NAMES } from "./team-names.ts";
import { vehicleName } from "./vehicle-names.ts";
import { WEAPON_NAMES } from "./weapon-names.ts";

const DEEDS: Readonly<Record<KillMeans, string>> = {
  [KillMeans.shot]: "shot",
  [KillMeans.headshot]: "shot in the head",
  [KillMeans.blast]: "blew up",
  [KillMeans.crush]: "ran over",
  [KillMeans.downed]: "shot down",
  [KillMeans.crash]: "crashed",
  [KillMeans.blade]: "cut down",
  [KillMeans.fall]: "fell too far",
  [KillMeans.mauled]: "got",
};

/** What has happened to everybody, the newest last. */
export function KillFeed({ feed }: Pick<RecentNews, "feed">): JSX.Element {
  return (
    <ol class="kills">
      {feed.map((entry) => (
        <FeedLine key={entry.number} entry={entry} />
      ))}
    </ol>
  );
}

function FeedLine({ entry }: { entry: FeedEntry }): JSX.Element {
  switch (entry.kind) {
    case HudNewsKind.door:
      return (
        <li>
          <Icon outline={OPEN_DOOR} name="Open" /> {entry.name}
        </li>
      );
    case HudNewsKind.boon: {
      const { name, effect } = BOON_NAMES[entry.boon];
      return (
        <li>
          <span class="honour">{name}</span> {effect}
        </li>
      );
    }
    case HudNewsKind.engine:
      return (
        <li>
          <Icon outline={BOLT} name="Started" /> {entry.name}
        </li>
      );
    case HudNewsKind.zone:
      return (
        <li>
          <span class={TEAM_CLASSES[entry.team]}>
            <EmblemIcon team={entry.team} /> {TEAM_NAMES[entry.team]}
          </span>{" "}
          took {entry.name}
        </li>
      );
    case HudNewsKind.goal:
      return <GoalLine goal={entry} />;
    case HudNewsKind.title: {
      const { name, icon } = TITLE_LOOKS[entry.title];
      return (
        <Line isOwn={entry.party.isSelf} isAgainstSelf={false}>
          <Party party={entry.party} />
          <Icon outline={icon} name="is now the" />
          <span class="honour">{name}</span>
        </Line>
      );
    }
    case HudNewsKind.wreck:
      return <WreckLine wreck={entry} />;
    case HudNewsKind.kill:
      return <KillLine kill={entry} />;
  }
}

function GoalLine({ goal: { team, scorer, isOwnGoal } }: { goal: Goal }): JSX.Element {
  const isSelf = scorer?.isSelf === true;
  return (
    <Line isOwn={isSelf && !isOwnGoal} isAgainstSelf={isSelf && isOwnGoal}>
      {scorer !== null && <Party party={scorer} />}
      <Icon outline={BOMB} name={isOwnGoal ? "scored an own goal for" : "scored for"} />
      <span class={TEAM_CLASSES[team]}>
        <EmblemIcon team={team} /> {TEAM_NAMES[team]}
      </span>
    </Line>
  );
}

function KillLine({ kill }: { kill: Kill }): JSX.Element {
  const { killer, victim } = kill;
  return (
    <Line isOwn={killer.isSelf} isAgainstSelf={victim.isSelf}>
      {!isAlone(kill) && <Party party={killer} />}
      <Manner kill={kill} />
      <Party party={victim} />
    </Line>
  );
}

/** Nobody else had a part in it. */
export function isAlone({ killer, victim, means }: Kill): boolean {
  return means === KillMeans.crash || means === KillMeans.fall || (killer.isSelf && victim.isSelf);
}

/** With what and how somebody was killed. */
export function Manner({ kill: { means, weapon, ridden } }: { kill: Kill }): JSX.Element {
  const sign = meansOutline(means, weapon);
  const isRunOver = means === KillMeans.crush && ridden !== null;
  return (
    <>
      {weapon !== null && <Icon outline={weaponOutline(weapon)} name={nameOfArms(weapon)} />}
      {isRunOver && <Icon outline={vehicleOutline(ridden)} name={vehicleName(ridden)} />}
      {sign !== null && <Icon outline={sign} name={DEEDS[means]} />}
    </>
  );
}

/** Those of a vehicle are known by that. */
export function nameOfArms(weapon: NonNullable<Kill["weapon"]>): string {
  const vehicle = vehicleArmedWith(weapon);
  return vehicle === null ? WEAPON_NAMES[weapon] : `${vehicleName(vehicle)}, ${WEAPON_NAMES[weapon]}`;
}

function WreckLine({ wreck: { killer, vehicle, weapon } }: { wreck: Wreck }): JSX.Element {
  return (
    <Line isOwn={killer.isSelf} isAgainstSelf={false}>
      <Party party={killer} />
      {weapon !== null && <Icon outline={weaponOutline(weapon)} name={nameOfArms(weapon)} />}
      <Icon outline={EXPLOSION} name="destroyed" />
      <Vehicle model={vehicle} team={vehicle.make} />
    </Line>
  );
}

function Vehicle({ model, team }: { model: VehicleModel; team: Team }): JSX.Element {
  return (
    <span class={TEAM_CLASSES[team]}>
      <Icon outline={vehicleOutline(model)} name="" /> {vehicleName(model)}
    </span>
  );
}

type LineProps = { isOwn: boolean; isAgainstSelf: boolean; children: ComponentChildren };

function Line({ isOwn, isAgainstSelf, children }: LineProps): JSX.Element {
  const part = isAgainstSelf ? "suffered" : "done";
  return <li class={isOwn || isAgainstSelf ? part : undefined}>{children}</li>;
}

function Party({ party: { name, team, isSelf } }: { party: KillParty }): JSX.Element {
  return <span class={team === null ? "undead" : TEAM_CLASSES[team]}>{isSelf ? "You" : name}</span>;
}
