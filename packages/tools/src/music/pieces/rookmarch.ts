import { horns, piano, piccolo, snare, strings, timpani } from "../instruments.ts";
import { DRUMS, SEATS } from "../orchestra.ts";
import type { Piece } from "../piece.ts";
import { blows, chords, held, melody, ostinato, type Score, shifted, swelling } from "../score.ts";

const THEME = melody(
  `D4:1 G4:2 A4:1 | A4:3 D4:1 | G4:1 B4:2 D5:1 | C5:2 B4:1 G4:1 |
   D5:2 B4:1 G4:1 | E5:2 D5:1 C5:1 | C5:1 B4:1 A4:1 F#4:1 | G4:4`,
  0.75,
);
const THEME_CHORDS = chords("G:4 D/F#:4 Em:4 C:4 G/B:4 C:4 Am:2 D:2 G:4");
const LONGING = melody(
  `E5:3 D5:1 | E5:1.5 D5:0.5 C5:1 G4:1 | B4:3 D5:1 | A4:4 |
   G5:2 F#5:1 E5:1 | E5:3 C5:1 | Eb5:2 D5:1 C5:1 | D5:3 D5:1`,
  0.8,
);
const LONGING_CHORDS = chords("Em:4 C:4 G/B:4 D:4 Em:4 C:4 Cm:4 D:4");
/** Without a third, it fits every chord. */
const RIPPLE = { pattern: [0, 7, 12, 19, 24, 19, 12, 7], beats: 0.5, from: 36, force: 0.42 } as const;

/** What is heard in the menu: calm, and a little proud. */
export const rookmarch: Piece = {
  beatsPerMinute: 80,
  beatsPerBar: 4,
  bars: 24,
  write(score) {
    alone(score);
    together(score);
    home(score);
  },
};

function alone(score: Score): void {
  score.play(piano, SEATS.piano, 0, shifted(THEME, 12));
  score.play(piano, SEATS.piano, 0, ostinato(THEME_CHORDS, RIPPLE));
  score.play(strings, SEATS.violas, 0, swelling(held(THEME_CHORDS, 57, 0.45), 0.5, 1));
}

function together(score: Score): void {
  score.play(strings, SEATS.violins, 8, LONGING);
  score.play(horns, SEATS.horns, 8, swelling(held(LONGING_CHORDS, 57, 0.6), 0.6, 1.1));
  score.play(strings, SEATS.violas, 8, held(LONGING_CHORDS, 60, 0.5));
  score.play(strings, SEATS.basses, 8, ostinato(LONGING_CHORDS, { pattern: [0], beats: 4, from: 36, force: 0.7 }));
  score.play(piano, SEATS.piano, 8, ostinato(LONGING_CHORDS, RIPPLE));
  score.play(timpani, SEATS.timpani, 14, swelling(blows("o.......o....... | o...o...~~~~~~~~", 38), 0.7, 1.4));
}

function home(score: Score): void {
  score.play(horns, SEATS.horns, 16, THEME);
  score.play(strings, SEATS.violins, 16, shifted(THEME, 12));
  score.play(strings, SEATS.violas, 16, held(THEME_CHORDS, 59, 0.55));
  score.play(strings, SEATS.basses, 16, ostinato(THEME_CHORDS, { pattern: [0], beats: 2, from: 36, force: 0.7 }));
  score.play(piano, SEATS.piano, 16, ostinato(THEME_CHORDS, RIPPLE));
  score.play(piccolo, SEATS.piccolo, 20, melody("B5:2 D6:2 | E6:2 D6:1 C6:1 | A5:2 F#5:2 | G5:4", 0.6));
  score.play(snare, SEATS.snare, 16, swelling(blows("o..oo.o.o...o...", DRUMS.snare, 7), 0.9, 0.5));
  score.play(timpani, SEATS.timpani, 16, blows("x...............", 43, 8));
}
