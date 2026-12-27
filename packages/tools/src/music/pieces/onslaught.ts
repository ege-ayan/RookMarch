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
  tuba,
} from "../instruments.ts";
import { DRUMS, SEATS } from "../orchestra.ts";
import type { Piece } from "../piece.ts";
import { blows, chords, held, melody, ostinato, type Score, shifted, stabs, swelling } from "../score.ts";

const CHASE_CHORDS = chords("Dm:4 Dm:4 Eb:4 Dm:4 Dm:4 Bb:4 Eb:4 A:4");
/** Half a step above the root, it bites. */
const CHASE = {
  pattern: [0, 0, 1, 0, 12, 0, 1, 0, 0, 3, 1, 0, 13, 12, 1, 0],
  beats: 0.25,
  from: 38,
  force: 0.7,
} as const;
const CRY = melody(
  `D4:3 Eb4:1 | D4:2 A3:2 | Bb3:3 G3:1 | A3:4 |
   D4:3 F4:1 | F4:2 D4:2 | Eb4:2 G4:2 | A4:2 C#4:2`,
  0.9,
);
const FLIGHT = melody(
  `A5:1.5 Bb5:0.5 A5:1 F5:1 | D5:2 F5:2 | G5:1.5 Bb5:0.5 G5:1 Eb5:1 | F5:4 |
   A5:1.5 Bb5:0.5 A5:1 D5:1 | D6:2 Bb5:2 | Bb5:1 G5:1 Eb5:1 G5:1 | A5:2 C#6:2`,
  0.75,
);
const FISTS = "X..x..x.X.x...x. | X..x..x.X.xxx.xx";
const GALLOP = "X.xxX.xxX.xxX.xx";

/** While a wave of the dead comes. */
export const onslaught: Piece = {
  beatsPerMinute: 144,
  beatsPerBar: 4,
  bars: 40,
  write(score) {
    drums(score);
    chase(score);
    score.play(horns, SEATS.horns, 8, CRY);
    score.play(trombones, SEATS.trombones, 8, shifted(CRY, -12));
    score.play(strings, SEATS.violins, 16, FLIGHT);
    score.play(strings, SEATS.violas, 16, shifted(FLIGHT, -12));
    breath(score);
    everything(score);
  },
};

function drums(score: Score): void {
  score.play(bigDrum, SEATS.bigDrum, 0, blows(FISTS, DRUMS.big, 12));
  score.play(bigDrum, SEATS.bigDrum, 28, blows(FISTS, DRUMS.big, 6));
  score.play(bigDrum, { ...SEATS.bigDrum, gain: 0.35, pan: -0.5 }, 8, blows("..x...x...x.x...", DRUMS.big + 9, 16));
  score.play(bigDrum, { ...SEATS.bigDrum, gain: 0.35, pan: -0.5 }, 32, blows("..x...x...x.x...", DRUMS.big + 9, 8));
  score.play(snare, SEATS.snare, 8, blows(GALLOP, DRUMS.snare, 15));
  score.play(snare, SEATS.snare, 32, blows(GALLOP, DRUMS.snare, 7));
  score.play(anvil, SEATS.anvil, 0, blows("....X.......X..x", DRUMS.anvil, 24));
  score.play(cymbal, SEATS.cymbals, 0, blows(`X............... ${"................".repeat(7)}`, DRUMS.cymbal, 3));
  score.play(cymbal, SEATS.cymbals, 32, blows(`X............... ${"................".repeat(3)}`, DRUMS.cymbal, 2));
}

function chase(score: Score): void {
  for (const bar of [0, 8, 16, 32]) {
    score.play(strokes, SEATS.basses, bar, ostinato(CHASE_CHORDS, CHASE));
    score.play(
      tuba,
      SEATS.tuba,
      bar,
      stabs(ostinato(CHASE_CHORDS, { pattern: [0], beats: 4, from: 24, force: 0.85 }), [0, 1.5, 3], 0.5),
    );
  }
  score.play(trombones, SEATS.trombones, 0, stabs(held(CHASE_CHORDS, 50, 0.85), [0, 1.5], 0.4));
  score.play(horns, SEATS.horns, 16, stabs(held(CHASE_CHORDS, 58, 0.7), [0, 1.5, 3], 0.4));
}

/** For a moment only a heart beats, and something breathes in. */
function breath(score: Score): void {
  const changes = chords("Dm:8 Eb:8 Bb:8 A:8");
  score.play(choir, SEATS.choir, 24, swelling(held(changes, 57, 0.8), 0.4, 1.2));
  score.play(
    strings,
    SEATS.basses,
    24,
    swelling(ostinato(changes, { pattern: [0], beats: 4, from: 36, force: 0.8 }), 0.5, 1.1),
  );
  score.play(
    strokes,
    SEATS.violas,
    28,
    swelling(
      ostinato(
        changes.slice(2).map((chord) => ({ ...chord, at: chord.at - 16 })),
        { ...CHASE, from: 50 },
      ),
      0.5,
      1.1,
    ),
  );
  score.play(timpani, SEATS.timpani, 24, blows("X..x............", 38, 4));
  score.play(timpani, SEATS.timpani, 30, swelling(blows("~~~~~~~~~~~~~~~~", 33, 2), 0.5, 1.6));
  score.play(snare, SEATS.snare, 31, swelling(blows("~~~~~~~~~~~~~~~~", DRUMS.snare), 0.6, 1.5));
}

function everything(score: Score): void {
  score.play(horns, SEATS.horns, 32, CRY);
  score.play(trombones, SEATS.trombones, 32, shifted(CRY, -12));
  score.play(choir, SEATS.choir, 32, held(CHASE_CHORDS, 62, 0.9));
  score.play(strings, SEATS.violins, 32, FLIGHT);
  score.play(timpani, SEATS.timpani, 32, blows("X.....x.X.......", 38, 8));
}
