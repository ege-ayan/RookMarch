import { duel, riff, solo } from "../band.ts";
import {
  anvil,
  bell,
  bigDrum,
  choir,
  horns,
  rise,
  shout,
  telephone,
  trombones,
  trumpets,
  tuba,
} from "../instruments.ts";
import { type Beat, beat } from "../kit.ts";
import { DRUMS, SEATS } from "../orchestra.ts";
import type { Piece } from "../piece.ts";
import { chugs, harmony, picked, powered } from "../riff.ts";
import { blows, chords, held, melody, type Score, shifted, swelling } from "../score.ts";

/** What has been sung over the dead for seven hundred years. This time they sing it themselves. */
const DAY_OF_WRATH = melody(
  `F4:1 E4:1 F4:1 D4:1 | E4:1 C4:1 D4:2 | F4:1 F4:1 G4:1 F4:1 | E4:1 D4:1 C4:1 E4:1 |
   F4:1 E4:1 D4:2 | A4:1 A4:1 G4:1 A4:1 | Bb4:1 A4:1 G4:1 E4:1 | F4:2 C#4:2`,
  1,
);
const GRAVES = chords("Dm:4 Am:4 F:4 C:4 Dm:4 Am:4 Gm:4 A:4");
const RIFF = powered(
  melody(
    `D2:0.5 _D2:0.25 _D2:0.25 D2:0.25 _D2:0.25 F2:0.5 _D2:0.25 _D2:0.25 E2:0.5 _D2:0.25 _D2:0.25 C2:0.5 |
     D2:0.5 _D2:0.25 _D2:0.25 D2:0.25 _D2:0.25 G#2:0.5 G2:0.5 F2:0.5 E2:0.5 C#2:0.5`,
    1,
  ),
);
/** He plays a card. */
const CARDS = chords("Dm:8 Bb:8 Gm:8 A:8");
const TRUMP = melody(
  `D5:1.5 A4:0.5 D5:1 F5:1 | E5:2 C#5:2 | D5:1.5 F5:0.5 Bb5:2 | A5:4 |
   G5:1.5 F5:0.5 G5:1 Bb5:1 | A5:1 F5:1 D5:2 | E5:1 F5:1 G5:1 E5:1 | A5:2 C#6:2`,
  0.95,
);
const TRUMP_CHORDS = chords("Dm:4 A:4 Bb:4 F:4 Gm:4 Dm:4 Edim:4 A:4");
const D_HARSH = "D E F G A Bb C#";
const RING = picked(melody("D6:0.125 F#6:0.125".concat(" D6:0.125 F#6:0.125".repeat(7)), 0.9), 0.125);

const HIT: Beat = { crash: "X...............", splash: "X..............." };
const PARADE: Beat = { snare: "X.xxX.xxX.x.xxxx", kick: "X.......X......." };
const GALLOP: Beat = { kick: "X.xxX.xxX.xxX.xx", snare: "....X.......X...", ride: "X...X...X...X..." };
const STORM: Beat = { kick: "XxXxXxXxXxXxXxXx", snare: "..X...X...X...X.", china: "X...X...X...X..." };
const DEAL: Beat = { kick: "X.......X.....X.", snare: "........X.......", china: "X.......X......." };
const TUMBLE: Beat = {
  kick: "XxXxXxXxXxXxXxXx",
  snare: "XXXXXX..........",
  high: "......XXXX......",
  middle: "..........XXX...",
  floor: ".............XXX",
};

/** The field marshal has one hand left, and does not mean to lose it. */
export const lastHand: Piece = {
  beatsPerMinute: 168,
  beatsPerBar: 4,
  bars: 64,
  write(score) {
    parade(score);
    grinding(score, 8);
    wrath(score, 16, GALLOP);
    dealing(score);
    trump(score, 32);
    grinding(score, 40);
    score.play(shout, SEATS.shouts, 40, blows("X.......X.......", 50, 8));
    wrath(score, 48, STORM);
    score.play(trumpets, SEATS.trumpets, 48, shifted(DAY_OF_WRATH, 12));
    trump(score, 56);
    score.play(choir, SEATS.choir, 56, held(TRUMP_CHORDS, 64, 1));
  },
};

