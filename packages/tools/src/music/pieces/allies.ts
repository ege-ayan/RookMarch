import {
  bigDrum,
  cymbal,
  horns,
  piccolo,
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
import {
  blows,
  type Chord,
  chords,
  held,
  melody,
  type Note,
  ostinato,
  type Score,
  shifted,
  stabs,
  swelling,
} from "../score.ts";

const CALL = melody("D4:1.5 D4:0.25 D4:0.25 A4:2 | A4:1.5 A4:0.25 A4:0.25 D5:2", 0.9);
const CALL_CHORDS = chords("D:4 D:4 G/D:4 A:4");
const CALL_CLOSE = chords("G/D:4 A:4");
const THEME = melody(
  `D4:1.5 E4:0.5 F#4:1 A4:1 | A4:1.5 G4:0.5 E4:2 | F#4:1.5 G4:0.5 A4:1 D5:1 | B4:3 A4:1 |
   A4:1.5 B4:0.5 A4:1 F#4:1 | G4:1.5 A4:0.5 B4:1 D5:1 | E5:1.5 D5:0.5 C#5:1 E5:1 | D5:4`,
);
const THEME_CHORDS = chords("D:4 A/C#:4 Bm:4 G:4 D/F#:4 G:4 Em:2 A:2 D:4");
/** It climbs out of the key, and comes home a step higher than expected. */
const CLIMB = melody(
  `D5:1.5 C5:0.5 Bb4:1 F5:1 | E5:3 C5:0.5 D5:0.5 | F#5:2 E5:1 D5:1 | A4:3 A4:1 |
   D5:1.5 F5:0.5 F5:1 D5:1 | E5:1.5 G5:0.5 G5:1 E5:1 | A5:2 G5:1 E5:1 | E5:2 C#5:2`,
  0.95,
);
const CLIMB_CHORDS = chords("Bb:4 C:4 D:4 D/F#:4 Bb:4 C:4 A:4 A7:4");
const CLOSE = melody("D5:3 A4:1 | B4:1 D5:1 C#5:1 E5:1 | D5:4 | r:4", 0.95);
const CLOSE_CHORDS = chords("D:4 G:2 A:2 D:4 A:4");

const MARCH = "X..xx.x.X.xxx.x. | X..xx.x.X.x.xxxx";

export const allies: Piece = {
  beatsPerMinute: 112,
  beatsPerBar: 4,
  bars: 32,
  write(score) {
    opening(score);
    theme(score);
    fullTheme(score);
    climb(score);
    close(score);
  },
};

function opening(score: Score): void {
  score.play(trumpets, SEATS.trumpets, 0, CALL);
  score.play(horns, SEATS.horns, 0, shifted(CALL, -5).slice(0, 4));
  score.play(horns, SEATS.horns, 2, held(CALL_CLOSE, 59, 0.7));
  score.play(trumpets, SEATS.trumpets, 2, melody("B4:1.5 B4:0.25 B4:0.25 D5:2 | C#5:1 D5:1 E5:2", 0.9));
  score.play(trombones, SEATS.trombones, 0, held(CALL_CHORDS, 52, 0.6));
  score.play(
    timpani,
    SEATS.timpani,
    0,
    blows("X.....x.X....... | X.....x.X...x.x. | X.....x.X....... | X...x...x.x.~~~~", 38),
  );
  score.play(
    snare,
    SEATS.snare,
    0,
    blows("X..xx.x.X....... | X..xx.x.X.......| X..xx.x.X....... | X.x.x.x.~~~~~~~~", DRUMS.snare),
  );
  score.play(cymbal, SEATS.cymbals, 0, blows("X...............", DRUMS.cymbal));
}

/** The horns tell it first. */
function theme(score: Score): void {
  score.play(horns, SEATS.horns, 4, THEME);
  score.play(strings, SEATS.violas, 4, held(THEME_CHORDS, 57, 0.5));
  score.play(
    strokes,
    SEATS.basses,
    4,
    ostinato(THEME_CHORDS, { pattern: [0, null, 7, null], beats: 0.5, from: 36, force: 0.7 }),
  );
  score.play(snare, SEATS.snare, 4, blows("o..oo.o.o.o.o.o. | o..oo.o.o.o.oooo", DRUMS.snare, 4));
  score.play(timpani, SEATS.timpani, 4, blows("x.......o....... | o.......o.......", 38, 4));
}

/** Then everyone does. */
function fullTheme(score: Score): void {
  score.play(trumpets, SEATS.trumpets, 12, THEME);
  score.play(horns, SEATS.horns, 12, shifted(THEME, -12));
  score.play(strings, SEATS.violins, 12, held(THEME_CHORDS, 69, 0.6));
  score.play(piccolo, SEATS.piccolo, 12, runs());
  brassFloor(score, 12, THEME_CHORDS);
  score.play(snare, SEATS.snare, 12, blows(MARCH, DRUMS.snare, 4));
  score.play(bigDrum, SEATS.bigDrum, 12, blows("X.......x.......", DRUMS.big, 8));
  score.play(cymbal, SEATS.cymbals, 12, blows(`X............... ${"................".repeat(3)}`, DRUMS.cymbal, 2));
}

function climb(score: Score): void {
  score.play(trumpets, SEATS.trumpets, 20, CLIMB);
  score.play(strings, SEATS.violins, 20, CLIMB);
  score.play(horns, SEATS.horns, 20, shifted(CLIMB, -12));
  score.play(strings, SEATS.violas, 20, held(CLIMB_CHORDS, 60, 0.6));
  brassFloor(score, 20, CLIMB_CHORDS);
  score.play(
    strokes,
    SEATS.violas,
    20,
    ostinato(CLIMB_CHORDS, { pattern: [0, 7, 12, 7], beats: 0.25, from: 48, force: 0.55 }),
  );
  score.play(
    snare,
    SEATS.snare,
    20,
    swelling(blows(`${`${MARCH} | `.repeat(3)} X.x.X.x.X.x.X.x. | ~~~~~~~~~~~~~~~~`, DRUMS.snare), 0.7, 1.1),
  );
  score.play(timpani, SEATS.timpani, 20, blows("X.......x.....x.", 41, 6));
  score.play(timpani, SEATS.timpani, 26, swelling(blows("X...x...x...x... | ~~~~~~~~~~~~~~~~", 33), 0.6, 1.4));
  score.play(cymbal, SEATS.cymbals, 20, blows("X...............................", DRUMS.cymbal, 4));
}

function close(score: Score): void {
  score.play(trumpets, SEATS.trumpets, 28, CLOSE);
  score.play(strings, SEATS.violins, 28, CLOSE);
  score.play(horns, SEATS.horns, 28, held(CLOSE_CHORDS.slice(0, 4), 62, 0.8));
  brassFloor(score, 28, CLOSE_CHORDS.slice(0, 4));
  score.play(snare, SEATS.snare, 28, blows(`${MARCH} | X..xx.x.X....... | o.o.o.o.~~~~~~~~`, DRUMS.snare));
  score.play(
    timpani,
    SEATS.timpani,
    28,
    blows("X.......X....... | X.......X.x.x.x. | X.....x.X....... | ....~~~~~~~~~~~~", 38),
  );
  score.play(cymbal, SEATS.cymbals, 28, blows("X............... | ................ | X...............", DRUMS.cymbal));
}

function brassFloor(score: Score, bar: number, changes: readonly Chord[]): void {
  score.play(trombones, SEATS.trombones, bar, stabs(held(changes, 53, 0.7), [0, 1.5, 2], 0.7));
  score.play(
    tuba,
    SEATS.tuba,
    bar,
    ostinato(changes, { pattern: [0, null, 7, null], beats: 0.5, from: 24, force: 0.8 }),
  );
}

function runs(): Note[] {
  return melody(
    `r:4 | r:3 A5:0.25 B5:0.25 C#6:0.25 D6:0.25 | D6:1 r:3 | r:3 B5:0.25 C#6:0.25 D6:0.25 E6:0.25 |
     F#6:1 r:3 | r:4 | E6:0.5 D6:0.5 C#6:1 E6:1 C#6:1 | D6:3 r:1`,
    0.7,
  );
}
