import { bell, heart, hum, musicBox, strings, wind } from "../instruments.ts";
import { SEATS } from "../orchestra.ts";
import type { Piece } from "../piece.ts";
import { blows, chords, held, melody, type Note, type Score, swelling } from "../score.ts";

/** A lullaby in which one note is always wrong. */
const LULLABY = melody(
  `E5:1 C5:1 B4:1 r:1 | E5:1 C5:1 A4:1 r:1 | F5:1 D#5:1 B4:2 | r:4 |
   E5:1 C5:1 B4:1 r:1 | G#5:1 E5:1 C5:1 r:1 | B4:1 Bb4:1 A4:2 | r:4`,
  0.6,
);
const FOG = chords("Am:8 F:8 Am:8 Bb:4 E:4 Am:8 Dm:8 Bb:8 E:8");

/** Between two waves: nothing happens, and that is the worst of it. */
export const graveyard: Piece = {
  beatsPerMinute: 60,
  beatsPerBar: 4,
  bars: 16,
  write(score) {
    air(score);
    score.play(musicBox, { ...SEATS.bells, gain: 0.42 }, 2, LULLABY);
    score.play(musicBox, { ...SEATS.bells, gain: 0.42, pan: 0.5 }, 10, LULLABY.map(slower));
    score.play(bell, SEATS.bells, 0, melody("A3:4", 0.8));
    score.play(bell, SEATS.bells, 8, melody("Eb3:4", 0.8));
  },
};

function air(score: Score): void {
  score.play(strings, SEATS.basses, 0, steady([33, 40], 0.5));
  score.play(strings, SEATS.violins, 4, swelling(melody("E6:8 | F6:8", 0.3), 0.6, 1));
  score.play(strings, SEATS.violins, 12, melody("B5:8 | Bb5:8", 0.3));
  score.play(hum, SEATS.choir, 0, held(FOG, 52, 0.55));
  score.play(heart, { ...SEATS.bigDrum, gain: 0.8 }, 0, blows("x..o............", 29, 16));
  score.play(wind, SEATS.far, 0, melody("A4:7 r:3 | E5:6 r:5 | G4:8 r:2 | D5:7 r:4 | A4:8 r:3 | F5:6", 0.7));
}

/** Long notes that take each other over, so that nobody hears where one ends. */
function steady(pitches: readonly number[], force: number): Note[] {
  return Array.from({ length: 8 }, (_, index) => ({ at: index * 8, beats: 8.4, pitches, force }));
}

function slower(note: Note): Note {
  return { ...note, at: note.at + Math.floor(note.at / 4) * 0.12, force: note.force * 0.8 };
}
