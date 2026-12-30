import { duel, picking, riff, solo, strum } from "../band.ts";
import { bass } from "../guitar.ts";
import { choir, horns, rise, trumpets } from "../instruments.ts";
import { type Beat, beat } from "../kit.ts";
import { SEATS } from "../orchestra.ts";
import type { Piece } from "../piece.ts";
import { arpeggio, chugs, harmony, powered, roots } from "../riff.ts";
import { chords, held, melody, type Score, shifted, swelling } from "../score.ts";

const G_MAJOR = "G A B C D E F#";
const A_MAJOR = "A B C# D E F# G#";

const RIFF = powered(
  melody(
    `_E2:0.5 _E2:0.25 _E2:0.25 G2:0.75 _E2:0.25 _E2:0.5 A2:0.5 _E2:0.25 _E2:0.25 B2:0.5 |
     _E2:0.5 _E2:0.25 _E2:0.25 D3:0.75 _E2:0.25 _E2:0.5 B2:0.5 A2:0.5 G2:0.5 |
     _E2:0.5 _E2:0.25 _E2:0.25 G2:0.75 _E2:0.25 _E2:0.5 A2:0.5 _E2:0.25 _E2:0.25 B2:0.5 |
     C3:1.5 D3:1.5 B2:1`,
    0.95,
  ),
);
const HOOK = melody(
  `B4:1.5 D5:0.5 ^E5:2 | r:0.5 G5:0.5 F#5:0.5 D5:0.5 ^E5:2 | B4:1.5 D5:0.5 E5:1 G5:1 | G5:1.5 A5:1.5 F#5:1`,
  0.9,
);
const THEME = melody(
  `D4:1 G4:2 A4:1 | A4:3 D4:1 | G4:1 B4:2 D5:1 | C5:2 B4:1 G4:1 |
   D5:2 B4:1 G4:1 | E5:2 D5:1 C5:1 | C5:1 B4:1 A4:1 F#4:1 | G4:4`,
  0.9,
);
const THEME_CHORDS = "G:4 D/F#:4 Em:4 C:4 G/B:4 C:4 Am:2 D:2 G:4";
const LONGING = melody(
  `^E5:3 D5:1 | E5:1.5 D5:0.5 C5:1 G4:1 | B4:3 D5:1 | ^A4:4 |
   G5:2 F#5:1 E5:1 | ^E5:3 C5:1 | Eb5:2 D5:1 C5:1 | D5:2 E5:2`,
  0.9,
);
/** Its last chord opens the door to a key that lies a whole step higher. */
const LONGING_CHORDS = chords("Em:4 C:4 G/B:4 D:4 Em:4 C:4 Cm:4 D:2 E:2");
const HOME = "A:4 E/G#:4 F#m:4 D:4 A/C#:4 D:4 Bm:2 E:2 A:4";
const WAY_BACK = chords("C:4 D:4 B:4 B:4");

const DRIVE: Beat = { kick: "X.....x.X.x.....", snare: "....X.......X...", hat: "X.x.X.x.X.x.X.x." };
const ROAR: Beat = { kick: "X..xX...X.x.X..x", snare: "....X.......X...", open: "X...X...X...X..." };
const CHARGE: Beat = { kick: "X.xxX.xxX.xxX.xx", snare: "....X.......X...", ride: "X...X...X...X..." };
const WIDE: Beat = { kick: "X.....x.........", snare: "........X.......", ride: "X...x...X...x..." };
const TUMBLE: Beat = {
  kick: "X...X...X...X...",
  snare: "....X.xxXX......",
  high: "..........XX....",
  middle: "............XX..",
  floor: "..............XX",
};
const HIT: Beat = { crash: "X...............", splash: "X..............." };

/** What is heard in the menu: a call to arms, which gets a key higher before it starts again. */
export const rookmarch: Piece = {
  beatsPerMinute: 140,
  beatsPerBar: 4,
  bars: 48,
  write(score) {
    arrival(score);
    verse(score);
    chorus(score, 20, THEME_CHORDS, { notes: THEME, scale: G_MAJOR });
    beat(score, 20, ROAR, { times: 7 });
    longing(score);
    chorus(score, 36, HOME, { notes: shifted(THEME, 2), scale: A_MAJOR });
    score.play(trumpets, SEATS.trumpets, 36, shifted(THEME, 2));
    beat(score, 36, CHARGE, { times: 8 });
    wayBack(score);
  },
};

