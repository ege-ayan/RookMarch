import type { Position } from "@rookmarch/shared/movement/collision";
import { MathUtils } from "three";

import { ROLES, type Role } from "./figure-models.ts";
import type { CastMember } from "./film-view.ts";
import type { Player } from "./shot.ts";
import { besides, yawTowards } from "./stage-craft.ts";

/** From the hips to the neck, and from there to the eyes, in metres. */
const BODY = { torso: 0.6, eyes: 0.18 } as const;
/** How far a head turns by itself, and what share of a look over the shoulder the body takes over. */
const NECK = { turn: 1.15, nod: 0.7, body: 0.3 } as const;
/** What is left after a second of the way that a head still has to turn. */
const LEFT_PER_SECOND = 0.0008;
const BLINK = { every: 3.7, seconds: 0.13 } as const;

type Gaze = { turn: number; down: number };

/** Lets those who play somebody breathe, blink, look at each other and move their lips. */
export class Acting {
  readonly #gazes = new Map<Role, Gaze>();

  /** The next shot begins, in which everybody already looks where they look. */
  cut(): void {
    this.#gazes.clear();
  }

  /** `clock` runs on through all of the film. `mouth` is how far the lips of whoever talks are open. */
  perform(player: Player, { clock, seconds, mouth }: { clock: number; seconds: number; mouth: number }): CastMember {
    const { role, place, yaw, pose, size = 1, wears = [] } = player;
    const own = ROLES.indexOf(role) * 1.7;
    const breath = Math.sin(clock * 1.9 + own);
    const gaze = this.#look(player, seconds);
    return {
      ...{ role, place, yaw, wears, size, mouth },
      lids: (clock + own * 1.3) % (BLINK.every + (own % 1.1)) < BLINK.seconds ? 1 : 0,
      pose: {
        ...pose,
        hips: [pose.hips[0], pose.hips[1] + breath * 0.003, pose.hips[2]],
        lean: pose.lean + breath * 0.008 + mouth * 0.012,
        twist: pose.twist + gaze.turn * NECK.body,
        sway: pose.sway + Math.sin(clock * 0.7 + own) * 0.012,
        turn: pose.turn + gaze.turn * (1 - NECK.body),
        nod: pose.nod + gaze.down + mouth * 0.05,
        tilt: pose.tilt + Math.sin(clock * 0.9 + own * 2) * 0.015,
      },
    };
  }

  #look(player: Player, seconds: number): Gaze {
    const { role, looksAt } = player;
    if (looksAt === undefined) {
      return { turn: 0, down: 0 };
    }
    const wanted = gazeAt(looksAt, player);
    const before = this.#gazes.get(role) ?? wanted;
    const share = 1 - LEFT_PER_SECOND ** seconds;
    const gaze = {
      turn: before.turn + (wanted.turn - before.turn) * share,
      down: before.down + (wanted.down - before.down) * share,
    };
    this.#gazes.set(role, gaze);
    return gaze;
  }
}

function gazeAt(target: Position, player: Player): Gaze {
  const { pose, yaw } = player;
  const [x, y, z] = pose.hips;
  const eyes = besides(player, [
    x,
    y + Math.cos(pose.lean) * BODY.torso + BODY.eyes,
    z - Math.sin(pose.lean) * BODY.torso,
  ]);
  const around = yawTowards(eyes, target) - yaw - pose.twist;
  const turn = MathUtils.euclideanModulo(around + Math.PI, Math.PI * 2) - Math.PI;
  const metres = Math.hypot(target[0] - eyes[0], target[2] - eyes[2]);
  const down = Math.atan2(eyes[1] - target[1], metres) - pose.lean;
  return {
    turn: MathUtils.clamp(turn, -NECK.turn, NECK.turn) / (1 - NECK.body * 0.2),
    down: MathUtils.clamp(down, -NECK.nod, NECK.nod),
  };
}
