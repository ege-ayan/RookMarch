import { Difficulty } from "@rookmarch/shared/room-plan";

/** From the least talented bot of a difficulty to the most talented one. */
type Range = readonly [worst: number, best: number];

/** How well a bot plays. */
export type Skill = {
  /** How long it takes to shoot at someone who comes into sight. */
  reactionTicks: Range;
  /** How far its hand drifts, in radians. */
  unsteadiness: Range;
  /** How fast it turns against a regular. */
  turning: number;
  /** How far it notices people, in metres. */
  sight: number;
  /** How long it waits between two shots or bursts against a regular. */
  pause: number;
  /** How often it throws a grenade after someone who gets behind something. */
  throwChance: number;
};

export const SKILLS: Readonly<Record<Difficulty, Skill>> = {
  [Difficulty.recruit]: {
    reactionTicks: [85, 60],
    unsteadiness: [0.26, 0.18],
    turning: 0.6,
    sight: 65,
    pause: 1.8,
    throwChance: 0.1,
  },
  [Difficulty.regular]: {
    reactionTicks: [48, 26],
    unsteadiness: [0.14, 0.075],
    turning: 1,
    sight: 85,
    pause: 1,
    throwChance: 0.3,
  },
  [Difficulty.veteran]: {
    reactionTicks: [26, 17],
    unsteadiness: [0.075, 0.046],
    turning: 1.3,
    sight: 95,
    pause: 0.7,
    throwChance: 0.5,
  },
  [Difficulty.ace]: {
    reactionTicks: [15, 9],
    unsteadiness: [0.034, 0.02],
    turning: 1.8,
    sight: 120,
    pause: 0.42,
    throwChance: 0.7,
  },
};

/** What a talent from 0 to 1 makes of a range. */
export function between([worst, best]: Range, talent: number): number {
  return worst + (best - worst) * talent;
}
