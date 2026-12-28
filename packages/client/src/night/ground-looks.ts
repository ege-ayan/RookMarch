import type { Position } from "@rookmarch/shared/movement/collision";
import { PUDDLE_METRES, PuddleKind } from "@rookmarch/shared/night/puddles";
import { Color } from "three";

import type { Burst } from "../scene/effects/effects-view.ts";
import type { Light } from "../scene/night/night-light.ts";
import type { ShownPuddle } from "../scene/night/pools-view.ts";
import { emberBurst, mistBurst } from "./engine-looks.ts";
import { bubbleBurst } from "./gore-looks.ts";

type PuddleLook = { metres: number; color: Color; perSecond: number; burst: (place: Position) => Burst };

const PUDDLES: Readonly<Record<PuddleKind, PuddleLook>> = {
  [PuddleKind.bile]: look(5, "#6fd02a", 0.55, 16, bubbleBurst),
  [PuddleKind.fire]: look(8, "#ff5a1a", 1, 34, emberBurst),
  [PuddleKind.frost]: look(5, "#8fd4ff", 0.4, 7, mistBurst),
  [PuddleKind.blaze]: look(9, "#ffa03a", 1.1, 44, emberBurst),
};

function look(
  metres: number,
  color: string,
  strength: number,
  perSecond: number,
  burst: PuddleLook["burst"],
): PuddleLook {
  return { metres, color: new Color(color).multiplyScalar(strength), perSecond, burst };
}

export function puddleLight({ kind, place: [x, y, z] }: ShownPuddle): Light {
  const { metres, color } = PUDDLES[kind];
  return { place: [x, y + 0.5, z], metres, color };
}

/** What rises from each of them: bubbles, flames or mist. */
export function puddleBursts(puddles: readonly ShownPuddle[], seconds: number): Burst[] {
  return puddles
    .filter(({ kind }) => Math.random() < seconds * PUDDLES[kind].perSecond)
    .map(({ kind, place: [x, y, z] }) => {
      const [turn, away] = [Math.random() * Math.PI * 2, Math.sqrt(Math.random()) * PUDDLE_METRES[kind]];
      return PUDDLES[kind].burst([x + Math.cos(turn) * away, y + 0.08, z + Math.sin(turn) * away]);
    });
}
