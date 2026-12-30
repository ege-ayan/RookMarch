import { picking, strum } from "../band.ts";
import { bass, clean, lead } from "../guitar.ts";
import { bell, heart, hum, musicBox, plucked, strings, wind } from "../instruments.ts";
import { type Beat, beat } from "../kit.ts";
import { SEATS } from "../orchestra.ts";
import type { Piece } from "../piece.ts";
import { harmony, roots, waltzed } from "../riff.ts";
import { blows, chords, held, melody, type Score, swelling } from "../score.ts";

/** What the band played when the ballroom was last full. One note has gone wrong since then. */
export const WALTZ = melody(
  `A4:2 C5:1 | E5:2 D#5:1 | E5:1 C5:1 A4:1 | B4:3 |
   G#4:2 B4:1 | D5:2 C#5:1 | D5:1 B4:1 G#4:1 | A4:3 |
   A4:2 C5:1 | F5:2 E5:1 | D5:1 F5:1 A5:1 | G#5:3 |
   A5:1 E5:1 C5:1 | D5:1 B4:1 Bb4:1 | A4:3 | r:3`,
  0.8,
);
const STEPS = chords("Am:3 Am:3 Am:3 E:3 E:3 E7:3 E:3 Am:3 Am:3 F:3 Dm:3 E:3 Am:3 E7:3 Am:3 Am:3");
const { deep, high } = waltzed(STEPS, held(STEPS, 60, 0.7), 36);
const A_MINOR = "A B C D E F G#";

const SHUFFLE: Beat = { kick: "x...........", ride: "o...x...o..." };
const BALL: Beat = { kick: "X.....x.....", snare: "....x...x...", ride: "x...x...x..." };
const TURN: Beat = { kick: "X...x...x...", snare: "x.x.x.xxXXXX", floor: "........x.x." };

/** Between two waves: the ball goes on, though nobody has come down yet. */
export const lastWaltz: Piece = {
  beatsPerMinute: 102,
  beatsPerBar: 3,
  bars: 48,
  write(score) {
    house(score);
    alone(score);
    couple(score);
    ball(score);
  },
};

/** What the hotel itself does. */
function house(score: Score): void {
  score.play(wind, SEATS.far, 0, melody("A4:10 r:6 | E5:9 r:14 | G4:10 r:9 | D5:9 r:14 | A4:10 r:8 | F5:9", 0.42));
  score.play(heart, { ...SEATS.bigDrum, gain: 0.7 }, 0, blows("x..o........", 29, 16));
  score.play(bell, SEATS.bells, 0, melody("A3:4", 0.8));
  score.play(bell, SEATS.bells, 16, melody("E3:4", 0.7));
}

function alone(score: Score): void {
  score.play(musicBox, { ...SEATS.bells, gain: 0.5, pan: -0.2 }, 0, WALTZ);
  score.play(hum, { ...SEATS.choir, gain: 0.36 }, 8, swelling(held(STEPS.slice(8), 52, 0.6), 0.3, 1));
}

/** Two pairs of shoes, and somebody who plucks the time for them. */
function couple(score: Score): void {
  score.play(plucked, { ...SEATS.plucked, gain: 0.34, pan: -0.3 }, 16, deep);
  picking(score, 16, high);
  score.play(strings, { ...SEATS.violins, gain: 0.3 }, 16, WALTZ);
  score.perform(clean, { ...SEATS.lead, gain: 0.26, hall: 0.5 }, 16, harmony(WALTZ, A_MINOR, -2));
  beat(score, 16, SHUFFLE, { times: 15, from: 0.6, to: 1.2 });
  beat(score, 31, TURN, { from: 0.6, to: 1.2 });
}

/** All of them. */
function ball(score: Score): void {
  strum(score, 32, high);
  score.perform(bass, SEATS.bass, 32, roots(STEPS, 24, 0.95));
  score.perform(lead, { ...SEATS.lead, gain: 0.36, hall: 0.35 }, 32, WALTZ);
  score.play(strings, SEATS.violins, 32, harmony(WALTZ, A_MINOR, 2));
  score.play(musicBox, { ...SEATS.bells, gain: 0.3 }, 32, WALTZ);
  beat(score, 32, { crash: "X..........." });
  beat(score, 32, BALL, { times: 15 });
  beat(score, 40, { crash: "X..........." });
  beat(score, 47, { kick: "x...........", floor: "....o...o..." });
}
