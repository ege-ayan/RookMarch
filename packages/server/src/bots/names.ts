import { Team } from "@rookmarch/shared/team";

/** One for each place in a team. */
const SURNAMES: Readonly<Record<Team, readonly string[]>> = {
  [Team.allies]: [
    "Miller",
    "Baker",
    "Kowalski",
    "Hayes",
    "Romano",
    "Jackson",
    "Sullivan",
    "Parker",
    "Novak",
    "Reed",
    "Garcia",
    "Collins",
  ],
  [Team.axis]: [
    "Weber",
    "Krause",
    "Vogel",
    "Hartmann",
    "Schmidt",
    "Lang",
    "Becker",
    "Winkler",
    "Brandt",
    "Keller",
    "Roth",
    "Ziegler",
  ],
  [Team.comintern]: [
    "Ivanov",
    "Petrenko",
    "Volkov",
    "Sokolova",
    "Morozov",
    "Kuznetsov",
    "Abramov",
    "Shevchenko",
    "Pavlova",
    "Orlov",
    "Bondarenko",
    "Zaitsev",
  ],
};

export function isNameOf(team: Team, name: string): boolean {
  return SURNAMES[team].includes(name);
}

/** A name of a team that none of these have yet. */
export function freeName(team: Team, taken: readonly string[]): string {
  return SURNAMES[team].find((name) => !taken.includes(name)) ?? "Recruit";
}
