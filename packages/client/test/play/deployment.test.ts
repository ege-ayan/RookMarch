import { Team } from "@rookmarch/shared/team";
import { type Arrival, arrivalIn, type Stock } from "@rookmarch/shared/vehicles/arrival";
import { VehicleKind } from "@rookmarch/shared/vehicles/seats";
import { TankKind } from "@rookmarch/shared/vehicles/tank-kinds";
import { describe, expect, it } from "vitest";

import { Deployment } from "#/play/deployment.ts";

const TIGER = { type: VehicleKind.tank, kind: TankKind.heavy, make: Team.axis } as const;
const PANZER = { type: VehicleKind.tank, kind: TankKind.medium, make: Team.axis } as const;
const stocks: Stock[] = [
  { model: PANZER, ready: 2, total: 2, nextAt: null },
  { model: TIGER, ready: 0, total: 1, nextAt: 600 },
];

describe("choosing how to go into battle", () => {
  it("means nothing while there is nothing to choose", () => {
    const deployment = new Deployment();
    expect(deployment.choose(1)).toBe(false);
    expect(deployment.hud(() => 0)).toBeNull();
  });

  it("counts from going on foot, and tells the server at once", () => {
    const booked: Arrival[] = [];
    const deployment = new Deployment();
    deployment.offer({ stocks, isBeginning: true, book: (arrival) => booked.push(arrival) });
    expect([3, 1, 4].map((number) => deployment.choose(number))).toEqual([true, true, false]);
    expect(booked).toEqual([arrivalIn(TIGER), null]);
    expect(deployment.isOnFoot).toBe(true);
  });

  it("shows what is chosen, and how long it takes until there is another one", () => {
    const deployment = new Deployment();
    deployment.offer({ stocks, isBeginning: false, book: () => undefined });
    deployment.choose(3);
    const choices = deployment.hud((tick) => tick / 60)?.choices ?? [];
    expect(choices.map(({ isChosen }) => isChosen)).toEqual([false, false, true]);
    expect(choices.map(({ secondsToNext }) => secondsToNext)).toEqual([null, null, 10]);
    deployment.forget();
    expect(deployment.isOnFoot).toBe(true);
  });
});
