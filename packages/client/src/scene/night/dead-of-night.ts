import { Omen } from "@rookmarch/shared/night/omens";
import { actOf } from "@rookmarch/shared/night/waves";
import { Color, MathUtils } from "three";

import type { NightAir } from "../climates.ts";

/** What decides how far one sees among the dead. */
export type NightSky = {
  wave: number;
  omen: Omen;
  /** Whoever has had a White Lady sees further. */
  hasNightEyes: boolean;
};

type Mood = { haze: string; zenith: string; moonlight: readonly [number, number, number]; metres: number };

/** Each act of the night has a light of its own. `metres` is where the haze hides everything. */
const MOODS: readonly Mood[] = [
  // Snow and a moon.
  { haze: "#05080e", zenith: "#020308", moonlight: [0.03, 0.042, 0.075], metres: 46 },
  // Old wallpaper by candlelight.
  { haze: "#070a07", zenith: "#020302", moonlight: [0.03, 0.044, 0.038], metres: 38 },
  // Something burns in the kitchen.
  { haze: "#100704", zenith: "#060201", moonlight: [0.07, 0.038, 0.03], metres: 42 },
  { haze: "#0b0610", zenith: "#040208", moonlight: [0.05, 0.036, 0.075], metres: 44 },
];
const FIRST_MOOD: Mood = { haze: "#05080e", zenith: "#020308", moonlight: [0.03, 0.042, 0.075], metres: 46 };

/** What the light turns into while the night does something to everybody. What is left out stays as it is. */
const OMEN_MOODS: Readonly<Partial<Record<Omen, Mood>>> = {
  [Omen.darkness]: { haze: "#030406", zenith: "#010102", moonlight: [0.007, 0.009, 0.016], metres: 30 },
  // As beautiful as nobody will see it again.
  [Omen.falseDawn]: { haze: "#d9a37c", zenith: "#7f9cc0", moonlight: [0.95, 0.78, 0.62], metres: 190 },
  [Omen.highNote]: { haze: "#1a0610", zenith: "#0a0207", moonlight: [0.05, 0.012, 0.028], metres: 34 },
  [Omen.spades]: { haze: "#0d0a16", zenith: "#05040a", moonlight: [0.045, 0.04, 0.1], metres: 44 },
  [Omen.clubs]: { haze: "#0a130c", zenith: "#040704", moonlight: [0.032, 0.08, 0.045], metres: 44 },
  [Omen.hearts]: { haze: "#1f080a", zenith: "#0c0203", moonlight: [0.14, 0.03, 0.035], metres: 44 },
  [Omen.diamonds]: { haze: "#0c141c", zenith: "#04070a", moonlight: [0.07, 0.1, 0.14], metres: 50 },
};
const NIGHT_EYES = { metres: 1.5, moonlight: 3.2 } as const;
/** Things begin to fade at this share of the way to where they are hidden. */
const FADES_FROM = 0.12;
/** What is left after a second of the difference to what the air is to become. */
const LEFT_PER_SECOND = 0.06;
/** The sun takes its time. */
const LEFT_OF_DAWN_PER_SECOND = 0.6;

export type NightWeather = NightAir & { metres: readonly [from: number, to: number] };

/** The air of a night among the dead. It changes from one act to the next. */
export class DeadOfNight {
  readonly #haze = new Color(FIRST_MOOD.haze);
  readonly #zenith = new Color(FIRST_MOOD.zenith);
  readonly #moonlight = new Color(...FIRST_MOOD.moonlight);
  #metres = FIRST_MOOD.metres;

  advance({ wave, omen, hasNightEyes }: NightSky, seconds: number): NightWeather {
    const mood = OMEN_MOODS[omen] ?? MOODS[actOf(wave) - 1] ?? FIRST_MOOD;
    const share = 1 - (omen === Omen.falseDawn ? LEFT_OF_DAWN_PER_SECOND : LEFT_PER_SECOND) ** seconds;
    const brightness = hasNightEyes ? NIGHT_EYES.moonlight : 1;
    const metres = mood.metres * (hasNightEyes ? NIGHT_EYES.metres : 1);
    this.#haze.lerp(new Color(mood.haze), share);
    this.#zenith.lerp(new Color(mood.zenith), share);
    this.#moonlight.lerp(new Color(...mood.moonlight).multiplyScalar(brightness), share);
    this.#metres = MathUtils.lerp(this.#metres, metres, share);
    return {
      haze: hexOf(this.#haze),
      air: { zenith: hexOf(this.#zenith), glow: "#000000", shade: 0 },
      moonlight: hexOf(this.#moonlight),
      metres: [this.#metres * FADES_FROM, this.#metres],
    };
  }
}

function hexOf(color: Color): string {
  return `#${color.getHexString()}`;
}
