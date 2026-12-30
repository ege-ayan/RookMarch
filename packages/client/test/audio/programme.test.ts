import { NightPhase } from "@rookmarch/shared/night/night-state";
import { Omen } from "@rookmarch/shared/night/omens";
import { bossOf, DAWN_WAVE } from "@rookmarch/shared/night/waves";
import { TEAMS, Team } from "@rookmarch/shared/team";
import { describe, expect, it } from "vitest";

import { cueFor, Scene } from "#/audio/programme.ts";
import { ANTHEMS, DO_NOT_DISTURB, LAST_WALTZ, ONSLAUGHT, THEME, WAKE_UP_CALL } from "#/audio/tracks.ts";

const NIGHT = { scene: Scene.night, team: Team.allies, wave: 1, omen: Omen.none } as const;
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
    expect(cueFor({ ...NIGHT, phase: NightPhase.rest })?.track).toBe(LAST_WALTZ);
    expect(cueFor({ ...NIGHT, phase: NightPhase.wave })?.track).toBe(WAKE_UP_CALL);
    expect(cueFor({ ...NIGHT, phase: NightPhase.wave, wave: 5 })?.track).toBe(DO_NOT_DISTURB);
    expect(cueFor({ ...NIGHT, phase: NightPhase.wave, wave: 7 })?.track).toBe(ONSLAUGHT);
    expect(cueFor({ ...NIGHT, phase: NightPhase.dawn })?.track).toBe(ANTHEMS[Team.allies]);
  });

  it("has a piece of its own for every boss, which ends with their wave", () => {
    const bosses = Array.from({ length: DAWN_WAVE }, (_, index) => index + 1).filter((wave) => bossOf(wave) !== null);
    const pieces = bosses.map((wave) => cueFor({ ...NIGHT, phase: NightPhase.wave, wave })?.track);
    expect(new Set(pieces).size).toBe(bosses.length);
    expect(cueFor({ ...NIGHT, phase: NightPhase.rest, wave: 3 })?.track).toBe(LAST_WALTZ);
  });

  it("falls silent when the night only seems to be over", () => {
    expect(cueFor({ ...NIGHT, phase: NightPhase.wave, wave: 8, omen: Omen.falseDawn })).toBeNull();
  });
});
