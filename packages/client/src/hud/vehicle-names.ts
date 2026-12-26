import { Team } from "@rookmarch/shared/team";
import { Seat, VehicleKind } from "@rookmarch/shared/vehicles/seats";

const TANKS: Readonly<Record<Team, string>> = { [Team.allies]: "Sherman", [Team.axis]: "Panzer IV" };
const PLANES: Readonly<Record<Team, string>> = { [Team.allies]: "Mustang", [Team.axis]: "Messerschmitt" };
const FLAKS: Readonly<Record<Team, string>> = { [Team.allies]: "Bofors gun", [Team.axis]: "flak gun" };

export function vehicleName(kind: VehicleKind, team: Team): string {
  return (kind === VehicleKind.tank ? TANKS : PLANES)[team];
}

/** What pressing the key does for someone who stands beside a free seat. */
export function boardingHint(seat: Seat, team: Team): string {
  switch (seat) {
    case Seat.driver:
      return `Get into the ${TANKS[team]} to drive`;
    case Seat.gunner:
      return `Get into the ${TANKS[team]} to man the machine gun`;
    case Seat.pilot:
      return `Take off in the ${PLANES[team]}`;
    case Seat.flak:
      return `Man the ${FLAKS[team]}`;
  }
}
