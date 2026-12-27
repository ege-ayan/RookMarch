import {
  bell,
  bigDrum,
  choir,
  cymbal,
  horns,
  hum,
  plucked,
  snare,
  strings,
  strokes,
  timpani,
  trombones,
  trumpets,
  tuba,
} from "../instruments.ts";
import { DRUMS, SEATS } from "../orchestra.ts";
import type { Piece } from "../piece.ts";
import { blows, type Chord, chords, held, melody, ostinato, type Score, shifted, stabs, swelling } from "../score.ts";

const SONG = melody(
  `E4:2 F#4:1 G4:1 | A4:3 F#4:1 | B4:2 A4:1 G4:1 | C5:1.5 B4:0.5 G4:2 |
   A4:2 B4:1 C5:1 | B4:3 G4:1 | F#4:2 A4:1 F#4:1 | B4:4`,
  0.85,
);
const SONG_CHORDS = chords("Em:4 D/F#:4 G:4 C:4 Am:4 Em/G:4 B:4 B:4");
const RISE = melody(
  `E5:2 D5:1 C5:1 | D5:1.5 E5:0.5 F#5:2 | G5:2 F#5:1 D5:1 | E5:3 B4:1 |
   E5:1.5 F#5:0.5 G5:2 | A5:2 G5:1 E5:1 | F#5:2 D#5:1 F#5:1 | B4:4`,
  0.95,
);
const RISE_CHORDS = chords("C:4 D:4 G:4 Em:4 C:4 Am:4 B:4 B7:4");
const REST = melody("E5:3 B4:1 | C5:2 G4:2 | A4:1 C5:1 B4:1 D#5:1 | E5:4", 0.9);
const REST_CHORDS = chords("Em:4 C:4 Am:2 B:2 Em:4");
const SNOW = chords("Em:4 C:4 Em:4 B:4");

const STEPS = "X.......x....... | X.......x...x.x.";

export const comintern: Piece = {
  beatsPerMinute: 100,
  beatsPerBar: 4,
  bars: 32,
  write(score) {
    snow(score);
    few(score);
    many(score);
    rise(score);
    rest(score);
  },
};

/** A bell far away, over an empty plain. */
function snow(score: Score): void {
  score.play(bell, SEATS.bells, 0, melody("E4:4 | r:4 | E4:4 | B3:4", 0.8));
  score.play(strings, SEATS.basses, 0, swelling(held(SNOW, 45, 0.6), 0.6, 1));
  score.play(hum, SEATS.choir, 0, swelling(held(SNOW, 57, 0.6), 0.5, 1));
  score.play(
    timpani,
    SEATS.timpani,
    0,
    blows("x............... | ............o.o. | x............... | x.......~~~~~~~~", 40),
  );
}

function few(score: Score): void {
  score.play(hum, SEATS.choir, 4, shifted(SONG, -12));
  score.play(
    horns,
    SEATS.horns,
    4,
    shifted(SONG, -12).map((note) => ({ ...note, force: 0.45 })),
  );
  score.play(plucked, SEATS.plucked, 4, stabs(held(SONG_CHORDS, 64, 0.6), [0.5, 1.5, 2.5, 3.5], 0.3));
  score.play(
    plucked,
    SEATS.plucked,
    4,
    ostinato(SONG_CHORDS, { pattern: [0, null, 7, null], beats: 0.5, from: 40, force: 0.8 }),
  );
  score.play(strings, SEATS.violas, 4, held(SONG_CHORDS, 55, 0.45));
  score.play(bigDrum, SEATS.bigDrum, 4, blows("x.......o.......", DRUMS.big, 8));
  score.play(snare, SEATS.snare, 8, swelling(blows("o...o...o...oooo", DRUMS.snare, 4), 0.7, 1.4));
}

function many(score: Score): void {
  score.play(choir, SEATS.choir, 12, SONG);
  score.play(choir, SEATS.choir, 12, shifted(SONG, -12));
  score.play(choir, SEATS.choir, 12, held(SONG_CHORDS, 60, 0.45));
  score.play(horns, SEATS.horns, 12, shifted(SONG, -12));
  score.play(strokes, SEATS.violins, 12, stabs(held(SONG_CHORDS, 71, 0.6), [0.5, 1.5, 2.5, 3.5], 0.3));
  floor(score, 12, SONG_CHORDS);
}

function rise(score: Score): void {
  score.play(choir, SEATS.choir, 20, RISE);
  score.play(choir, SEATS.choir, 20, shifted(RISE, -12));
  score.play(trumpets, SEATS.trumpets, 20, shifted(RISE, -12));
  score.play(strings, SEATS.violins, 20, RISE);
  score.play(horns, SEATS.horns, 20, held(RISE_CHORDS, 60, 0.65));
  score.play(
    strokes,
    SEATS.violas,
    20,
    ostinato(RISE_CHORDS, { pattern: [0, 7, 12, 7], beats: 0.25, from: 48, force: 0.5 }),
  );
  floor(score, 20, RISE_CHORDS);
  score.play(timpani, SEATS.timpani, 26, swelling(blows("X...x...X...x... | ~~~~~~~~~~~~~~~~", 35), 0.6, 1.4));
}

function rest(score: Score): void {
  score.play(choir, SEATS.choir, 28, shifted(REST, -12));
  score.play(horns, SEATS.horns, 28, shifted(REST, -12));
  score.play(strings, SEATS.violins, 28, REST);
  score.play(strings, SEATS.violas, 28, swelling(held(REST_CHORDS, 57, 0.7), 1, 0.7));
  score.play(tuba, SEATS.tuba, 28, ostinato(REST_CHORDS, { pattern: [0], beats: 2, from: 24, force: 0.7 }));
  score.play(bigDrum, SEATS.bigDrum, 28, blows(`${STEPS} | X.......x....... | X...............`, DRUMS.big));
  score.play(snare, SEATS.snare, 28, swelling(blows("X..xX.x.X..xX.x.", DRUMS.snare, 3), 1, 0.4));
  score.play(cymbal, SEATS.cymbals, 28, blows("X...............", DRUMS.cymbal));
}

function floor(score: Score, bar: number, changes: readonly Chord[]): void {
  score.play(trombones, SEATS.trombones, bar, stabs(held(changes, 52, 0.7), [0, 2, 3], 0.6));
  score.play(
    tuba,
    SEATS.tuba,
    bar,
    ostinato(changes, { pattern: [0, null, 7, null], beats: 0.5, from: 24, force: 0.8 }),
  );
  score.play(bigDrum, SEATS.bigDrum, bar, blows(STEPS, DRUMS.big, 4));
  score.play(snare, SEATS.snare, bar, blows("X..xX.x.X..xX.x. | X..xX.x.X.xxx.xx", DRUMS.snare, 4));
  score.play(cymbal, SEATS.cymbals, bar, blows(`X............... ${"................".repeat(3)}`, DRUMS.cymbal, 2));
}
