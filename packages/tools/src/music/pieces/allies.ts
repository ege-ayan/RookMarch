import { duel, riff, solo, strum } from "../band.ts";
import { choir, horns, rise, shout, trombones, trumpets } from "../instruments.ts";
import { type Beat, beat } from "../kit.ts";
import { SEATS } from "../orchestra.ts";
import type { Piece } from "../piece.ts";
import { arpeggio, chugs, harmony, powered } from "../riff.ts";
import { blows, chords, held, melody, type Score, shifted, stabs, swelling } from "../score.ts";

const D_MAJOR = "D E F# G A B C#";

const CALL = melody(
  `D4:1.5 D4:0.25 D4:0.25 A4:2 | A4:1.5 A4:0.25 A4:0.25 D5:2 |
   B4:1.5 B4:0.25 B4:0.25 D5:2 | C#5:1 D5:1 E5:2`,
  0.95,
);
const CALL_CHORDS = chords("D:4 D:4 G:4 A:4");
const RIFF = powered(
  melody(
    `D2:1 _D2:0.5 F#2:0.5 G2:1 _D2:0.5 A2:0.5 | _D2:0.5 _D2:0.5 B2:1 A2:0.5 _D2:0.5 G2:0.5 F#2:0.5 |
     D2:1 _D2:0.5 F#2:0.5 G2:1 _D2:0.5 A2:0.5 | G2:1.5 B2:1.5 A2:1`,
    0.95,
  ),
);
const THEME = melody(
  `D4:1.5 E4:0.5 F#4:1 A4:1 | A4:1.5 G4:0.5 E4:2 | F#4:1.5 G4:0.5 A4:1 D5:1 | B4:3 A4:1 |
   A4:1.5 B4:0.5 A4:1 F#4:1 | G4:1.5 A4:0.5 B4:1 D5:1 | E5:1.5 D5:0.5 C#5:1 E5:1 | D5:4`,
  0.9,
);
const THEME_CHORDS = chords("D:4 A/C#:4 Bm:4 G:4 D/F#:4 G:4 Em:2 A:2 D:4");
/** It climbs out of the key, and comes home from above. */
const CLIMB = melody(
  `D5:1.5 C5:0.5 Bb4:1 F5:1 | E5:3 C5:0.5 D5:0.5 | F#5:2 E5:1 D5:1 | A4:3 A4:1 |
   D5:1.5 F5:0.5 F5:1 D5:1 | E5:1.5 G5:0.5 G5:1 E5:1 | ^A5:2 G5:1 E5:1 | E5:2 C#5:2`,
  0.95,
);
const CLIMB_CHORDS = chords("Bb:4 C:4 D:4 D/F#:4 Bb:4 C:4 A:4 A7:4");
const CLOSE = melody("D5:3 A4:1 | B4:1 D5:1 C#5:1 E5:1 | ^D5:4 | r:4", 0.95);
const CLOSE_CHORDS = chords("D:4 G:2 A:2 D:4 A:4");

const HIT: Beat = { crash: "X...............", splash: "X..............." };
const ROCK: Beat = { kick: "X..xX.x.X..xX.x.", snare: "....X.......X...", hat: "X.x.X.x.X.x.X.x." };
/** Twice as fast as anybody can walk. */
const RUN: Beat = { kick: "X...X...X...X.x.", snare: "..X...X...X...X.", ride: "X.x.X.x.X.x.X.x." };
const HALF: Beat = { kick: "X.....x...x.....", snare: "........X.......", open: "X...X...X...X..." };
const TUMBLE: Beat = {
  kick: "X...X...X...X...",
  snare: "X.XXX.XX........",
  high: "........XXX.....",
  middle: "...........XX...",
  floor: ".............XXX",
};

/** Bright and quick: a brass band that found an electric socket. */
export const allies: Piece = {
  beatsPerMinute: 164,
  beatsPerBar: 4,
  bars: 48,
  write(score) {
    opening(score);
    strut(score);
    theme(score);
    climb(score);
    everyone(score);
    close(score);
  },
};

function opening(score: Score): void {
  score.play(trumpets, SEATS.trumpets, 0, CALL);
  score.play(horns, SEATS.horns, 0, shifted(CALL, -12));
  riff(score, 0, chugs(CALL_CHORDS, "X.....xxX.......", 38));
  beat(score, 0, HIT, { times: 4 });
  beat(
    score,
    0,
    { kick: "X.....XXX.......", snare: "x.xxx.x.x.xxx.x.", floor: "............X.X." },
    { times: 3, from: 0.8 },
  );
  beat(score, 3, TUMBLE);
}

