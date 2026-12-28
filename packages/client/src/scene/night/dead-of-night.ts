import { hourOf, Twist } from "@rookmarch/shared/night/waves";
import { Color, MathUtils } from "three";

import type { NightAir } from "../climates.ts";

/** What decides how far one sees among the dead. */
export type NightSky = {
  wave: number;
  twist: Twist;
  /** Whoever has eaten carrots sees further. */
  hasNightEyes: boolean;
};

type Mood = { haze: string; zenith: string; moonlight: readonly [number, number, number]; metres: number };

/** Each hour of the night has a light of its own. `metres` is where the haze hides everything. */
const MOODS: readonly Mood[] = [
  { haze: "#141a26", zenith: "#04060c", moonlight: [0.085, 0.11, 0.18], metres: 66 },
  { haze: "#1f1a2c", zenith: "#08060f", moonlight: [0.12, 0.1, 0.19], metres: 66 },
  { haze: "#112622", zenith: "#03090a", moonlight: [0.07, 0.14, 0.15], metres: 60 },
  { haze: "#2a1c14", zenith: "#0c0604", moonlight: [0.17, 0.12, 0.1], metres: 68 },
  { haze: "#101a3a", zenith: "#03051a", moonlight: [0.09, 0.13, 0.27], metres: 78 },
  { haze: "#33170c", zenith: "#100402", moonlight: [0.2, 0.1, 0.07], metres: 64 },
  { haze: "#16283f", zenith: "#040a16", moonlight: [0.12, 0.19, 0.27], metres: 72 },
  { haze: "#1e2620", zenith: "#060a07", moonlight: [0.12, 0.15, 0.12], metres: 66 },
  { haze: "#2c3b4c", zenith: "#0a121c", moonlight: [0.2, 0.25, 0.31], metres: 62 },
  { haze: "#3a1420", zenith: "#12040a", moonlight: [0.22, 0.11, 0.14], metres: 72 },
];
const FIRST_MOOD: Mood = { haze: "#141a26", zenith: "#04060c", moonlight: [0.085, 0.11, 0.18], metres: 66 };

const FOG = { metres: 26, haze: new Color("#39404a") } as const;
const BLACKOUT = { metres: 44, moonlight: 0.45 } as const;
const NIGHT_EYES = { metres: 1.4, moonlight: 1.7 } as const;
/** Things begin to fade at this share of the way to where they are hidden. */
const FADES_FROM = 0.2;
/** What is left after a second of the difference to what the air is to become. */
const LEFT_PER_SECOND = 0.35;

export type NightWeather = NightAir & { metres: readonly [from: number, to: number] };

/** The air of a night among the dead. It changes slowly from one hour to the next. */
export class DeadOfNight {
  readonly #haze = new Color(FIRST_MOOD.haze);
  readonly #zenith = new Color(FIRST_MOOD.zenith);
  readonly #moonlight = new Color(...FIRST_MOOD.moonlight);
  #metres = FIRST_MOOD.metres;

  advance({ wave, twist, hasNightEyes }: NightSky, seconds: number): NightWeather {
    const mood = MOODS[hourOf(Math.max(1, wave)) - 1] ?? FIRST_MOOD;
    const share = 1 - LEFT_PER_SECOND ** seconds;
    const isFoggy = twist === Twist.fog;
    const isBlack = twist === Twist.blackout;
    const brightness = (isBlack ? BLACKOUT.moonlight : 1) * (hasNightEyes ? NIGHT_EYES.moonlight : 1);
    const clear = isBlack ? BLACKOUT.metres : mood.metres;
    const metres = (isFoggy ? FOG.metres : clear) * (hasNightEyes ? NIGHT_EYES.metres : 1);
    this.#haze.lerp(isFoggy ? FOG.haze : new Color(mood.haze), share);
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
