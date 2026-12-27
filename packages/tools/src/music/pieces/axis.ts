import {
  anvil,
  bigDrum,
  choir,
  cymbal,
  horns,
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
import { blows, chords, held, melody, ostinato, type Score, shifted, stabs, swelling } from "../score.ts";

const THREAT = melody(
  `C3:1.5 D3:0.5 Eb3:2 | G3:1.5 F#3:0.5 G3:2 | Ab3:1.5 G3:0.5 Eb3:2 | D3:3 B2:1 |
   C3:1.5 D3:0.5 Eb3:1 G3:1 | C4:1.5 Bb3:0.5 Ab3:1 F3:1 | Ab3:2 F3:1 Db3:1 | G3:3 B2:1`,
  0.9,
);
const THREAT_CHORDS = chords("Cm:4 Cm:4 Ab:4 G:4 Cm:4 Fm:4 Db:4 G:4");
const PRIDE = melody(
  `C5:2 Ab4:1 C5:1 | Eb5:1.5 D5:0.5 C5:2 | C5:1 Eb5:1 D5:1 F5:1 | Eb5:3 C5:1 |
   F5:1.5 Eb5:0.5 C5:1 Ab4:1 | Db5:1.5 Eb5:0.5 F5:2 | D5:1.5 Eb5:0.5 D5:1 B4:1 | G4:4`,
  0.85,
);
const PRIDE_CHORDS = chords("Fm:4 Cm:4 Ab:2 Bb:2 Cm:4 Fm:4 Db:4 G:4 G7:4");
const BEFORE = chords("Cm:4 Cm:4 Cm:4 Cm:4");

/** An engine that never stops. */
const ENGINE = { pattern: [0, 0, 12, 0, 0, 3, 0, 12], beats: 0.25, from: 36, force: 0.75 } as const;
const BOOTS = "X.......X....... | X.......X...x.x.";
const DRILL = "X..xX.xxX..xX.x. | X..xX.xxX.xxxxxx";

export const axis: Piece = {
  beatsPerMinute: 92,
  beatsPerBar: 4,
  bars: 28,
  write(score) {
    approach(score);
    threat(score, 4);
    pride(score);
    threat(score, 20);
    ending(score);
  },
};

function approach(score: Score): void {
  score.play(strokes, SEATS.basses, 0, swelling(ostinato(BEFORE, ENGINE), 0.6, 1));
  score.play(bigDrum, SEATS.bigDrum, 0, blows(BOOTS, DRUMS.big, 2));
  score.play(snare, SEATS.snare, 0, swelling(blows(DRILL, DRUMS.snare, 2), 0.35, 0.8));
  score.play(anvil, SEATS.anvil, 0, blows("....x.......X...", DRUMS.anvil, 4));
  score.play(tuba, SEATS.tuba, 0, melody("C2:3 Db2:1 | C2:4 | C2:3 Db2:1 | C2:2 B1:2", 0.8));
  score.play(horns, SEATS.horns, 2, melody("G3:3 Ab3:1 | G3:2 F#3:1 G3:1", 0.7));
}

/** The low brass, and nobody is in a hurry. */
function threat(score: Score, bar: number): void {
  score.play(trombones, SEATS.trombones, bar, THREAT);
  score.play(tuba, SEATS.tuba, bar, shifted(THREAT, -12));
  score.play(strokes, SEATS.basses, bar, ostinato(THREAT_CHORDS, ENGINE));
  score.play(horns, SEATS.horns, bar, stabs(held(THREAT_CHORDS, 57, 0.6), [1, 3], 0.4));
  score.play(bigDrum, SEATS.bigDrum, bar, blows(BOOTS, DRUMS.big, 4));
  score.play(snare, SEATS.snare, bar, blows(DRILL, DRUMS.snare, 4));
  score.play(anvil, SEATS.anvil, bar, blows("....x.......X...", DRUMS.anvil, 8));
  score.play(timpani, SEATS.timpani, bar, blows("X.......x....... | x.......x.....x.", 36, 4));
}

function pride(score: Score): void {
  score.play(trumpets, SEATS.trumpets, 12, PRIDE);
  score.play(horns, SEATS.horns, 12, shifted(PRIDE, -12));
  score.play(strings, SEATS.violins, 12, held(PRIDE_CHORDS, 67, 0.6));
  score.play(trombones, SEATS.trombones, 12, stabs(held(PRIDE_CHORDS, 52, 0.75), [0, 1.5, 2, 3], 0.45));
  score.play(tuba, SEATS.tuba, 12, ostinato(PRIDE_CHORDS, { pattern: [0, 0, 7, 0], beats: 0.5, from: 24, force: 0.8 }));
  score.play(
    strokes,
    SEATS.violas,
    12,
    ostinato(PRIDE_CHORDS, { pattern: [0, 7, 12, 7], beats: 0.25, from: 48, force: 0.5 }),
  );
  score.play(bigDrum, SEATS.bigDrum, 12, blows("X.......X.......", DRUMS.big, 8));
  score.play(snare, SEATS.snare, 12, blows(DRILL, DRUMS.snare, 3));
  score.play(snare, SEATS.snare, 18, swelling(blows("X.xxX.xxX.xxX.xx | ~~~~~~~~~~~~~~~~", DRUMS.snare), 0.8, 1.3));
  score.play(timpani, SEATS.timpani, 18, swelling(blows("X...x...X...x... | ~~~~~~~~~~~~~~~~", 31), 0.7, 1.4));
  score.play(cymbal, SEATS.cymbals, 12, blows(`X............... ${"................".repeat(3)}`, DRUMS.cymbal, 2));
}

/** The second time, a choir and the trumpets stand behind the threat. */
function ending(score: Score): void {
  score.play(trumpets, SEATS.trumpets, 20, shifted(THREAT, 12));
  score.play(choir, SEATS.choir, 20, held(THREAT_CHORDS, 60, 0.75));
  score.play(strings, SEATS.violins, 20, held(THREAT_CHORDS, 72, 0.55));
  score.play(cymbal, SEATS.cymbals, 20, blows(`X............... ${"................".repeat(3)}`, DRUMS.cymbal, 2));
}
