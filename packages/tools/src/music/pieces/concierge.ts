import { riff, solo } from "../band.ts";
import { clean } from "../guitar.ts";
import { anvil, choir, engine, horns, musicBox, plucked, strings, trombones } from "../instruments.ts";
import { type Beat, beat } from "../kit.ts";
import { DRUMS, SEATS } from "../orchestra.ts";
import type { Piece } from "../piece.ts";
import { chugs, powered } from "../riff.ts";
import { blows, chords, held, melody, ostinato, type Score, shifted, stabs, swelling } from "../score.ts";

/** On tiptoe over a thick carpet. */
const TIPTOE = melody(
  `C3:0.5 r:0.5 Eb3:0.5 r:0.5 F#3:0.5 r:0.5 G3:0.5 r:0.5 | Ab3:0.5 r:0.5 G3:0.5 r:0.5 F#3:0.5 Eb3:0.5 B2:0.5 r:0.5`,
  0.9,
);
/** The same steps, once he does not have to be polite any more. */
const STOMP = powered(
  melody(
    `C2:0.5 _C2:0.25 _C2:0.25 Eb2:0.5 _C2:0.5 F#2:0.5 _C2:0.25 _C2:0.25 G2:0.5 _C2:0.5 |
     Ab2:0.5 G2:0.5 F#2:0.5 _C2:0.25 _C2:0.25 Eb2:1 _C2:0.5 B1:0.5`,
    1,
  ),
);
const HALL = chords("Cm:4 Cm:4 Ab:4 G:4 Cm:4 Fm:4 F#dim:4 G:4");
const MANNERS = melody(
  `G4:1.5 F#4:0.5 G4:1 C5:1 | Eb5:2 D5:2 | C5:1 B4:1 C5:1 Ab4:1 | G4:4 |
   G4:1.5 F#4:0.5 G4:1 Eb5:1 | F5:2 C5:2 | C5:1 A4:1 F#4:1 Eb5:1 | D5:2 B4:2`,
  0.9,
);
/** It is struck once, and then nobody dares to breathe. */
const DING = melody("C7:1", 1);

const HIT: Beat = { crash: "X...............", splash: "X..............." };
const TIPS: Beat = { hat: "o...x...o...x...", kick: "x..............." };
const MARCH: Beat = { kick: "X.xxX...X.xxX...", snare: "....X.......X..x", ride: "X.x.X.x.X.x.X.x." };
const TWICE: Beat = { kick: "XxxxXxxxXxxxXxxx", snare: "....X.......X...", china: "X...X...X...X..." };
const TUMBLE: Beat = {
  kick: "X...X...XXXXXXXX",
  snare: "X.XXX.XX........",
  middle: "........XXXX....",
  floor: "............XXXX",
};

/** He comes when one rings, and he is always already there. */
export const concierge: Piece = {
  beatsPerMinute: 138,
  beatsPerBar: 4,
  bars: 48,
  write(score) {
    score.play(anvil, { ...SEATS.anvil, gain: 0.12 }, 0, blows("X...o...X...o...", DRUMS.anvil + 9, 48));
    creeping(score, 0);
    stomping(score, 8);
    serving(score, 16);
    creeping(score, 24);
    stomping(score, 32);
    serving(score, 40);
    score.play(choir, SEATS.choir, 40, held(HALL, 60, 1));
    score.play(
      engine,
      SEATS.engine,
      40,
      ostinato(HALL, { pattern: [0, 12, 3, 12, 6, 12, 7, 12], beats: 0.5, from: 36, force: 0.8 }),
    );
  },
};

function creeping(score: Score, bar: number): void {
  for (const step of [0, 2, 4]) {
    score.play(plucked, { ...SEATS.plucked, gain: 0.42 }, bar + step, TIPTOE);
    score.play(strings, { ...SEATS.violins, gain: 0.1 }, bar + step, shifted(TIPTOE, 24));
  }
  score.perform(clean, { ...SEATS.lead, gain: 0.3 }, bar + 2, shifted(TIPTOE, 12));
  score.play(musicBox, { ...SEATS.bells, gain: 0.55, pan: 0 }, bar, DING);
  beat(score, bar + 2, TIPS, { times: 4 });
  // Here everything stops, and one hears only the bell.
  score.play(musicBox, { ...SEATS.bells, gain: 0.8, pan: 0 }, bar + 6, DING);
  beat(score, bar + 7, { snare: "............XXXX", kick: "............X.X." });
}

function stomping(score: Score, bar: number): void {
  for (const step of [0, 2, 4, 6]) {
    riff(score, bar + step, STOMP);
    beat(score, bar + step, HIT);
  }
  score.play(trombones, SEATS.trombones, bar + 4, shifted(TIPTOE, -12));
  score.play(trombones, SEATS.trombones, bar + 6, shifted(TIPTOE, -12));
  beat(score, bar, MARCH, { times: 7 });
  beat(score, bar + 7, TUMBLE);
}

function serving(score: Score, bar: number): void {
  riff(score, bar, chugs(HALL, "X.xxX.xxX..xX.xx", 36, 1));
  solo(score, bar, MANNERS);
  score.play(horns, SEATS.horns, bar, shifted(MANNERS, -12));
  score.play(strings, SEATS.violins, bar, swelling(stabs(held(HALL, 74, 0.8), [0, 1, 2, 3], 0.4), 0.7, 1.2));
  beat(score, bar, HIT);
  beat(score, bar + 4, HIT);
  beat(score, bar, TWICE, { times: 7 });
  beat(score, bar + 7, TUMBLE);
}
