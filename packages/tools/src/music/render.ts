import { execFile, execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

import { onGramophone } from "./gramophone.ts";
import type { Piece } from "./piece.ts";
import { allies } from "./pieces/allies.ts";
import { axis } from "./pieces/axis.ts";
import { colossus } from "./pieces/colossus.ts";
import { comintern } from "./pieces/comintern.ts";
import { concierge } from "./pieces/concierge.ts";
import { doNotDisturb } from "./pieces/do-not-disturb.ts";
import { lastHand } from "./pieces/last-hand.ts";
import { lastWaltz } from "./pieces/last-waltz.ts";
import { newYearFoxtrot } from "./pieces/new-year-foxtrot.ts";
import { onslaught } from "./pieces/onslaught.ts";
import { rookmarch } from "./pieces/rookmarch.ts";
import { soprano } from "./pieces/soprano.ts";
import { wakeUpCall } from "./pieces/wake-up-call.ts";
import { Score } from "./score.ts";
import { RATE } from "./signal.ts";
import type { Stereo } from "./stage.ts";

const PIECES: Readonly<Record<string, Piece>> = {
  ...{ rookmarch, allies, axis, comintern, onslaught, colossus, concierge, soprano },
  "last-waltz": lastWaltz,
  "wake-up-call": wakeUpCall,
  "do-not-disturb": doNotDisturb,
  "last-hand": lastHand,
  "new-year-foxtrot": newYearFoxtrot,
};

/**
 * An encoder leaves a short silence at both ends. So the end of a piece comes once more before its start, and its
 * start after its end, and the game repeats what lies between.
 */
const MARGIN_SECONDS = 0.1;
/** Cymbals and distortion need more than an orchestra did. */
const KILOBITS = 128;

const target = fileURLToPath(new URL("../../../client/src/audio/music/", import.meta.url));

/** Plays the pieces named on the command line, or all of them, into files for the client. */
async function main(): Promise<void> {
  const wanted = process.argv.slice(2);
  const [first, ...more] = Object.entries(PIECES).filter(([name]) => wanted.length === 0 || wanted.includes(name));
  if (first === undefined) {
    throw new Error(`There is no such piece. There are ${Object.keys(PIECES).join(", ")}.`);
  }
  if (more.length === 0) {
    render(...first);
    return;
  }
  // Each piece takes a while, so every one gets a process of its own.
  const script = fileURLToPath(import.meta.url);
  const run = promisify(execFile);
  const runs = [first, ...more].map(([name]) => run(process.execPath, [script, name]));
  for (const { stdout } of await Promise.all(runs)) {
    process.stdout.write(stdout);
  }
}

function render(name: string, piece: Piece): void {
  mkdirSync(target, { recursive: true });
  const workshop = mkdtempSync(join(tmpdir(), "music-"));
  const score = new Score(piece);
  piece.write(score);
  const raw = join(workshop, `${name}.raw`);
  writeFileSync(raw, withMargins(piece.isOnGramophone === true ? onGramophone(score.record()) : score.record()));
  const format = ["-f", "f32le", "-ar", String(RATE), "-ac", "2"];
  const encoding = ["-c:a", "libmp3lame", "-b:a", `${String(KILOBITS)}k`, "-map_metadata", "-1"];
  execFileSync("ffmpeg", ["-y", "-v", "error", ...format, "-i", raw, ...encoding, join(target, `${name}.mp3`)]);
  const seconds = (piece.bars * piece.beatsPerBar * 60) / piece.beatsPerMinute;
  process.stdout.write(`${name}: ${seconds.toFixed(2)} s\n`);
  rmSync(workshop, { recursive: true });
}

function withMargins([left, right]: Stereo): Float32Array {
  const margin = Math.round(MARGIN_SECONDS * RATE);
  const { length } = left;
  const both = new Float32Array((length + margin * 2) * 2);
  for (let index = 0; index < length + margin * 2; index += 1) {
    const place = (index - margin + length) % length;
    both[index * 2] = left[place] ?? 0;
    both[index * 2 + 1] = right[place] ?? 0;
  }
  return both;
}

await main();
