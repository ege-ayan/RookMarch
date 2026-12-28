import { NightPhase } from "@rookmarch/shared/night/night-state";
import { TEAMS, Team } from "@rookmarch/shared/team";
import { describe, expect, it } from "vitest";

import { cueFor, Scene } from "#/audio/programme.ts";
import { ANTHEMS, COLOSSUS, GRAVEYARD, ONSLAUGHT, THEME } from "#/audio/tracks.ts";

const BATTLE = { scene: Scene.battle, team: Team.axis, secondsPlayed: 0, secondsLeft: 900, progress: 0 } as const;

describe("the programme", () => {
  it("has an anthem of its own for every team", () => {
    expect(new Set(TEAMS.map((team) => ANTHEMS[team].url)).size).toBe(TEAMS.length);
    expect(cueFor({ scene: Scene.menu })?.track).toBe(THEME);
    for (const team of TEAMS) {
      expect(cueFor({ scene: Scene.lobby, team })?.track).toBe(ANTHEMS[team]);
    }
  });

  it("begins a battle with the anthem, and then leaves it silent for a while", () => {
    const anthem = ANTHEMS[Team.axis];
    expect(cueFor(BATTLE)?.track).toBe(anthem);
    expect(cueFor({ ...BATTLE, secondsPlayed: 20 })?.from).toBe(20);
    expect(cueFor({ ...BATTLE, secondsPlayed: anthem.seconds + 10 })).toBeNull();
    expect(cueFor({ ...BATTLE, secondsPlayed: anthem.seconds + 155 })?.from).toBeCloseTo(5);
  });

  it("does not fall silent any more when a battle is nearly over", () => {
    const silent = { ...BATTLE, secondsPlayed: 120 };
    expect(cueFor(silent)).toBeNull();
    expect(cueFor({ ...silent, secondsLeft: 60 })).not.toBeNull();
    expect(cueFor({ ...silent, progress: 0.9 })).not.toBeNull();
  });

  it("celebrates the winner, whoever listens", () => {
    const { track, from } = cueFor({ scene: Scene.result, winner: Team.comintern }) ?? {};
    expect(track).toBe(ANTHEMS[Team.comintern]);
    expect(from).toBeGreaterThan(0);
  });

  it("tells the waves of a night from the rest between them", () => {
    const night = { scene: Scene.night, team: Team.allies, hasBoss: false } as const;
    expect(cueFor({ ...night, phase: NightPhase.rest })?.track).toBe(GRAVEYARD);
    expect(cueFor({ ...night, phase: NightPhase.wave })?.track).toBe(ONSLAUGHT);
    expect(cueFor({ ...night, phase: NightPhase.dawn })?.track).toBe(ANTHEMS[Team.allies]);
  });

  it("has a piece for the bosses, which ends with their wave", () => {
    const boss = { scene: Scene.night, team: Team.allies, hasBoss: true } as const;
    expect(cueFor({ ...boss, phase: NightPhase.wave })?.track).toBe(COLOSSUS);
    expect(cueFor({ ...boss, phase: NightPhase.rest })?.track).toBe(GRAVEYARD);
  });
});
