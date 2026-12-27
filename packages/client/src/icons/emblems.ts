import { Team } from "@rookmarch/shared/team";

import { crossOutline, starOutline } from "../scene/solid/decal.ts";

/** Shapes of plain colours one over the other, in a square from -10 to 10. */
export type Emblem = readonly { path: string; color: string }[];

/** What each side painted on its tanks and aircraft, on a ground of its own colour. */
export const EMBLEMS: Readonly<Record<Team, Emblem>> = {
  /** The white star in a ring that every vehicle carried in Normandy. */
  [Team.allies]: [
    { path: disc(10), color: "#3f4a26" },
    { path: disc(9), color: "#ece6d2" },
    { path: disc(7.6), color: "#3f4a26" },
    { path: polygon(starOutline(7.4)), color: "#ece6d2" },
  ],
  /** The beam cross. */
  [Team.axis]: [
    { path: disc(10), color: "#3c4347" },
    { path: polygon(crossOutline(8, 3.6)), color: "#ece6d2" },
    { path: polygon(crossOutline(8, 2)), color: "#17191b" },
  ],
  /** The red star with an edge of gold. */
  [Team.comintern]: [
    { path: disc(10), color: "#4a1c16" },
    { path: polygon(starOutline(9.4)), color: "#e9bd45" },
    { path: polygon(starOutline(7.4)), color: "#c22a1f" },
  ],
};

/** On paper y goes down, and in models up. */
function polygon(corners: readonly (readonly [number, number])[]): string {
  return `M${corners.map(([x, y]) => `${x.toFixed(2)} ${(-y).toFixed(2)}`).join("L")}z`;
}

function disc(radius: number): string {
  return `M${-radius} 0a${radius} ${radius} 0 1 0 ${radius * 2} 0a${radius} ${radius} 0 1 0 ${-radius * 2} 0z`;
}
