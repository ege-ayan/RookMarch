import { duel, picking, riff, solo, strum } from "../band.ts";
import { bell, choir, horns, hum, plucked, rise, shout, trombones, trumpets } from "../instruments.ts";
import { type Beat, beat } from "../kit.ts";
import { SEATS } from "../orchestra.ts";
import type { Piece } from "../piece.ts";
import { arpeggio, chugs, harmony, picked, powered } from "../riff.ts";
import { blows, chords, held, melody, type Note, type Score, shifted, stabs, swelling } from "../score.ts";

const E_MINOR = "E F# G A B C D";
/** With a raised seventh it sounds like a dance. */
const E_DANCE = "E F# G A B C D#";

const SNOW = chords("Em:4 C:4 Em:4 B:4");
const RIFF = powered(
  melody(
    `E2:0.5 _E2:0.25 _E2:0.25 G2:0.5 F#2:0.5 E2:0.5 _E2:0.25 _E2:0.25 B2:0.5 A2:0.5 |
     G2:0.5 _E2:0.25 _E2:0.25 A2:0.5 G2:0.5 F#2:0.5 G2:0.5 F#2:0.5 D#2:0.5`,
    0.95,
  ),
);
const DANCE = melody(
  `E5:0.5 F#5:0.5 G5:0.5 B5:0.5 A5:0.5 G5:0.5 F#5:0.5 G5:0.5 | B5:0.5 G5:0.5 C6:0.5 B5:0.5 A5:0.5 F#5:0.5 B4:1 |
   E5:0.5 F#5:0.5 G5:0.5 B5:0.5 A5:0.5 G5:0.5 F#5:0.5 G5:0.5 | A5:0.5 C6:0.5 B5:0.5 G5:0.5 F#5:0.5 D#5:0.5 E5:1`,
  0.9,
);
const SONG = melody(
  `E4:2 F#4:1 G4:1 | A4:3 F#4:1 | B4:2 A4:1 G4:1 | C5:1.5 B4:0.5 G4:2 |
   A4:2 B4:1 C5:1 | B4:3 G4:1 | F#4:2 A4:1 F#4:1 | B4:4`,
  0.9,
);
const SONG_CHORDS = chords("Em:4 D/F#:4 G:4 C:4 Am:4 Em/G:4 B:4 B:4");
const RISE = melody(
  `E5:2 D5:1 C5:1 | D5:1.5 E5:0.5 F#5:2 | G5:2 F#5:1 D5:1 | E5:3 B4:1 |
   E5:1.5 F#5:0.5 G5:2 | ^A5:2 G5:1 E5:1 | F#5:2 D#5:1 F#5:1 | B4:4`,
  0.95,
);
const RISE_CHORDS = chords("C:4 D:4 G:4 Em:4 C:4 Am:4 B:4 B7:4");
const REST = melody("E5:3 B4:1 | C5:2 G4:2 | A4:1 C5:1 B4:1 D#5:1 | ^E5:4", 0.9);
const REST_CHORDS = chords("Em:4 C:4 Am:2 B:2 Em:4");

const HIT: Beat = { crash: "X...............", splash: "X..............." };
const MARCH: Beat = { kick: "X.x.X.x.X.x.X.xx", snare: "....X.......X...", hat: "X.x.X.x.X.x.X.x." };
/** Boots on a wooden floor. */
const JUMP: Beat = { kick: "X...X...X...X...", snare: "..X...X...X...XX", open: "X...X...X...X..." };
const HALF: Beat = { kick: "X.....xxX.......", snare: "........X.......", ride: "X...x...X...x..." };
const TUMBLE: Beat = {
  kick: "X...X...X...X...",
  snare: "X..XX..X........",
  high: "........X.XX....",
  middle: "............XX..",
  floor: "..............XX",
};

/** A choir, a balalaika and two guitars, and all of them want to dance. */
export const comintern: Piece = {
  beatsPerMinute: 144,
  beatsPerBar: 4,
  bars: 48,
  write(score) {
    snow(score);
    dance(score, 4);
    few(score);
    many(score, 16);
    climb(score);
    dance(score, 32);
    solo(score, 32, picked(DANCE, 0.25));
    many(score, 36);
    beat(score, 36, { kick: "..XX..XX..XX..XX" }, { times: 7 });
    rest(score);
  },
};

