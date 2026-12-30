import { picking, strum } from "../band.ts";
import { bass, clean, lead } from "../guitar.ts";
import { bell, heart, hum, musicBox, strings, wind } from "../instruments.ts";
import { type Beat, beat } from "../kit.ts";
import { SEATS } from "../orchestra.ts";
import type { Piece } from "../piece.ts";
import { arpeggio, chugs, roots } from "../riff.ts";
import { blows, chords, held, melody, type Score, swelling } from "../score.ts";

/** A lullaby in which one note is always wrong. */
const LULLABY = melody(
  `E5:1 C5:1 B4:1 r:1 | E5:1 C5:1 A4:1 r:1 | F5:1 D#5:1 B4:2 | r:4 |
   E5:1 C5:1 B4:1 r:1 | G#5:1 E5:1 C5:1 r:1 | B4:1 Bb4:1 A4:2 | r:4`,
  0.7,
);
const FOG = chords("Am:4 Am:4 F:2 E:2 E:4 Am:4 E:4 E:2 Am:2 Bb:2 E:2");
/** An answer from the next grave. */
const MOAN = melody(
  `r:2 ^A4:2 | C5:2 E4:2 | ^C5:2 B4:2 | ^G#4:4 | r:2 ^E5:2 | D5:1 C5:1 B4:2 | ^D5:2 C5:2 | Bb4:2 ^B4:2`,
  0.75,
);
/** Eight steps up and down the strings, and the ninth is not there. */
const PICKING = { order: [0, 2, 3, 4, 5, 4, 3, 2], beats: 0.5, from: 40, force: 0.85 } as const;

const SLOW: Beat = { kick: "x.....x.........", snare: "........x.......", ride: "x...o...x...o..." };
const LIMP: Beat = { kick: "x..x............", floor: "........x..o....", hat: "o...o...o...o..." };

/** Between two waves: the amplifiers hum, somebody counts bullets, and nobody says a word. */
export const graveyard: Piece = {
  beatsPerMinute: 76,
  beatsPerBar: 4,
  bars: 24,
  write(score) {
    air(score);
    for (const bar of [0, 8, 16]) {
      picking(score, bar, arpeggio(FOG, PICKING));
      score.play(hum, SEATS.choir, bar, held(FOG, 52, 0.7));
    }
    alone(score);
    awake(score);
  },
};

function air(score: Score): void {
  score.play(wind, SEATS.far, 0, melody("A4:9 r:5 | E5:8 r:8 | G4:9 r:4 | D5:8 r:7 | A4:9 r:5 | F5:8", 0.45));
  score.play(heart, { ...SEATS.bigDrum, gain: 0.8 }, 0, blows("x..o............", 29, 8));
  score.play(bell, SEATS.bells, 0, melody("A3:4", 0.9));
  score.play(bell, SEATS.bells, 8, melody("Eb3:4", 0.8));
}

/** A music box, and a guitar that plays along an octave below, far away. */
function alone(score: Score): void {
  score.play(musicBox, { ...SEATS.bells, gain: 0.4 }, 2, LULLABY.slice(0, 9));
  score.perform(bass, SEATS.bass, 8, roots(FOG, 24, 0.85));
  score.perform(clean, { ...SEATS.lead, gain: 0.3, hall: 0.5 }, 8, LULLABY);
  score.perform(lead, { ...SEATS.lead, gain: 0.2, hall: 0.6, pan: -0.3 }, 8, MOAN);
  beat(score, 8, LIMP, { times: 7, from: 0.8, to: 1.1 });
  beat(score, 15, { kick: "x.......x.......", floor: "x...x...x.x.xxxx" }, { from: 0.7, to: 1.3 });
}

/** Then it stirs. */
function awake(score: Score): void {
  strum(score, 16, chugs(FOG, "X...............", 40, 0.8));
  score.perform(lead, { ...SEATS.lead, gain: 0.3, hall: 0.4 }, 16, LULLABY);
  score.play(strings, SEATS.violins, 16, swelling(held(FOG, 74, 0.5), 0.6, 1.2));
  beat(score, 16, SLOW, { times: 8, from: 1.2, to: 0.9 });
  beat(score, 16, { crash: "x..............." });
  beat(score, 20, { splash: "x..............." });
}
