import { mirrored } from "../solid/mirrored.ts";
import {
  airframe,
  BLACK,
  blades,
  FRAME,
  GLASS,
  GREEN,
  GREY,
  invasionStripes,
  OLIVE,
  onNose,
  type PlaneModel,
  redSideStar,
  redWingStar,
  sideCross,
  spinner,
  WHEELS,
  wingCross,
  wingStar,
} from "./plane-parts.ts";

/** The P-51: a bubble canopy, and a scoop for the radiator under its belly. */
export const MUSTANG: PlaneModel = {
  airframe: [
    ...airframe(OLIVE, 4.6),
    ...spinner(OLIVE.nose),
    { from: [-2.8, -8.6, 0], to: [2.8, -5.4, 17], color: OLIVE.belly },
    { from: [-2.2, -8.2, -0.4], to: [2.2, -5.8, 0], color: BLACK },
    { from: [-2.8, 5, -7], to: [2.8, 8, 8], color: GLASS },
    { from: [-2.2, 8, -4], to: [2.2, 9, 5], color: GLASS },
    { from: [-3, 5, -4.4], to: [3, 8.4, -3.8], color: FRAME },
    { from: [-2, 4.4, 8], to: [2, 5.4, 26], color: OLIVE.top },
    ...invasionStripes(),
    ...wingStar(35, -1.6, -1),
    ...wingStar(-35, -1.6, -1),
  ],
  propellers: onNose(16),
  blades: blades(4, 16),
  wheels: WHEELS,
};

/** The Bf 109: narrow, with a small, angular canopy. */
export const MESSERSCHMITT: PlaneModel = {
  airframe: [
    ...airframe(GREY, 3.8),
    ...spinner(GREY.nose),
    { from: [-3.4, -5.4, -38], to: [3.4, -4.4, -26], color: GREY.nose },
    { from: [-2.4, 5, -6], to: [2.4, 8, 5], color: GLASS },
    { from: [-2.6, 5, -2.6], to: [2.6, 8.2, -2], color: FRAME },
    { from: [-2.6, 5, 1.4], to: [2.6, 8.2, 2], color: FRAME },
    { from: [-2.4, 8, -4], to: [2.4, 8.3, 5], color: FRAME },
    { from: [-2.2, 4.4, 5], to: [2.2, 7, 14], color: GREY.top },
    { from: [-3.9, -4.5, 27], to: [3.9, 4.5, 30], color: GREY.nose },
    // Dark patches over the light paint.
    { from: [-16, -1.8, -10], to: [-10, -1.7, 8], color: GREY.dark },
    { from: [16, -1.8, -10], to: [22, -1.7, 8], color: GREY.dark },
    ...wingCross(35, -1.6, -1),
    ...wingCross(-35, -1.6, -1),
    ...sideCross(3.8, 0.4, 20).flatMap(mirrored),
  ],
  propellers: onNose(15),
  blades: blades(2, 15),
  wheels: WHEELS,
};

/** The Yak-9: slender, with its radiator under the pilot and a canopy that leaves the back free. */
export const YAK_9: PlaneModel = {
  airframe: [
    ...airframe(GREEN, 4.1),
    ...spinner(GREEN.nose),
    { from: [-2, -5.6, -39], to: [2, -4.4, -30], color: GREEN.belly },
    { from: [-2.6, -7.8, -4], to: [2.6, -5.4, 11], color: GREEN.belly },
    { from: [-2, -7.4, -4.4], to: [2, -5.8, -4], color: BLACK },
    { from: [-2.6, 5, -7], to: [2.6, 8.2, 9], color: GLASS },
    { from: [-2.8, 5, -3.6], to: [2.8, 8.4, -3], color: FRAME },
    { from: [-2.8, 5, 3.4], to: [2.8, 8.4, 4], color: FRAME },
    { from: [-2, 4.4, 9], to: [2, 5.6, 24], color: GREEN.top },
    // The rudder in the colour of its regiment.
    { from: [-0.8, 0, 44.4], to: [0.8, 14.2, 49.2], color: GREEN.nose },
    ...mirrored({ from: [11, -1.8, -10.6], to: [18, -1.7, 8.6], color: GREEN.dark }),
    { from: [-4.2, -1.6, 13], to: [4.2, 4.5, 16], color: GREEN.dark },
    ...redWingStar(36, -1.6, -1),
    ...redWingStar(-36, -1.6, -1),
    ...redSideStar(3.8, 0.6, 21).flatMap(mirrored),
  ],
  propellers: onNose(15),
  blades: blades(4, 15),
  wheels: WHEELS,
};
