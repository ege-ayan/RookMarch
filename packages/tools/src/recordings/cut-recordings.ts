/** Cuts the sounds of the game out of the recordings. Needs ffmpeg, and the folder with both collections. */
import { spawnSync } from "node:child_process";
import { mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { argv, exit, stdout } from "node:process";

import { CUTS, type Cut, type Layer } from "./cuts.ts";
import { COLLECTIONS, SOURCES, type SourceName } from "./sources.ts";
import {
  driven,
  faded,
  filtered,
  LOOP,
  levelled,
  looped,
  mixed,
  onsetNear,
  Pass,
  SAMPLES_PER_SECOND,
  stretch,
} from "./studio.ts";

const OUTPUT = join(import.meta.dirname, "../../../client/src/audio/recordings");
const MOST_BYTES = 1 << 30;
/** The variable bit rate of the MP3 files, from 0 for the best to 9. */
const QUALITY = "5";

const [folder] = argv.slice(2);
if (folder === undefined) {
  stdout.write("Usage: pnpm --filter @rookmarch/tools recordings <folder with firearms/ and cinema/>\n");
  exit(1);
}

const heard = new Map<SourceName, Float32Array>();

function samplesOf(source: SourceName, root: string): Float32Array {
  const known = heard.get(source);
  if (known !== undefined) {
    return known;
  }
  const { status, stdout: bytes } = spawnSync(
    "ffmpeg",
    ["-v", "error", "-i", join(root, SOURCES[source]), "-ac", "1", "-ar", `${SAMPLES_PER_SECOND}`, "-f", "f32le", "-"],
    { maxBuffer: MOST_BYTES },
  );
  if (status !== 0) {
    throw new Error(`Cannot read ${SOURCES[source]}`);
  }
  const samples = new Float32Array(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
  heard.set(source, samples);
  return samples;
}

function layerOf({ from, at, gain = 1, rate = 1, high, low }: Layer, length: number, root: string): Float32Array {
  const samples = samplesOf(from, root);
  const cut = levelled(stretch(samples, { from: onsetNear(samples, at), length, rate }));
  const upper = high === undefined ? cut : filtered(cut, Pass.high, high);
  const both = low === undefined ? upper : filtered(upper, Pass.low, low);
  return both.map((sample) => sample * gain);
}

function soundOf(
  layers: readonly Layer[],
  { seconds, drive = 1, dies, isLoop = false }: Cut,
  root: string,
): Float32Array {
  const length = Math.round((seconds + (isLoop ? LOOP.crossed : 0)) * SAMPLES_PER_SECOND);
  const sound = driven(mixed(layers.map((layer) => layerOf(layer, length, root))), drive);
  return isLoop ? looped(sound) : faded(sound, dies ?? null);
}

function write(name: string, samples: Float32Array): void {
  const raw = ["-f", "f32le", "-ar", `${SAMPLES_PER_SECOND}`, "-ac", "1", "-i", "-"];
  const mp3 = ["-map_metadata", "-1", "-codec:a", "libmp3lame", "-q:a", QUALITY];
  const { status } = spawnSync("ffmpeg", ["-v", "error", "-y", ...raw, ...mp3, join(OUTPUT, `${name}.mp3`)], {
    input: new Uint8Array(samples.buffer),
  });
  if (status !== 0) {
    throw new Error(`Cannot write ${name}`);
  }
}

/** Where every sound comes from, for whoever wants to know what they may do with it. */
function sourcesText(): string {
  const rows = Object.entries<Cut>(CUTS).map(([name, { takes }]) => {
    const files = new Set(takes.flat().map(({ from }) => SOURCES[from]));
    return `| \`${name}\` | ${[...files].join("<br>")} |`;
  });
  return [
    "# Where the sounds come from",
    "",
    "This file is written by `pnpm --filter @rookmarch/tools recordings`.",
    "",
    "Every sound here is cut from recordings that their owners have given to the public domain under",
    "[CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). Both collections are kept by the Internet Archive.",
    "",
    `- \`firearms\`: ${COLLECTIONS.firearms.name}, item \`${COLLECTIONS.firearms.item}\`.`,
    `- \`cinema\`: ${COLLECTIONS.cinema.name}. The folder of each file is the item that it is in.`,
    "",
    "| Sound | Recordings |",
    "| --- | --- |",
    ...rows,
    "",
  ].join("\n");
}

mkdirSync(OUTPUT, { recursive: true });
for (const file of readdirSync(OUTPUT).filter((name) => name.endsWith(".mp3"))) {
  rmSync(join(OUTPUT, file));
}
for (const [name, cut] of Object.entries<Cut>(CUTS)) {
  for (const [index, layers] of cut.takes.entries()) {
    write(`${name}.${index + 1}`, soundOf(layers, cut, folder));
  }
}
writeFileSync(join(OUTPUT, "SOURCES.md"), sourcesText());
