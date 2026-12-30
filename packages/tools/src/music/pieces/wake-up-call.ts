import { duel, riff, solo } from "../band.ts";
import { anvil, choir, heart, horns, rise, shout, telephone, trombones } from "../instruments.ts";
import { type Beat, beat } from "../kit.ts";
import { DRUMS, SEATS } from "../orchestra.ts";
import type { Piece } from "../piece.ts";
import { chugs, harmony, picked, powered } from "../riff.ts";
import { blows, chords, held, melody, type Score, shifted, stabs, swelling } from "../score.ts";

/** One ring of all telephones: two bells, very fast, for half a bar and a bit. */
const RING = picked(melody("E6:0.125 G#6:0.125".concat(" E6:0.125 G#6:0.125".repeat(9)), 0.9), 0.125);
const RIFF = powered(
  melody(
    `E2:0.5 _E2:0.25 _E2:0.25 G2:0.5 _E2:0.25 _E2:0.25 Bb2:0.5 A2:0.5 G2:0.5 _E2:0.5 |
     E2:0.5 _E2:0.25 _E2:0.25 G2:0.5 _E2:0.25 _E2:0.25 F2:0.5 D#2:0.5 E2:0.75 _E2:0.25`,
    1,
  ),
);
const CORRIDOR = chords("Em:4 Em:4 C:4 B:4 Em:4 Am:4 F:4 B:4");
/** Good morning. Good morning. */
const CALL = melody(
  `B4:1 E5:1 G5:2 | F#5:1 E5:1 D#5:2 | E5:1.5 G5:0.5 C6:2 | B5:4 |
   B4:1 E5:1 B5:2 | A5:1 G5:1 E5:2 | F5:2 A5:1 C6:1 | B5:2 D#6:2`,
  0.95,
);
const RUN = melody(
  `E5:1 G5:1 B5:1 G5:1 | E5:1 F#5:1 G5:2 | C6:1 B5:1 G5:1 E5:1 | D#5:2 F#5:2 |
   E5:1 B5:1 E6:1 B5:1 | C6:1 A5:1 E5:1 A5:1 | F5:1 A5:1 C6:1 A5:1 | B5:2 D#6:2`,
  0.9,
);
const E_MINOR = "E F# G A B C D#";
const SLEEP = chords("Em:8 F:8 Em:8 B:8");

const HIT: Beat = { crash: "X...............", splash: "X..............." };
const RUSH: Beat = { kick: "X.xxX.x.X.xxX.x.", snare: "....X.......X...", ride: "X.x.X.x.X.x.X.x." };
const STAIRS: Beat = { kick: "X.xxX.xxX.xxX.xx", snare: "..X...X...X...X.", china: "X...X...X...X..." };
const HEAVY: Beat = { kick: "X.....X...X.....", snare: "........X.......", china: "X...X...X...X..." };
const TUMBLE: Beat = {
  kick: "X.X.X.X.XXXXXXXX",
  snare: "XXXX........X.X.",
  high: "....XXXX........",
  floor: "........XXXX.X.X",
};

/** Every telephone of the house rings, and everybody gets up. */
export const wakeUpCall: Piece = {
  beatsPerMinute: 178,
  beatsPerBar: 4,
  bars: 56,
  write(score) {
    ringing(score);
    rushing(score, 4);
    rushing(score, 8);
    calling(score, 12);
    rushing(score, 20);
    rushing(score, 24);
    score.play(shout, SEATS.shouts, 20, blows("....X.......X...", 52, 8));
    sleeping(score);
    running(score);
    calling(score, 44);
    score.play(choir, SEATS.choir, 44, held(CORRIDOR, 64, 1));
    rushing(score, 52);
    for (const bar of [8, 16, 24, 40, 48, 54]) {
      score.play(telephone, SEATS.telephone, bar, RING);
    }
  },
};

/** At first there are only the telephones, and a heart. */
function ringing(score: Score): void {
  score.play(telephone, { ...SEATS.telephone, gain: 0.34 }, 0, RING);
  score.play(telephone, { ...SEATS.telephone, gain: 0.34, pan: -0.5 }, 1, RING);
  score.play(telephone, { ...SEATS.telephone, gain: 0.36, pan: 0.1 }, 2, RING);
  score.play(heart, SEATS.bigDrum, 0, blows("X..x....X..x....", 29, 4));
  score.play(rise, SEATS.air, 1, melody("C5:12", 1));
  riff(score, 2, swelling(chugs(chords("Em:8"), "xxxxxxxxxxxxxxxx", 40, 1), 0.3, 1));
  beat(score, 3, { snare: "x.x.x.x.xxxxXXXX", kick: "X...X...X.X.XXXX" }, { from: 0.5, to: 1.1 });
}

function rushing(score: Score, bar: number): void {
  riff(score, bar, RIFF);
  riff(score, bar + 2, RIFF);
  beat(score, bar, HIT);
  beat(score, bar, RUSH, { times: 3 });
  beat(score, bar + 3, TUMBLE);
}

function calling(score: Score, bar: number): void {
  riff(score, bar, chugs(CORRIDOR, "X.xxX.xxX.xxX.xx", 38, 1));
  solo(score, bar, CALL);
  score.play(horns, SEATS.horns, bar, shifted(CALL, -12));
  score.play(trombones, SEATS.trombones, bar, shifted(CALL, -24));
  beat(score, bar, HIT);
  beat(score, bar + 4, HIT);
  beat(score, bar, STAIRS, { times: 7 });
  beat(score, bar + 7, TUMBLE);
}

/** Five more minutes. */
function sleeping(score: Score): void {
  riff(score, 28, chugs(SLEEP, "X.....X...X-....", 38, 1));
  score.play(choir, SEATS.choir, 28, swelling(held(SLEEP, 59, 0.9), 0.5, 1.2));
  score.play(anvil, { ...SEATS.anvil, gain: 0.3 }, 28, blows("X...x...X...x...", DRUMS.anvil + 7, 8));
  score.play(rise, SEATS.air, 34, melody("C5:8", 1));
  beat(score, 28, HIT, { times: 6 });
  beat(score, 28, HEAVY, { times: 7 });
  beat(score, 35, TUMBLE);
}

function running(score: Score): void {
  riff(score, 36, chugs(CORRIDOR, "X..xxxxxX.xxX.xx", 38, 1));
  duel(score, 36, picked(RUN, 0.25), picked(harmony(RUN, E_MINOR, 2), 0.25));
  score.play(choir, SEATS.choir, 36, stabs(held(CORRIDOR, 64, 1), [0, 1.5, 3], 0.6));
  beat(score, 36, HIT);
  beat(score, 40, HIT);
  beat(score, 36, STAIRS, { times: 7 });
  beat(score, 43, TUMBLE);
}
