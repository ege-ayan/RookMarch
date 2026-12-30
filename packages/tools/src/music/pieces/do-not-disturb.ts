import { bass } from "../guitar.ts";
import { anvil, bell, bigDrum, heart, hum, musicBox, strings, wind } from "../instruments.ts";
import { DRUMS, SEATS } from "../orchestra.ts";
import type { Piece } from "../piece.ts";
import { blows, melody, type Note, type Score, shifted, swelling } from "../score.ts";
import { WALTZ } from "./last-waltz.ts";

/** Notes that lie so close together that they fight. */
function cluster(at: number, beats: number, pitches: readonly number[], force: number): Note {
  return { at, beats, pitches, force };
}

/** While the corridor is empty: a clock, a heart, and somebody on the floor above who plays the waltz from memory. */
export const doNotDisturb: Piece = {
  beatsPerMinute: 60,
  beatsPerBar: 4,
  bars: 24,
  write(score) {
    // The clock is a little faster than it should be, but only here.
    score.play(anvil, { ...SEATS.anvil, gain: 0.07, hall: 0.3 }, 0, blows("X...o...X...o...", DRUMS.anvil + 12, 24));
    score.play(heart, { ...SEATS.bigDrum, gain: 0.95 }, 0, blows("x.o.............", 28, 12));
    score.play(heart, { ...SEATS.bigDrum, gain: 1.05 }, 12, blows("X.x.....X.x.....", 28, 12));
    score.play(wind, SEATS.far, 0, melody("G4:11 r:9 | D5:10 r:14 | F4:11 r:9 | C5:10 r:12", 0.5));
    dread(score);
    memory(score);
  },
};

function dread(score: Score): void {
  score.play(hum, { ...SEATS.choir, gain: 0.4 }, 0, [
    cluster(4, 14, [40, 41], 0.7),
    cluster(24, 14, [41, 42, 47], 0.7),
    cluster(48, 14, [40, 46], 0.8),
    cluster(68, 24, [40, 41, 46, 47], 0.9),
  ]);
  // High up, where one cannot say whether it is in the ear or in the room.
  score.play(strings, { ...SEATS.violins, gain: 0.13, hall: 0.7 }, 0, [
    ...swelling([cluster(16, 12, [88, 89], 0.6)], 1, 1),
    cluster(40, 14, [90, 91, 95], 0.65),
    cluster(76, 18, [88, 89, 94, 95], 0.9),
  ]);
  score.perform(
    bass,
    { ...SEATS.bass, gain: 0.35, hall: 0.4 },
    0,
    melody("r:10 E1:8 r:14 F1:8 r:16 E1:8 r:8 Bb1:4 E1:8", 0.8),
  );
  score.play(bell, { ...SEATS.bells, gain: 0.2 }, 6, melody("Eb3:6 r:30 E3:6", 0.6));
  // Three knocks. One waits for the fourth.
  score.play(bigDrum, { ...SEATS.bigDrum, gain: 0.5, pan: -0.8, hall: 0.6 }, 9, blows("X.X.X...........", 40, 1));
  score.play(bigDrum, { ...SEATS.bigDrum, gain: 0.6, pan: 0.8, hall: 0.5 }, 19, blows("X.X.X...........", 40, 1));
}

/** It forgets how it goes on. */
function memory(score: Score): void {
  const box = { ...SEATS.bells, gain: 0.2, pan: 0.6, hall: 0.9 };
  score.play(musicBox, box, 3, WALTZ.slice(0, 5));
  score.play(musicBox, box, 11, WALTZ.slice(0, 8));
  score.play(musicBox, { ...box, pan: -0.6 }, 20, shifted(WALTZ.slice(0, 5), -1));
}
