import { bass, clean } from "../guitar.ts";
import { musicBox, plucked, strings, trombones, trumpets } from "../instruments.ts";
import { type Beat, beat } from "../kit.ts";
import { SEATS } from "../orchestra.ts";
import type { Piece } from "../piece.ts";
import { roots } from "../riff.ts";
import { chords, held, melody, type Note, type Score, shifted, stabs } from "../score.ts";

/** A tune for people who are sure that they will win. */
const VERSE = melody(
  `C5:0.67 D5:0.33 F5:1 A5:0.67 G5:0.33 F5:1 | D5:0.67 F5:0.33 D5:1 C5:2 |
   C5:0.67 D5:0.33 F5:1 A5:0.67 C6:0.33 A5:1 | G5:3 r:1 |
   Bb5:0.67 A5:0.33 G5:1 E5:0.67 F5:0.33 G5:1 | A5:0.67 G5:0.33 F5:1 D5:2 |
   G5:0.67 F5:0.33 D5:1 C5:0.67 E5:0.33 G5:1 | F5:3 r:1`,
  0.8,
);
const VERSE_STEPS = chords("F:4 Dm:4 F:4 C7:4 C7:4 Dm:4 G7:2 C7:2 F:4");
const BRIDGE = melody(
  `A5:1.67 F5:0.33 A5:1 C6:1 | Bb5:1 A5:1 G5:2 | G5:1.67 E5:0.33 G5:1 Bb5:1 | A5:3 r:1 |
   A5:1.67 F#5:0.33 A5:1 C6:1 | B5:1 A5:1 G5:2 | D5:0.67 E5:0.33 F5:0.67 G5:0.33 A5:1 B5:1 | C6:3 r:1`,
  0.85,
);
const BRIDGE_STEPS = chords("F:4 Gm:4 C7:4 F:4 D7:4 G7:4 G7:4 C7:4");
/** What the trombone has to say to it, whenever there is a hole. */
const REPLY = melody(
  "r:12 | r:1 C4:0.67 D4:0.33 E4:0.67 G4:0.33 C4:1 | r:12 | r:1 F3:0.67 A3:0.33 C4:0.67 A3:0.33 F3:1",
  0.7,
);

const BRUSHES: Beat = { hat: "x..x.xx..x.x", kick: "o.....o....." };
const FILL: Beat = { snare: "x.xx.xx.xx.x", kick: "o.....o....." };

/** From a gramophone in the corner, while four commanders play cards. */
export const newYearFoxtrot: Piece = {
  beatsPerMinute: 116,
  beatsPerBar: 4,
  bars: 32,
  isOnGramophone: true,
  write(score) {
    verse(score, 0, VERSE);
    verse(score, 8, VERSE);
    score.play(strings, SEATS.violins, 8, shifted(VERSE, 12));
    accompany(score, 16, BRIDGE_STEPS);
    score.play(trumpets, SEATS.trumpets, 16, BRIDGE);
    score.play(strings, SEATS.violins, 16, held(BRIDGE_STEPS, 67, 0.5));
    verse(score, 24, VERSE);
    score.play(musicBox, { ...SEATS.bells, gain: 0.3 }, 24, shifted(VERSE, 12));
  },
};

function verse(score: Score, bar: number, tune: readonly Note[]): void {
  accompany(score, bar, VERSE_STEPS);
  score.play(trumpets, SEATS.trumpets, bar, tune);
  score.play(trombones, SEATS.trombones, bar, REPLY);
}

/** Two and four on the guitar, one and three on the bass. */
function accompany(score: Score, bar: number, steps: ReturnType<typeof chords>): void {
  const chops = stabs(held(steps, 60, 0.75), [1, 3], 0.3);
  score.perform(clean, { ...SEATS.lead, gain: 0.4, pan: 0 }, bar, chops);
  score.play(plucked, { ...SEATS.plucked, pan: 0 }, bar, stabs(held(steps, 48, 0.6), [0, 2], 0.8));
  score.perform(bass, SEATS.bass, bar, stabs(roots(steps, 36, 0.8), [0, 2], 0.9));
  beat(score, bar, BRUSHES, { times: 7, from: 0.5, to: 0.5 });
  beat(score, bar + 7, FILL, { from: 0.5, to: 0.6 });
}
