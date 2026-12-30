import { duel, riff } from "../band.ts";
import { bell, choir, horns, rise, strings, trombones, soprano as voice } from "../instruments.ts";
import { type Beat, beat } from "../kit.ts";
import { SEATS } from "../orchestra.ts";
import type { Piece } from "../piece.ts";
import { chugs, harmony, picked } from "../riff.ts";
import { chords, held, melody, type Score, shifted, swelling } from "../score.ts";

/** An aria of somebody who has not been asked for an encore. */
const ARIA = melody(
  `A5:2 D6:1 | C#6:2 D6:1 | E6:1 F6:1 E6:1 | D6:3 |
   Bb5:2 D6:1 | G6:2 F6:1 | E6:1 C#6:1 A5:1 | D6:3 |
   F6:2 E6:1 | D6:2 A5:1 | Bb5:1 C6:1 D6:1 | A5:3 |
   G5:1 Bb5:1 D6:1 | F6:1 E6:1 C#6:1 | D6:3 | A5:3`,
  0.95,
);
const STAGE = chords("Dm:3 A:3 A:3 Dm:3 Bb:3 Gm:3 A:3 Dm:3 Bb:3 Dm:3 Gm:3 Dm:3 Gm:3 A:3 Dm:3 A:3");
/** No lamp survives this. */
const HIGH_NOTE = melody("A5:3 | C#6:3 | E6:3 | A6:12", 1);
const HOLD = chords("Bb:6 Gm:6 A:12");
const D_HARSH = "D E F G A Bb C#";

const HIT: Beat = { crash: "X...........", splash: "X..........." };
const WALTZ: Beat = { kick: "X...x...x...", snare: "....X...X...", ride: "X...x...x..." };
const FURY: Beat = { kick: "X.xxX.xxX.xx", snare: "....X...X...", china: "X...X...X..." };
const TUMBLE: Beat = { kick: "X...X...XXXX", snare: "XXXXX.......", middle: "....XXXX....", floor: "........XXXX" };

/** The curtain rises over an empty hall, and she sings anyway. */
export const soprano: Piece = {
  beatsPerMinute: 176,
  beatsPerBar: 3,
  bars: 72,
  write(score) {
    curtain(score);
    act(score, 16, "X...xxx.xxx.");
    beat(score, 16, WALTZ, { times: 15 });
    highNote(score);
    act(score, 40, "X.xxX.xxX.xx");
    beat(score, 40, FURY, { times: 15 });
    score.play(choir, SEATS.choir, 40, held(STAGE, 62, 1));
    duel(score, 40, picked(shifted(ARIA, -12), 0.5), picked(harmony(shifted(ARIA, -12), D_HARSH, -2), 0.5));
    act(score, 56, "X.xxX.xxX.xx");
    beat(score, 56, FURY, { times: 15 });
    score.play(trombones, SEATS.trombones, 56, shifted(ARIA, -24));
  },
};

function curtain(score: Score): void {
  score.play(voice, { ...SEATS.diva, hall: 0.9 }, 0, ARIA);
  score.play(strings, SEATS.violins, 0, held(STAGE, 62, 0.6));
  score.play(bell, SEATS.bells, 0, melody("D3:6", 0.8));
  score.play(rise, SEATS.air, 12, melody("C5:12", 1));
  beat(score, 8, { kick: "x...........", floor: "....o...o..." }, { times: 7, from: 0.6, to: 1.1 });
  beat(score, 15, TUMBLE);
}

function act(score: Score, bar: number, rhythm: string): void {
  riff(score, bar, chugs(STAGE, rhythm, 33, 1));
  score.play(voice, SEATS.diva, bar, ARIA);
  score.play(horns, SEATS.horns, bar, shifted(ARIA, -12));
  score.play(strings, SEATS.violins, bar, held(STAGE, 74, 0.7));
  beat(score, bar, HIT);
  beat(score, bar + 8, HIT);
  beat(score, bar + 15, TUMBLE);
}

function highNote(score: Score): void {
  score.play(voice, { ...SEATS.diva, gain: 0.75 }, 32, HIGH_NOTE);
  score.play(voice, { ...SEATS.diva, gain: 0.4, pan: -0.5 }, 35, melody("A5:12", 1));
  score.play(choir, SEATS.choir, 32, swelling(held(HOLD, 60, 1), 0.4, 1.4));
  riff(score, 32, swelling(chugs(HOLD, "xxxxxxxxxxxx", 33, 1), 0.4, 1.1));
  score.play(rise, SEATS.air, 35, melody("C5:12", 1));
  beat(score, 32, { kick: "X...X...X...", floor: "x.x.x.x.x.x." }, { times: 7, from: 0.5, to: 1.2 });
  beat(score, 39, TUMBLE);
}
