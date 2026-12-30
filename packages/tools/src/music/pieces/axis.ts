import { duel, riff, solo, strum } from "../band.ts";
import { anvil, bigDrum, choir, engine, horns, rise, shout, trombones, trumpets, tuba } from "../instruments.ts";
import { type Beat, beat } from "../kit.ts";
import { DRUMS, SEATS } from "../orchestra.ts";
import type { Piece } from "../piece.ts";
import { chugs, harmony, powered } from "../riff.ts";
import { blows, chords, held, melody, ostinato, type Score, shifted, stabs, swelling } from "../score.ts";

const C_MINOR = "C D Eb F G Ab B";

const RIFF = powered(
  melody(
    `_C2:0.25 _C2:0.25 Eb2:0.5 _C2:0.25 _C2:0.25 Db2:0.5 _C2:0.25 _C2:0.25 F#2:0.5 F2:0.5 Eb2:0.5 |
     _C2:0.25 _C2:0.25 Eb2:0.5 _C2:0.25 _C2:0.25 Db2:0.5 C2:1.25 r:0.25 B1:0.5`,
    0.95,
  ),
);
const THREAT = melody(
  `C3:1.5 D3:0.5 Eb3:2 | G3:1.5 F#3:0.5 G3:2 | Ab3:1.5 G3:0.5 Eb3:2 | D3:3 B2:1 |
   C3:1.5 D3:0.5 Eb3:1 G3:1 | C4:1.5 Bb3:0.5 Ab3:1 F3:1 | Ab3:2 F3:1 Db3:1 | G3:3 B2:1`,
  0.95,
);
const THREAT_CHORDS = chords("Cm:4 Cm:4 Ab:4 G:4 Cm:4 Fm:4 Db:4 G:4");
const PRIDE = melody(
  `C5:2 Ab4:1 C5:1 | Eb5:1.5 D5:0.5 C5:2 | C5:1 Eb5:1 D5:1 F5:1 | ^Eb5:3 C5:1 |
   F5:1.5 Eb5:0.5 C5:1 Ab4:1 | Db5:1.5 Eb5:0.5 F5:2 | D5:1.5 Eb5:0.5 D5:1 B4:1 | ^G4:4`,
  0.9,
);
const PRIDE_CHORDS = chords("Fm:4 Cm:4 Ab:2 Bb:2 Cm:4 Fm:4 Db:4 G:4 G7:4");
const RUIN = chords("Cm:4 Db:4 Cm:4 G:4");

/** An engine that never stops. */
const ENGINE = { pattern: [0, 0, 12, 0, 0, 3, 0, 12], beats: 0.25, from: 36, force: 0.8 } as const;
const IDLE = chords("Cm:4 Cm:4 Cm:4 Cm:4");

const HIT: Beat = { crash: "X...............", splash: "X..............." };
/** No swing and no mercy. */
const PRESS: Beat = { kick: "X...X...X...X...", snare: "....X.......X...", hat: "xoxoxoxoxoxoxoxo" };
const PISTONS: Beat = { kick: "X.xxX.xxX.xxX.xx", snare: "....X.......X...", open: "X...X...X...X..." };
const FALL: Beat = { kick: "X..x..X..x..X...", snare: "........X.......", china: "X...X...X...X..." };
const STAMP: Beat = { kick: "X.X.X.X.XXXXXXXX", snare: "....X...X.X.XXXX", floor: "X.X.X.X.X.X.X.X." };

/** A factory at night: everything is steel, and it comes nearer. */
export const axis: Piece = {
  beatsPerMinute: 104,
  beatsPerBar: 4,
  bars: 36,
  write(score) {
    factory(score, 0);
    threat(score, 4);
    solo(score, 4, shifted(THREAT, 12));
    pride(score);
    ruin(score);
    threat(score, 24);
    judgement(score);
    factory(score, 32);
    solo(score, 32, melody("^C5:4 | ^Eb5:2 Db5:1 C5:1 | ^G5:3 F#5:1 | ^G5:2 Ab5:1 B4:1", 0.9));
    beat(score, 35, STAMP, { from: 0.7 });
  },
};

