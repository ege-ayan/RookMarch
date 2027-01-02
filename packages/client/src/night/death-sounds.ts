import type { Hearing } from "../play/spectacle.ts";
import type { Happenings } from "./dead-bodies.ts";
import { Cry } from "./dead-voices.ts";

/** Lets everybody hear how the dead fall and come apart. */
export function hearHappenings({ fallen, clanged }: Happenings, { sounds }: Pick<Hearing, "sounds">): void {
  for (const place of fallen) {
    sounds?.cry(Cry.gasp, place);
  }
  for (const place of clanged) {
    sounds?.clang(place);
  }
}