/** A bell far away over an empty plain, and then something comes over the hill. */
function snow(score: Score): void {
  score.play(bell, SEATS.bells, 0, melody("E4:4 | r:4 | E4:4 | B3:4", 0.9));
  score.play(hum, SEATS.choir, 0, swelling(held(SNOW, 57, 0.9), 0.6, 1.2));
  picking(score, 0, arpeggio(SNOW, { order: [0, 2, 3, 4, 3, 2, 1, 2], beats: 0.5, from: 40, force: 0.8 }));
  beat(score, 0, { floor: "x.......x..x..x.", kick: "x.......x......." }, { times: 2, from: 0.6 });
  beat(score, 2, { floor: "x...x...x.x.x.x.", kick: "x...x...x...x..." }, { from: 0.8 });
  beat(
    score,
    3,
    { floor: "x.x.x.x.xxxxxxxx", snare: "....x...x.x.xxxx", kick: "X...X...X...X..." },
    { from: 0.8, to: 1.4 },
  );
  score.play(rise, SEATS.air, 2, melody("C5:8", 1));
}

function dance(score: Score, bar: number): void {
  riff(score, bar, RIFF);
  riff(score, bar + 2, RIFF);
  balalaika(score, bar, picked(DANCE, 0.25));
  balalaika(score, bar, picked(harmony(DANCE, E_DANCE, -2), 0.25));
  beat(score, bar, HIT);
  beat(score, bar, JUMP, { times: 3 });
  beat(score, bar + 3, TUMBLE);
  hey(score, bar, "......X.......X.", 4);
}

/** Low voices, close to the ground. */
function few(score: Score): void {
  riff(score, 8, chugs(SONG_CHORDS, "x.xxx.xxx.xxX.X.", 38));
  score.play(choir, SEATS.choir, 8, shifted(SONG, -12));
  score.play(hum, SEATS.choir, 8, shifted(SONG, -12));
  score.play(horns, SEATS.horns, 8, shifted(SONG, -12));
  balalaika(score, 8, stabs(held(SONG_CHORDS, 69, 0.8), [0.5, 1.5, 2.5, 3.5], 0.3));
  beat(score, 8, HIT);
  beat(score, 8, MARCH, { times: 7 });
  beat(score, 15, TUMBLE);
}

function many(score: Score, bar: number): void {
  strum(score, bar, chugs(SONG_CHORDS, "X.X.X.X.X.X.X.X.", 38, 0.95));
  for (const octave of [0, -12]) {
    score.play(choir, SEATS.choir, bar, shifted(SONG, octave));
  }
  duel(score, bar, shifted(SONG, 12), harmony(shifted(SONG, 12), E_MINOR, 2));
  score.play(trumpets, SEATS.trumpets, bar, SONG);
  balalaika(score, bar, picked(shifted(SONG, 12), 0.25));
  score.play(trombones, SEATS.trombones, bar, stabs(held(SONG_CHORDS, 52, 0.7), [0, 2, 3], 0.5));
  beat(score, bar, HIT);
  beat(score, bar + 4, HIT);
  beat(score, bar, JUMP, { times: 7 });
  beat(score, bar + 7, TUMBLE);
  hey(score, bar + 3, "........X...X...", 1);
  hey(score, bar + 7, "....X...X...X...", 1);
}

function climb(score: Score): void {
  strum(score, 24, chugs(RISE_CHORDS, "X.....X.X...X...", 38, 0.95));
  for (const octave of [0, -12]) {
    score.play(choir, SEATS.choir, 24, shifted(RISE, octave));
  }
  score.play(trumpets, SEATS.trumpets, 24, shifted(RISE, -12));
  score.play(horns, SEATS.horns, 24, held(RISE_CHORDS, 60, 0.75));
  solo(score, 24, RISE);
  beat(score, 24, HIT, { times: 7 });
  beat(score, 24, HALF, { times: 4 });
  beat(score, 28, MARCH, { times: 2 });
  beat(score, 30, { kick: "X...X...X.X.X.X.", snare: "x...x...x.x.x.x.", floor: "X.x.X.x.X.x.X.x." }, { from: 0.7 });
  beat(score, 31, { kick: "X.X.X.X.XXXXXXXX", snare: "xxxxxxxxXXXXXXXX" }, { from: 0.6, to: 1.1 });
}

function rest(score: Score): void {
  strum(score, 44, chugs(REST_CHORDS, "X...............", 38, 0.95));
  score.play(choir, SEATS.choir, 44, shifted(REST, -12));
  score.play(horns, SEATS.horns, 44, shifted(REST, -12));
  solo(score, 44, REST);
  beat(score, 44, HIT, { times: 4 });
  beat(score, 44, HALF, { times: 3 });
  score.play(bell, SEATS.bells, 47, melody("E4:4", 0.9));
}

function balalaika(score: Score, bar: number, notes: readonly Note[]): void {
  score.play(plucked, SEATS.plucked, bar, notes);
}

function hey(score: Score, bar: number, when: string, times: number): void {
  score.play(shout, SEATS.shouts, bar, blows(when, 59, times));
}