function arrival(score: Score): void {
  for (const bar of [0, 4, 8]) {
    riff(score, bar, RIFF);
    beat(score, bar, HIT);
  }
  beat(score, 0, { kick: "X...X...X...X...", open: "X...X...X...X..." }, { times: 3, from: 0.8 });
  beat(score, 3, TUMBLE);
  beat(score, 4, DRIVE, { times: 7 });
  beat(score, 11, TUMBLE);
  duel(score, 8, HOOK, harmony(HOOK, G_MAJOR, -2));
}

/** One guitar tells the theme in a low voice, and the horns stand behind it. */
function verse(score: Score): void {
  riff(score, 12, chugs(chords(THEME_CHORDS), "X..xx.xxX..xx.xx", 38));
  solo(score, 12, THEME);
  score.play(horns, SEATS.horns, 12, THEME);
  beat(score, 12, HIT);
  beat(score, 12, DRIVE, { times: 7 });
  beat(score, 19, TUMBLE);
}

function chorus(score: Score, bar: number, changes: string, { notes, scale }: Sung): void {
  strum(score, bar, chugs(chords(changes), "X...X.X...X.X.X.", 38, 0.95));
  duel(score, bar, shifted(notes, 12), harmony(notes, scale, 5));
  score.play(choir, SEATS.choir, bar, held(chords(changes), 64, 0.7));
  score.play(horns, SEATS.horns, bar, notes);
  for (const start of [bar, bar + 4]) {
    beat(score, start, HIT);
  }
}

type Sung = { notes: ReturnType<typeof melody>; scale: string };

/** The storm holds its breath. */
function longing(score: Score): void {
  beat(score, 27, TUMBLE);
  beat(score, 28, HIT);
  picking(score, 28, arpeggio(LONGING_CHORDS, { order: [0, 2, 3, 4, 5, 4, 3, 2], beats: 0.5, from: 40, force: 0.8 }));
  score.perform(bass, SEATS.bass, 28, roots(LONGING_CHORDS.slice(0, 4), 24, 0.85));
  solo(score, 28, LONGING);
  score.play(choir, SEATS.choir, 28, swelling(held(LONGING_CHORDS, 60, 0.8), 0.6, 1.2));
  beat(score, 28, WIDE, { times: 6 });
  strum(score, 32, chugs(LONGING_CHORDS.slice(4).map(fromStart), "X...............", 38, 0.85));
  beat(score, 34, { kick: "X...X...X.X.XXXX", floor: "X.x.X.x.X.x.X.x.", snare: "................" });
  beat(
    score,
    35,
    { kick: "X...X...X...X...", snare: "x.x.x.x.XXXXXXXX", floor: "X.X.X.X.X.X.X.X." },
    { from: 0.6, to: 1.1 },
  );
  score.play(rise, SEATS.air, 34, melody("C5:8", 0.9));
}

function wayBack(score: Score): void {
  riff(score, 44, chugs(WAY_BACK, "X..xxxxxX..xxxxx", 38));
  duel(
    score,
    44,
    arpeggio(WAY_BACK, { order: [0, 1, 2, 3, 4, 3, 2, 1], beats: 0.25, from: 69, force: 0.85 }),
    arpeggio(WAY_BACK, { order: [1, 2, 3, 4, 5, 4, 3, 2], beats: 0.25, from: 57, force: 0.85 }),
  );
  score.play(choir, SEATS.choir, 44, swelling(held(WAY_BACK, 64, 0.8), 0.8, 1.2));
  beat(score, 44, HIT);
  beat(score, 44, CHARGE, { times: 3 });
  beat(score, 46, HIT);
  beat(score, 47, TUMBLE);
}

function fromStart<Part extends { at: number }>(part: Part, _: number, [first]: readonly Part[]): Part {
  return { ...part, at: part.at - (first?.at ?? 0) };
}