function factory(score: Score, bar: number): void {
  riff(score, bar, RIFF);
  riff(score, bar + 2, RIFF);
  score.play(engine, SEATS.engine, bar, ostinato(IDLE, ENGINE));
  beat(score, bar, HIT);
  beat(score, bar, PRESS, { times: 3 });
  if (bar === 0) {
    beat(score, 3, STAMP, { from: 0.7 });
  }
  hammer(score, bar, 4);
}

function threat(score: Score, bar: number): void {
  score.play(trombones, SEATS.trombones, bar, THREAT);
  score.play(tuba, SEATS.tuba, bar, shifted(THREAT, -12));
  score.play(engine, SEATS.engine, bar, ostinato(THREAT_CHORDS, ENGINE));
  riff(score, bar, chugs(THREAT_CHORDS, "xxX.xxX.xxX.X.X.", 36));
  beat(score, bar, HIT);
  beat(score, bar + 4, HIT);
  beat(score, bar, PRESS, { times: 7 });
  beat(score, bar + 7, STAMP, { from: 0.7 });
  hammer(score, bar, 8);
}

function pride(score: Score): void {
  strum(score, 12, chugs(PRIDE_CHORDS, "X..xX.xxX..xX.xx", 36, 0.95));
  duel(score, 12, PRIDE, harmony(PRIDE, C_MINOR, 2));
  score.play(trumpets, SEATS.trumpets, 12, PRIDE);
  score.play(horns, SEATS.horns, 12, shifted(PRIDE, -12));
  score.play(choir, SEATS.choir, 12, held(PRIDE_CHORDS, 63, 0.85));
  beat(score, 12, HIT);
  beat(score, 16, HIT);
  beat(score, 12, PISTONS, { times: 7 });
  beat(score, 19, STAMP, { from: 0.7 });
}

/** For four bars it only falls, again and again. */
function ruin(score: Score): void {
  riff(score, 20, chugs(RUIN, "X..xX-X..xX-X-xx", 36, 1));
  score.play(engine, SEATS.engine, 20, ostinato(RUIN, ENGINE));
  score.play(bigDrum, SEATS.bigDrum, 20, blows("X.......X.......", DRUMS.big, 3));
  score.play(tuba, SEATS.tuba, 20, stabs(held(RUIN, 36, 0.9), [0, 2], 1.4));
  score.play(choir, SEATS.choir, 20, swelling(held(RUIN, 58, 0.9), 0.6, 1.3));
  score.play(shout, SEATS.shouts, 20, blows("........X....... | ........X.....X.", 55, 2));
  score.play(rise, SEATS.air, 22, melody("C5:8", 1));
  beat(score, 20, HIT, { times: 3 });
  beat(score, 20, FALL, { times: 3 });
  beat(score, 23, STAMP, { from: 0.6, to: 1.1 });
}

/** The second time a choir and all the trumpets stand behind the threat. */
function judgement(score: Score): void {
  score.play(trumpets, SEATS.trumpets, 24, shifted(THREAT, 12));
  score.play(choir, SEATS.choir, 24, held(THREAT_CHORDS, 62, 0.95));
  score.play(horns, SEATS.horns, 24, stabs(held(THREAT_CHORDS, 57, 0.7), [1, 3], 0.4));
  duel(score, 24, shifted(THREAT, 24), harmony(shifted(THREAT, 24), C_MINOR, 2));
  beat(score, 24, { kick: "..xx..xx..xx..xx", china: "....X.......X..." }, { times: 7 });
}

function hammer(score: Score, bar: number, times: number): void {
  score.play(anvil, SEATS.anvil, bar, blows("....X.......X..x", DRUMS.anvil, times));
}
