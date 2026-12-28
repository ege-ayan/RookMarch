import {
  anvil,
  bell,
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

const MARCH_CHORDS = chords("Dm:4 Dm:4 Bb:4 A:4 Dm:4 Gm:4 Eb:4 A:4");
/** It rises like something that gets to its feet, and falls like its tread. */
const WRATH = melody(
  `D4:1.5 F4:0.5 E4:1 D4:1 | A3:2 D4:2 | F4:1 F4:1 G4:1 F4:1 | E4:1 C#4:1 A3:2 |
   A4:1.5 F4:0.5 G4:1 A4:1 | G4:1 D4:1 Bb3:2 | Bb4:1.5 A4:0.5 G4:1 Eb4:1 | E4:2 C#4:2`,
  0.95,
);
const ALARM = melody(
  `D5:3 r:1 | F5:1.5 E5:0.5 D5:2 | D5:3 F5:1 | E5:2 C#5:2 |
   A5:3 r:1 | G5:1.5 F5:0.5 D5:2 | G5:2 Bb5:2 | A5:3 r:1`,
  0.8,
);
const SWARM = {
  pattern: [0, 12, 0, 3, 0, 12, 1, 0, 0, 12, 0, 3, 7, 6, 3, 1],
  beats: 0.25,
  from: 48,
  force: 0.6,
} as const;
const TOLL = melody("D3:8 | A2:8 | D3:8 | Bb2:8 | D3:8 | A2:8 | D3:8 | Bb2:8", 0.9);
/** Two feet, of which one drags. */
const FEET = "X.......x..o.... | X.......x..xx.x.";
const RATTLE = "x.xxx.x.X.xxx.xx";

/** While something walks that is as big as a house. */
export const colossus: Piece = {
  beatsPerMinute: 96,
  beatsPerBar: 4,
  bars: 32,
  write(score) {
    steps(score);
    ground(score);
    score.play(trombones, SEATS.trombones, 4, shifted(WRATH, -12));
    score.play(tuba, SEATS.tuba, 4, shifted(WRATH, -24));
    gathering(score);
    everything(score, 16);
    everything(score, 24);
    score.play(trumpets, SEATS.trumpets, 24, ALARM);
    score.play(strings, SEATS.violins, 24, shifted(ALARM, 12));
  },
};

function steps(score: Score): void {
  score.play(bigDrum, { ...SEATS.bigDrum, gain: 0.62 }, 0, blows(FEET, DRUMS.big - 3, 6));
  score.play(bigDrum, { ...SEATS.bigDrum, gain: 0.62 }, 16, blows(FEET, DRUMS.big - 3, 8));
  score.play(anvil, SEATS.anvil, 0, blows("........X.......", DRUMS.anvil - 7, 32));
  score.play(bell, SEATS.bells, 0, TOLL);
  score.play(bell, SEATS.bells, 16, TOLL);
  score.play(snare, SEATS.snare, 8, blows(RATTLE, DRUMS.snare, 4));
  score.play(snare, SEATS.snare, 16, blows(RATTLE, DRUMS.snare, 16));
}

function ground(score: Score): void {
  score.play(strings, SEATS.basses, 0, melody("D2:4 | Eb2:4 | D2:4 | C#2:4", 0.8));
  for (const bar of [4, 16, 24]) {
    score.play(
      strokes,
      SEATS.basses,
      bar,
      ostinato(MARCH_CHORDS, { pattern: [0, null, 0, 0], beats: 0.5, from: 24, force: 0.85 }),
    );
  }
  score.play(strokes, SEATS.violas, 8, ostinato(MARCH_CHORDS.slice(4).map(fromTheStart), SWARM));
}

/** It stands still and draws breath. */
function gathering(score: Score): void {
  const changes = chords("Dm:4 Eb:4 Gm:4 A:4");
  score.play(choir, SEATS.choir, 12, swelling(held(changes, 57, 0.95), 0.4, 1.1));
  score.play(strokes, SEATS.violins, 12, swelling(ostinato(changes, { ...SWARM, from: 60 }), 0.35, 1.1));
  score.play(horns, SEATS.horns, 14, swelling(melody("D4:2 G4:2 | A4:2 C#5:2", 0.9), 0.6, 1.1));
  score.play(timpani, SEATS.timpani, 14, swelling(blows("~~~~~~~~~~~~~~~~", 33, 2), 0.4, 1.7));
  score.play(snare, SEATS.snare, 15, swelling(blows("~~~~~~~~~~~~~~~~", DRUMS.snare), 0.5, 1.5));
}

function everything(score: Score, bar: number): void {
  score.play(horns, SEATS.horns, bar, WRATH);
  score.play(trombones, SEATS.trombones, bar, shifted(WRATH, -12));
  score.play(choir, SEATS.choir, bar, held(MARCH_CHORDS, 62, 0.95));
  score.play(tuba, SEATS.tuba, bar, stabs(held(MARCH_CHORDS, 36, 0.8), [0, 2, 3.5], 0.5));
  score.play(strokes, SEATS.violas, bar, ostinato(MARCH_CHORDS, SWARM));
  score.play(timpani, SEATS.timpani, bar, blows("X.......X..x..x.", 38, 8));
  score.play(cymbal, SEATS.cymbals, bar, blows(`X............... ${"................".repeat(3)}`, DRUMS.cymbal, 2));
}

function fromTheStart<Part extends { at: number }>(part: Part, _: number, [first]: readonly Part[]): Part {
  return { ...part, at: part.at - (first?.at ?? 0) };
}