function strut(score: Score): void {
  for (const bar of [4, 8]) {
    riff(score, bar, RIFF);
    beat(score, bar, HIT);
    beat(score, bar, ROCK, { times: 3 });
    beat(score, bar + 3, TUMBLE);
  }
  hey(score, 8, "....X.......X...", 3);
  solo(
    score,
    8,
    melody("A5:1.5 F#5:0.5 ^A5:2 | r:1 B5:0.5 A5:0.5 F#5:1 E5:1 | ^A5:3 D6:1 | B5:1.5 D6:1.5 ^E6:1", 0.85),
  );
}

/** The guitars tell it first, and then the trumpets cannot stand still any longer. */
function theme(score: Score): void {
  riff(score, 12, chugs(THEME_CHORDS, "X.x.x.x.X.x.x.x.", 37));
  solo(score, 12, shifted(THEME, 12));
  beat(score, 12, HIT);
  beat(score, 12, ROCK, { times: 7 });
  beat(score, 19, TUMBLE);
  chorus(score, 20);
  beat(score, 20, RUN, { times: 7 });
  beat(score, 27, TUMBLE);
}

function chorus(score: Score, bar: number): void {
  strum(score, bar, chugs(THEME_CHORDS, "X.X.X.X.X.X.X.X.", 37, 0.95));
  duel(score, bar, shifted(THEME, 12), harmony(shifted(THEME, 12), D_MAJOR, 2));
  score.play(trumpets, SEATS.trumpets, bar, THEME);
  score.play(trombones, SEATS.trombones, bar, stabs(held(THEME_CHORDS, 53, 0.7), [0, 1.5, 3], 0.5));
  beat(score, bar, HIT);
  beat(score, bar + 4, HIT);
  hey(score, bar + 7, "....X...X.......", 1);
}

function climb(score: Score): void {
  strum(score, 28, chugs(CLIMB_CHORDS, "X.....X...X.....", 38, 0.95));
  solo(score, 28, CLIMB);
  score.play(trumpets, SEATS.trumpets, 28, CLIMB);
  score.play(horns, SEATS.horns, 28, shifted(CLIMB, -12));
  score.play(choir, SEATS.choir, 28, swelling(held(CLIMB_CHORDS, 62, 0.8), 0.7, 1.3));
  beat(score, 28, HIT, { times: 6 });
  beat(score, 28, HALF, { times: 4 });
  beat(score, 32, ROCK, { times: 2 });
  beat(score, 34, { kick: "X...X...X...X...", snare: "x...x...x.x.x.x.", floor: "X.x.X.x.X.x.X.x." }, { from: 0.7 });
  beat(score, 35, { kick: "X.X.X.X.XXXXXXXX", snare: "xxxxxxxxXXXXXXXX" }, { from: 0.6, to: 1.1 });
  score.play(rise, SEATS.air, 34, melody("C5:8", 1));
}

function everyone(score: Score): void {
  chorus(score, 36);
  score.play(choir, SEATS.choir, 36, held(THEME_CHORDS, 66, 0.9));
  score.play(horns, SEATS.horns, 36, shifted(THEME, -12));
  beat(score, 36, RUN, { times: 7 });
  beat(score, 36, { kick: "..XX..XX..XX..XX" }, { times: 7 });
  beat(score, 43, TUMBLE);
}

function close(score: Score): void {
  riff(score, 44, chugs(CLOSE_CHORDS, "X..xxxxxX..xxxxx", 38));
  score.play(trumpets, SEATS.trumpets, 44, CLOSE);
  duel(
    score,
    44,
    CLOSE,
    arpeggio(CLOSE_CHORDS, { order: [0, 1, 2, 3, 4, 3, 2, 1], beats: 0.25, from: 62, force: 0.8 }),
  );
  score.play(choir, SEATS.choir, 44, held(CLOSE_CHORDS, 64, 0.8));
  beat(score, 44, HIT, { times: 3 });
  beat(score, 44, { ...ROCK, kick: "X.XXX.XXX.XXX.XX" }, { times: 3 });
  beat(score, 47, TUMBLE);
  hey(score, 46, "....X.......X...", 1);
}

function hey(score: Score, bar: number, when: string, times: number): void {
  score.play(shout, SEATS.shouts, bar, blows(when, 62, times));
}
