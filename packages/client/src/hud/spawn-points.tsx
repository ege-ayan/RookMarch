import { BASE_POINT } from "@rookmarch/shared/spawn-points";
import type { Team } from "@rookmarch/shared/team";
import type { JSX } from "preact";

import { EmblemIcon, Icon } from "../icons/icon.tsx";
import { chevrons } from "../icons/medal-icons.ts";
import { HOLDER_COLORS } from "../scene/zones/holder.ts";
import type { HudPoint } from "./hud-state.ts";
import { STRONGHOLDS } from "./stronghold-looks.ts";

const FRONT_SIGN = chevrons(2);

type SpawnPointsProps = { points: readonly HudPoint[]; team: Team; onChoose: (point: number) => void };

/** Over the map: everywhere that the player could come in. */
export function SpawnPoints({ points, team, onChoose }: SpawnPointsProps): JSX.Element | null {
  return points.length === 0 ? null : (
    <ul class="spawn-points" aria-label="Where to come in">
      {points.map((point) => (
        <li key={point.number} style={{ "--x": point.x, "--y": point.y, "--side": HOLDER_COLORS[point.holder] }}>
          <button
            type="button"
            aria-pressed={point.isChosen}
            aria-label={point.kind === null && point.name.length === 1 ? `Zone ${point.name}` : point.name}
            disabled={!point.isOpen}
            onClick={() => {
              onChoose(point.number);
            }}
          >
            <PointSign point={point} team={team} />
          </button>
        </li>
      ))}
    </ul>
  );
}

function PointSign({ point: { number, kind, name, isFront }, team }: { point: HudPoint; team: Team }): JSX.Element {
  if (number === BASE_POINT) {
    return <EmblemIcon team={team} />;
  }
  if (isFront) {
    return <Icon outline={FRONT_SIGN} name="" />;
  }
  return kind === null ? <span>{name}</span> : <Icon outline={STRONGHOLDS[kind].icon} name="" />;
}
