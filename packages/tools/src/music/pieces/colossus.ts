import { duel, riff, solo } from "../band.ts";
import { anvil, bell, bigDrum, choir, engine, horns, rise, trombones, trumpets, tuba } from "../instruments.ts";
import { type Beat, beat } from "../kit.ts";
import { DRUMS, SEATS } from "../orchestra.ts";
import type { Piece } from "../piece.ts";
import { chugs, harmony, picked, powered } from "../riff.ts";
import { blows, chords, held, melody, ostinato, type Score, shifted, swelling } from "../score.ts";

const D_MINOR = "D E F G A Bb C";
const D_HARSH = "D E F G A Bb C#";

/** Two feet, of which one drags. */
const RIFF = powered(
  melody(
    `D2:0.75 _D2:0.25 r:0.5 _D2:0.25 _D2:0.25 D2:0.5 r:0.25 _D2:0.25 Eb2:0.5 C#2:0.5 |
     D2:0.75 _D2:0.25 r:0.5 _D2:0.25 _D2:0.25 F2:0.5 Eb2:0.5 A1:1`,
    1,
  ),
);
const MARCH_CHORDS = chords("Dm:4 Dm:4 Bb:4 A:4 Dm:4 Gm:4 Eb:4 A:4");
/** It rises like something that gets to its feet, and falls like its tread. */
const WRATH = melody(
  `D4:1.5 F4:0.5 E4:1 D4:1 | A3:2 D4:2 | F4:1 F4:1 G4:1 F4:1 | E4:1 C#4:1 A3:2 |
   A4:1.5 F4:0.5 G4:1 A4:1 | G4:1 D4:1 Bb3:2 | Bb4:1.5 A4:0.5 G4:1 Eb4:1 | E4:2 C#4:2`,
  0.95,
);
/** Over the chord of A, the second voice needs its C sharp. */
const WRATH_ABOVE = shifted(WRATH, 12).flatMap((note) => {
  return harmony([note], Math.floor(note.at / 4) % 4 === 3 ? D_HARSH : D_MINOR, 2);
});
const ALARM = melody(
  `^D5:3 r:1 | F5:1.5 E5:0.5 ^D5:2 | D5:3 F5:1 | E5:2 C#5:2 |
   ^A5:3 r:1 | G5:1.5 F5:0.5 D5:2 | G5:2 Bb5:2 | ^A5:4`,
  0.95,
);
const SWARM = {
  pattern: [0, 12, 0, 3, 0, 12, 1, 0, 0, 12, 0, 3, 7, 6, 3, 1],
  beats: 0.25,
  from: 36,
  force: 0.75,
} as const;
const GATHERING = chords("Dm:4 Eb:4 Gm:4 A:4");
const TOLL = melody("D3:8 | A2:8 | D3:8 | Bb2:8 | D3:8 | A2:8 | D3:8 | Bb2:8", 0.9);

const HIT: Beat = { crash: "X...............", splash: "X..............." };
const TREAD: Beat = { kick: "X..x..xxX..x....", snare: "........X.......", china: "X...X...X...X..." };
const CRUSH: Beat = { kick: "X..xxxX.x..xxxX.", snare: "........X.......", ride: "X.x.X.x.X.x.X.x." };
const QUAKE: Beat = { kick: "XxxxXxxxXxxxXxxx", snare: "....X.......X...", china: "X...X...X...X..." };
const TUMBLE: Beat = {
  kick: "X...X...X.X.XXXX",
  snare: "X.XX....X.......",
  high: "....XXX.........",
  middle: ".........XXX....",
  floor: "............XXXX",
};

/** While something walks that is as big as a house. */
export const colossus: Piece = {
  beatsPerMinute: 88,
  beatsPerBar: 4,
  bars: 32,
  write(score) {
    steps(score);
    tread(score);
    gathering(score);
    everything(score, 16);
    everything(score, 24);
    beat(score, 16, CRUSH, { times: 7 });
    beat(score, 24, QUAKE, { times: 7 });
    duel(score, 16, shifted(WRATH, 12), WRATH_ABOVE);
    alarm(score);
  },
};

function steps(score: Score): void {
  score.play(bigDrum, { ...SEATS.bigDrum, gain: 0.7 }, 0, blows("X...............", DRUMS.big - 3, 12));
  score.play(bigDrum, { ...SEATS.bigDrum, gain: 0.7 }, 16, blows("X...............", DRUMS.big - 3, 16));
  score.play(anvil, SEATS.anvil, 0, blows("........X.......", DRUMS.anvil - 7, 32));
  score.play(bell, SEATS.bells, 0, TOLL);
  score.play(bell, SEATS.bells, 16, TOLL);
}

function tread(score: Score): void {
  riff(score, 0, RIFF);
  riff(score, 2, RIFF);
  beat(score, 0, HIT);
  beat(score, 0, TREAD, { times: 3 });
  beat(score, 3, TUMBLE);
  riff(score, 4, chugs(MARCH_CHORDS, "X..x-.xxX..x-.xx", 33, 1));
  score.play(engine, SEATS.engine, 4, ostinato(MARCH_CHORDS, SWARM));
  solo(score, 4, WRATH);
  score.play(trombones, SEATS.trombones, 4, shifted(WRATH, -12));
  score.play(tuba, SEATS.tuba, 4, shifted(WRATH, -24));
  beat(score, 4, HIT);
  beat(score, 8, HIT);
  beat(score, 4, TREAD, { times: 7 });
  beat(score, 11, TUMBLE);
}

/** It stands still and draws breath. */
function gathering(score: Score): void {
  score.play(choir, SEATS.choir, 12, swelling(held(GATHERING, 57, 1), 0.5, 1.3));
  score.play(engine, SEATS.engine, 12, swelling(ostinato(GATHERING, SWARM), 0.4, 1.2));
  riff(score, 14, swelling(chugs(chords("Gm:4 A:4"), "xxxxxxxxxxxxxxxx", 33, 1), 0.5, 1));
  score.play(horns, SEATS.horns, 14, swelling(melody("D4:2 G4:2 | A4:2 C#5:2", 1), 0.7, 1.1));
  score.play(rise, SEATS.air, 14, melody("C5:8", 1));
  beat(score, 12, HIT);
  beat(score, 12, { floor: "X..x....X..x....", kick: "X.......X......." }, { times: 2, from: 0.7 });
  beat(score, 14, { floor: "X.x.X.x.X.x.X.x.", kick: "X...X...X...X...", snare: "x...x...x...x..." }, { from: 0.7 });
  beat(
    score,
    15,
    { kick: "X.X.X.X.XXXXXXXX", snare: "x.x.x.x.XXXXXXXX", floor: "X.X.X.X.X.X.X.X." },
    { from: 0.7, to: 1.1 },
  );
}

function everything(score: Score, bar: number): void {
  riff(score, bar, chugs(MARCH_CHORDS, "X..xxxX.x..xxxX.", 33, 1));
  score.play(horns, SEATS.horns, bar, WRATH);
  score.play(trombones, SEATS.trombones, bar, shifted(WRATH, -12));
  score.play(choir, SEATS.choir, bar, held(MARCH_CHORDS, 62, 1));
  score.play(engine, SEATS.engine, bar, ostinato(MARCH_CHORDS, SWARM));
  beat(score, bar, HIT);
  beat(score, bar + 4, HIT);
  beat(score, bar + 7, TUMBLE);
}

function alarm(score: Score): void {
  score.play(trumpets, SEATS.trumpets, 24, ALARM);
  duel(score, 24, ALARM, picked(shifted(WRATH, 12), 0.25));
}
