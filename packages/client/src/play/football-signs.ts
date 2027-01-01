import { GOAL, goalOf } from "@rookmarch/shared/football/pitch";
import type { GameMap } from "@rookmarch/shared/maps/game-map";
import { teamsOf } from "@rookmarch/shared/maps/stage";
import type { Position } from "@rookmarch/shared/movement/collision";
import { SIDES } from "@rookmarch/shared/room-plan";
import type { Team } from "@rookmarch/shared/team";

import type { ShownBall } from "./ball-in-play.ts";
import type { Tagged } from "./cast.ts";
import { TagLook } from "./name-tags.ts";

/** Below those of everything else, and of everybody who has pointed something out. */
const FIRST_ID = -5000;
const ABOVE = { bomb: 2.2, goal: 2.5 } as const;
/** Nobody has to be told how far away it is when they are right at it, in metres. */
const AT_BOMB = 12;

/** Where the bomb is, also for whoever does not see it, and which goal is whose. */
export function footballSigns(ball: ShownBall | null, map: GameMap, team: Team, eyes: Position): Tagged[] {
  const teams = teamsOf(map);
  const goals = SIDES.map((side): Tagged => {
    const [x, y, z] = goalOf(side);
    const isOwn = teams[side] === team;
    return {
      id: FIRST_ID - 1 - side,
      name: isOwn ? "Our goal" : "Their goal",
      place: [x, y + GOAL.height + ABOVE.goal, z],
      look: isOwn ? TagLook.ownZone : TagLook.enemyZone,
    };
  });
  if (ball === null) {
    return goals;
  }
  const [x, y, z] = ball.place;
  const metres = Math.hypot(x - eyes[0], z - eyes[2]);
  const name = metres < AT_BOMB ? "Bomb" : `Bomb ${Math.round(metres)} m`;
  return [...goals, { id: FIRST_ID, name, place: [x, y + ABOVE.bomb, z], look: TagLook.beacon }];
}
