import type { GunPose, VehiclePoses } from "@rookmarch/shared/protocol/poses";
import { Team } from "@rookmarch/shared/team";
import { GunKind } from "@rookmarch/shared/vehicles/fixed-gun";
import { PlaneKind } from "@rookmarch/shared/vehicles/plane-kinds";
import { type Berth, Seat, VehicleKind } from "@rookmarch/shared/vehicles/seats";
import { TankKind } from "@rookmarch/shared/vehicles/tank-kinds";
import { planeModel, tankModel, type VehicleModel } from "@rookmarch/shared/vehicles/vehicle-model";

type Names<Kind extends number> = Readonly<Record<Kind, Readonly<Record<Team, string>>>>;

const TANKS: Names<TankKind> = {
  [TankKind.medium]: { [Team.allies]: "Sherman", [Team.axis]: "Panzer IV", [Team.comintern]: "T-34" },
  [TankKind.heavy]: { [Team.allies]: "Pershing", [Team.axis]: "Tiger", [Team.comintern]: "IS-2" },
  [TankKind.flak]: { [Team.allies]: "Skink", [Team.axis]: "Wirbelwind", [Team.comintern]: "ZSU-37" },
};
const PLANES: Names<PlaneKind> = {
  [PlaneKind.fighter]: { [Team.allies]: "Mustang", [Team.axis]: "Messerschmitt", [Team.comintern]: "Yak-9" },
  [PlaneKind.interceptor]: { [Team.allies]: "Lightning", [Team.axis]: "Focke-Wulf", [Team.comintern]: "La-5" },
  [PlaneKind.diveBomber]: { [Team.allies]: "Dauntless", [Team.axis]: "Stuka", [Team.comintern]: "Il-2" },
};
const GUNS: Names<GunKind> = {
  [GunKind.flak]: { [Team.allies]: "Bofors gun", [Team.axis]: "flak gun", [Team.comintern]: "61-K gun" },
  [GunKind.machineGun]: { [Team.allies]: "Browning machine gun", [Team.axis]: "MG 42", [Team.comintern]: "Maxim gun" },
  [GunKind.heavy]: { [Team.allies]: "90 mm gun", [Team.axis]: "88 mm gun", [Team.comintern]: "85 mm gun" },
};

export function vehicleName(model: VehicleModel): string {
  return model.type === VehicleKind.tank ? TANKS[model.kind][model.make] : PLANES[model.kind][model.make];
}

/** The vehicle that somebody would get into. */
export function berthName(berth: Berth, { tanks, planes }: VehiclePoses): string {
  const tank = berth.seat === Seat.driver ? tanks.find(({ id }) => id === berth.tankId) : undefined;
  const plane = berth.seat === Seat.pilot ? planes.find(({ id }) => id === berth.planeId) : undefined;
  if (tank !== undefined) {
    return vehicleName(tankModel(tank));
  }
  return plane === undefined ? "" : vehicleName(planeModel(plane));
}

/** What pressing the key does for someone who stands beside a free seat. Null while it is not known. */
export function boardingHint(berth: Berth, { tanks, planes, guns }: VehiclePoses): string | null {
  switch (berth.seat) {
    case Seat.driver:
    case Seat.gunner: {
      const tank = tanks.find(({ id }) => id === berth.tankId);
      const task = berth.seat === Seat.driver ? "drive" : "man the machine gun";
      return tank === undefined ? null : `Get into the ${vehicleName(tankModel(tank))} to ${task}`;
    }
    case Seat.pilot: {
      const plane = planes.find(({ id }) => id === berth.planeId);
      return plane === undefined ? null : `Take off in the ${PLANES[plane.kind][plane.make]}`;
    }
    case Seat.gun: {
      const gun = guns.find(({ id }) => id === berth.gunId);
      return gun === undefined ? null : `Man the ${gunName(gun)}`;
    }
  }
}

export function gunName({ kind, make }: Pick<GunPose, "kind" | "make">): string {
  return GUNS[kind][make];
}
