import { Filter, RATE, seeded } from "./signal.ts";
import type { Stereo } from "./stage.ts";

/** What a horn lets through, in hertz. */
const HORN = { low: 380, high: 2900, rings: 1150 } as const;
/** A record turns 78 times in a minute, and is never quite round. */
const TURN_SECONDS = 60 / 78;
const WOW = { samples: 26, scratchedAt: 0.31 } as const;
const CLICKS_PER_SECOND = 7;

/** Plays a recording on a gramophone that has seen better days, from one corner of a room. */
export function onGramophone([left, right]: Stereo): Stereo {
  const random = seeded(1944);
  const [low, high, ring] = [new Filter(), new Filter(), new Filter()];
  const { length } = left;
  const heard = new Float64Array(length);
  let click = 0;
  for (let index = 0; index < length; index += 1) {
    const turn = (index / RATE / TURN_SECONDS) % 1;
    const from = (index + Math.round(WOW.samples * Math.sin(turn * Math.PI * 2)) + length) % length;
    const played = Math.tanh(((left[from] ?? 0) + (right[from] ?? 0)) * 1.5);
    const isScratched = Math.abs(turn - WOW.scratchedAt) < 0.0008;
    if (isScratched || random() < CLICKS_PER_SECOND / RATE) {
      click = (random() - 0.5) * (isScratched ? 0.5 : 0.7);
    }
    click *= 0.9;
    const dusty = played + click + (random() - 0.5) * 0.03;
    const narrow = low.split(high.split(dusty, HORN.low, 0.8).high, HORN.high, 0.9).low;
    heard[index] = Math.tanh((narrow + ring.split(narrow, HORN.rings, 3).band * 0.5) * 1.1) * 0.8;
  }
  return [heard, heard.slice()];
}
