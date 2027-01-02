import { BodyPart } from "@rookmarch/shared/combat/hit-boxes";
import { FallMeans } from "@rookmarch/shared/protocol/horde-messages";
import { HitPart, KillMeans } from "@rookmarch/shared/protocol/server-message";

/** What a shooter is told about where they have hit one of the dead. */
export function hitPartOf(part: BodyPart | null): HitPart {
  return part === BodyPart.head || part === BodyPart.sore ? HitPart.head : HitPart.body;
}

/** How one of the dead falls that was killed like this. */
export function fallMeansOf(means: KillMeans): FallMeans {
  switch (means) {
    case KillMeans.headshot:
      return FallMeans.headshot;
    case KillMeans.blade:
      return FallMeans.blade;
    case KillMeans.blast:
    case KillMeans.crush:
    case KillMeans.crash:
    case KillMeans.downed:
      return FallMeans.blast;
    case KillMeans.shot:
    case KillMeans.fall:
    case KillMeans.mauled:
      return FallMeans.shot;
  }
}