/** They fall in, in what is left of their boots. */
function parade(score: Score): void {
  score.play(choir, { ...SEATS.choir, gain: 0.7 }, 0, DAY_OF_WRATH);
  score.play(choir, SEATS.choir, 0, shifted(DAY_OF_WRATH, -12));
  score.play(bell, SEATS.bells, 0, melody("D3:8 | A2:8 | D3:8 | Bb2:8", 1));
  score.play(bigDrum, SEATS.bigDrum, 0, blows("X.......X.......", DRUMS.big - 3, 8));
  score.play(rise, SEATS.air, 6, melody("C5:8", 1));
  riff(score, 4, swelling(chugs(chords("Dm:16"), "X.......x.x.xxxx", 38, 1), 0.5, 1));
  beat(score, 0, PARADE, { times: 7, from: 0.5, to: 1.1 });
  beat(score, 7, TUMBLE);
}

function grinding(score: Score, bar: number): void {
  for (const step of [0, 2, 4, 6]) {
    riff(score, bar + step, RIFF);
  }
  score.play(anvil, SEATS.anvil, bar, blows("....X.......X..x", DRUMS.anvil - 5, 8));
  score.play(telephone, SEATS.telephone, bar + 3, RING);
  beat(score, bar, HIT);
  beat(score, bar + 4, HIT);
  beat(score, bar, GALLOP, { times: 7 });
  beat(score, bar + 7, TUMBLE);
}

function wrath(score: Score, bar: number, drums: Beat): void {
  riff(score, bar, chugs(GRAVES, "X.xxX.xxX.xxX.xx", 36, 1));
  score.play(choir, SEATS.choir, bar, DAY_OF_WRATH);
  score.play(horns, SEATS.horns, bar, DAY_OF_WRATH);
  score.play(trombones, SEATS.trombones, bar, shifted(DAY_OF_WRATH, -12));
  score.play(tuba, SEATS.tuba, bar, shifted(DAY_OF_WRATH, -24));
  duel(score, bar, picked(shifted(DAY_OF_WRATH, 12), 0.25), picked(shifted(DAY_OF_WRATH, 24), 0.25));
  beat(score, bar, HIT);
  beat(score, bar + 4, HIT);
  beat(score, bar, drums, { times: 7 });
  beat(score, bar + 7, TUMBLE);
}

/** One card at a time, face down, and everybody watches his hand. */
function dealing(score: Score): void {
  riff(score, 24, chugs(CARDS, "X.....X.......-.", 36, 1));
  score.play(choir, SEATS.choir, 24, swelling(held(CARDS, 57, 1), 0.5, 1.3));
  score.play(bell, SEATS.bells, 24, melody("D3:8 | Bb2:8 | G2:8 | A2:8", 1));
  score.play(rise, SEATS.air, 30, melody("C5:8", 1));
  beat(score, 24, HIT, { times: 6 });
  beat(score, 24, DEAL, { times: 7 });
  beat(score, 31, TUMBLE);
}

function trump(score: Score, bar: number): void {
  riff(score, bar, chugs(TRUMP_CHORDS, "X..xxxxxX.xxX.xx", 36, 1));
  solo(score, bar, TRUMP);
  duel(score, bar, picked(TRUMP, 0.5), picked(harmony(TRUMP, D_HARSH, 2), 0.5));
  score.play(horns, SEATS.horns, bar, shifted(TRUMP, -12));
  score.play(trombones, SEATS.trombones, bar, shifted(TRUMP, -24));
  beat(score, bar, HIT);
  beat(score, bar + 4, HIT);
  beat(score, bar, STORM, { times: 7 });
  beat(score, bar + 7, TUMBLE);
}
