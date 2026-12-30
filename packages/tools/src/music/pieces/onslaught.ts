import { duel, riff, solo } from "../band.ts";
import { anvil, choir, horns, rise, shout, trombones, tuba } from "../instruments.ts";
import { type Beat, beat } from "../kit.ts";
import { DRUMS, SEATS } from "../orchestra.ts";
import type { Piece } from "../piece.ts";
import { arpeggio, chugs, harmony, picked, powered } from "../riff.ts";
import { blows, chords, held, melody, type Score, shifted, stabs, swelling } from "../score.ts";

const D_DARK = "D Eb F G A Bb C";

/** Half a step above the root, it bites. */
const RIFF = powered(
  melody(
    `_D2:0.25 _D2:0.25 _D2:0.25 _D2:0.25 Eb2:0.5 _D2:0.25 _D2:0.25 _D2:0.25 _D2:0.25 F2:0.5 Eb2:0.5 _D2:0.25 _D2:0.25 |
     _D2:0.25 _D2:0.25 _D2:0.25 _D2:0.25 G#2:0.5 G2:0.5 F2:0.5 _D2:0.25 _D2:0.25 Eb2:1`,
    1,
  ),
);
const CHASE_CHORDS = chords("Dm:4 Dm:4 Eb:4 Dm:4 Dm:4 Bb:4 Eb:4 A:4");
const CRY = melody(
  `D4:3 Eb4:1 | D4:2 A3:2 | Bb3:3 G3:1 | A3:4 |
   D4:3 F4:1 | F4:2 D4:2 | Eb4:2 G4:2 | A4:2 C#4:2`,
  0.95,
);
const FLIGHT = melody(
  `A5:1.5 Bb5:0.5 A5:1 F5:1 | D5:2 F5:2 | G5:1.5 Bb5:0.5 G5:1 Eb5:1 | F5:4 |
   A5:1.5 Bb5:0.5 A5:1 D5:1 | D6:2 Bb5:2 | Bb5:1 G5:1 Eb5:1 G5:1 | A5:2 C#6:2`,
  0.9,
);
const BREATH = chords("Dm:8 Eb:8 Bb:8 A:8");

const HIT: Beat = { crash: "X...............", splash: "X..............." };
/** Two feet on the kick drum, and no time to think. */
const THRASH: Beat = { kick: "X.xxX.xxX.xxX.xx", snare: "..X...X...X...X.", ride: "X.x.X.x.X.x.X.x." };
const STORM: Beat = { kick: "XxXxXxXxXxXxXxXx", snare: "....X.......X...", china: "X...X...X...X..." };
const BLAST: Beat = { kick: "X.X.X.X.X.X.X.X.", snare: ".X.X.X.X.X.X.X.X", ride: "X...X...X...X..." };
const DROP: Beat = { kick: "X..X..X...X.....", snare: "........X.......", china: "X...X...X...X..." };
const TUMBLE: Beat = {
  kick: "XxXxXxXxXxXxXxXx",
  snare: "XXXXXX..........",
  high: "......XXXX......",
  middle: "..........XXX...",
  floor: ".............XXX",
};

/** While a wave of the dead comes. */
export const onslaught: Piece = {
  beatsPerMinute: 188,
  beatsPerBar: 4,
  bars: 60,
  write(score) {
    teeth(score, 0);
    teeth(score, 4);
    teeth(score, 8);
    score.play(anvil, SEATS.anvil, 0, blows("....X.......X..x", DRUMS.anvil, 12));
    cry(score);
    flight(score);
    breath(score);
    teeth(score, 36);
    teeth(score, 40);
    sweeps(score, 36);
    everything(score);
    teeth(score, 52);
    teeth(score, 56);
    score.play(
      choir,
      SEATS.choir,
      52,
      stabs(held(chords("Dm:4 Eb:4 Dm:4 Eb:4 Dm:4 Eb:4 Dm:4 A:4"), 64, 1), [0, 2.5], 0.8),
    );
  },
};

function teeth(score: Score, bar: number): void {
  riff(score, bar, RIFF);
  riff(score, bar + 2, RIFF);
  beat(score, bar, HIT);
  beat(score, bar, THRASH, { times: 3 });
  beat(score, bar + 3, TUMBLE);
}

function cry(score: Score): void {
  riff(score, 12, chugs(CHASE_CHORDS, "X..xxxxxX.xxX.xx", 38, 1));
  solo(score, 12, CRY);
  score.play(horns, SEATS.horns, 12, CRY);
  score.play(trombones, SEATS.trombones, 12, shifted(CRY, -12));
  score.play(tuba, SEATS.tuba, 12, shifted(CRY, -24));
  beat(score, 12, HIT);
  beat(score, 16, HIT);
  beat(score, 12, STORM, { times: 7 });
  beat(score, 19, TUMBLE);
}

/** Two guitars run, as fast as fingers can. */
function flight(score: Score): void {
  riff(score, 20, chugs(CHASE_CHORDS, "X.xxX.xxX.xxX.xx", 38, 1));
  duel(score, 20, picked(FLIGHT, 0.25), picked(harmony(FLIGHT, D_DARK, -2), 0.25));
  score.play(choir, SEATS.choir, 20, held(CHASE_CHORDS, 60, 0.7));
  beat(score, 20, HIT, { times: 4 });
  beat(score, 20, THRASH, { times: 4 });
  beat(score, 24, BLAST, { times: 3 });
  beat(score, 27, TUMBLE);
}

/** For a moment it stands still, and that is worse. */
function breath(score: Score): void {
  riff(score, 28, chugs(BREATH, "X.....X...X-..xx", 38, 1));
  score.play(choir, SEATS.choir, 28, swelling(held(BREATH, 60, 0.95), 0.6, 1.3));
  score.play(shout, SEATS.shouts, 28, blows("........X.......", 57, 7));
  score.play(rise, SEATS.air, 32, melody("C5:16", 1));
  beat(score, 28, HIT, { times: 6 });
  beat(score, 28, DROP, { times: 6 });
  beat(score, 34, { kick: "X...X...X...X...", snare: "x...x...x.x.x.x.", floor: "X.x.X.x.X.x.X.x." }, { from: 0.7 });
  beat(score, 35, { kick: "XXXXXXXXXXXXXXXX", snare: "xxxxxxxxXXXXXXXX" }, { from: 0.6, to: 1.1 });
}

function sweeps(score: Score, bar: number): void {
  const changes = chords("Dm:4 Dm:4 Dm:4 Eb:4 Dm:4 Dm:4 Bb:4 A:4");
  duel(
    score,
    bar,
    arpeggio(changes, { order: [0, 1, 2, 3, 4, 5, 4, 3, 2, 1, 2, 3, 4, 3, 2, 1], beats: 0.25, from: 62, force: 0.9 }),
    arpeggio(changes, { order: [3, 2, 4, 3, 5, 4, 3, 2, 4, 3, 2, 1, 3, 2, 1, 0], beats: 0.25, from: 57, force: 0.85 }),
  );
}

function everything(score: Score): void {
  riff(score, 44, chugs(CHASE_CHORDS, "X..xxxxxX.xxX.xx", 38, 1));
  score.play(horns, SEATS.horns, 44, CRY);
  score.play(trombones, SEATS.trombones, 44, shifted(CRY, -12));
  score.play(choir, SEATS.choir, 44, held(CHASE_CHORDS, 64, 1));
  duel(score, 44, FLIGHT, shifted(CRY, 12));
  beat(score, 44, HIT, { times: 7 });
  beat(score, 44, STORM, { times: 7 });
  beat(score, 51, TUMBLE);
}
