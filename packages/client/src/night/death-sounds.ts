import { NightSound } from "../audio/night-voices.ts";
import type { Hearing } from "../play/spectacle.ts";
import type { Happenings } from "./dead-bodies.ts";
import { Cry } from "./dead-voices.ts";

/** Lets everybody hear how the dead fall and come apart. */
export function hearHappenings(
  { fallen, clanged, landed, struck, shattered }: Happenings,
  { sounds }: Pick<Hearing, "sounds">,
): void {
  for (const place of fallen) {
    sounds?.cry(Cry.gasp, place);
  }
  for (const place of clanged) {
    sounds?.clang(place);
  }
  for (const { place } of landed) {
    sounds?.night(NightSound.quake, place);
  }
  // However many it goes through, it is one flash.
  const [first] = struck;
  if (first !== undefined) {
    sounds?.night(NightSound.zap, first);
  }
  for (const place of shattered) {
    sounds?.night(NightSound.shatter, place);
  }
}
