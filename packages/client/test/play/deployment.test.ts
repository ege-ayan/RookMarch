import { MORTAIN } from "@rookmarch/shared/maps/mortain/mortain";
import { Team } from "@rookmarch/shared/team";
import { type Arrival, arrivalIn, type Stock } from "@rookmarch/shared/vehicles/arrival";
import { VehicleKind } from "@rookmarch/shared/vehicles/seats";
import { TankKind } from "@rookmarch/shared/vehicles/tank-kinds";
import { describe, expect, it } from "vitest";

import { Deployment, type Depot } from "#/play/deployment.ts";

const TIGER = { type: VehicleKind.tank, kind: TankKind.heavy, make: Team.axis } as const;
const PANZER = { type: VehicleKind.tank, kind: TankKind.medium, make: Team.axis } as const;
const stocks: Stock[] = [
  { model: PANZER, ready: 2, total: 2, nextAt: null },
  { model: TIGER, ready: 0, total: 1, nextAt: 600 },
];

const zone = { flag: Team.axis, raised: 1, isHeld: true, isContested: false };

function depotWith(change: Partial<Depot>): Depot {
  const nothing = (): void => undefined;
  const flags = { zones: [zone, { ...zone, flag: Team.allies }], strongholds: [] };
  const state = { map: MORTAIN, team: Team.axis, stocks, isBeginning: false, isWaiting: true };
  return { ...flags, ...state, book: nothing, comeInAt: nothing, ...change };
}

describe("choosing how to go into battle", () => {
  it("means nothing while there is nothing to choose", () => {
    const deployment = new Deployment();
    expect(deployment.choose(1)).toBe(false);
    expect(deployment.hud(() => 0)).toBeNull();
  });

  it("counts from going on foot, and tells the server at once", () => {
    const booked: Arrival[] = [];
    const deployment = new Deployment();
    deployment.offer(depotWith({ isBeginning: true, book: (arrival) => booked.push(arrival) }));
    expect([3, 1, 4].map((number) => deployment.choose(number))).toEqual([true, true, false]);
    expect(booked).toEqual([arrivalIn(TIGER), null]);
    expect(deployment.isOnFoot).toBe(true);
  });

  it("shows what is chosen, and how long it takes until there is another one", () => {
    const deployment = new Deployment();
    deployment.offer(depotWith({}));
    deployment.choose(3);
    const choices = deployment.hud((tick) => tick / 60)?.choices ?? [];
    expect(choices.map(({ isChosen }) => isChosen)).toEqual([false, false, true]);
    expect(choices.map(({ secondsToNext }) => secondsToNext)).toEqual([null, null, 10]);
    deployment.forget();
    expect(deployment.isOnFoot).toBe(true);
  });

  it("offers the places that the team holds, but none to those who are in the battle already", () => {
    const deployment = new Deployment();
    deployment.offer(depotWith({}));
    const points = deployment.hud(() => 0)?.points ?? [];
    expect(points.map(({ name, isOpen, isChosen }) => ({ name, isOpen, isChosen }))).toEqual([
      { name: "Base", isOpen: true, isChosen: true },
      { name: "A", isOpen: true, isChosen: false },
      { name: "B", isOpen: false, isChosen: false },
      { name: "Front", isOpen: true, isChosen: false },
    ]);
    deployment.offer(depotWith({ isWaiting: false }));
    expect(deployment.hud(() => 0)?.points).toEqual([]);
  });

  it("goes to a zone on foot only, and from the base in a vehicle", () => {
    const told: (Arrival | number)[] = [];
    const calls = { book: (arrival: Arrival) => told.push(arrival), comeInAt: (point: number) => told.push(point) };
    const deployment = new Deployment();
    const chosen = () => deployment.hud(() => 0)?.points.find(({ isChosen }) => isChosen)?.name;
    deployment.offer(depotWith(calls));
    deployment.choose(2);
    deployment.chooseAt(2);
    deployment.chooseAt(1);
    expect(chosen()).toBe("Base");
    expect(deployment.hud(() => 0)?.points.filter(({ isOpen }) => isOpen)).toHaveLength(1);
    deployment.choose(1);
    deployment.chooseAt(1);
    expect(chosen()).toBe("A");
    deployment.choose(3);
    expect(chosen()).toBe("Base");
    expect(told).toEqual([arrivalIn(PANZER), null, 1, arrivalIn(TIGER), 0]);
  });

  it("comes in at the base while the chosen zone is fought over, and there again after that", () => {
    const deployment = new Deployment();
    const chosen = () => deployment.hud(() => 0)?.points.find(({ isChosen }) => isChosen)?.name;
    deployment.offer(depotWith({}));
    deployment.chooseAt(1);
    deployment.forget();
    deployment.offer(depotWith({ zones: [{ ...zone, isContested: true }] }));
    expect(chosen()).toBe("Base");
    deployment.offer(depotWith({}));
    expect(chosen()).toBe("A");
    deployment.reset();
    expect(chosen()).toBe("Base");
  });
});
