import { readdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

import { BUILT_FILES } from "./built-file.ts";

/** The built files of the last releases, the newest first. Every release puts this online with itself. */
export const RELEASES_FILE = "releases.json";

/** Of so many releases, the newest included, the files stay online. */
const KEPT = 4;
const PATIENCE_MS = 20_000;

type Release = readonly string[];

/**
 * Adds the files of the last releases to a new one in `folder`. A page that somebody has open, or that an old copy of
 * is still handed out, goes on finding what it was built with.
 */
export async function keepFormerFiles(origin: string, folder: string): Promise<void> {
  const files = join(folder, BUILT_FILES);
  const current: Release = await readdir(files);
  const former = (await liveReleases(origin)).filter((release) => release.join() !== current.join()).slice(0, KEPT - 1);
  const missing = [...new Set(former.flat())].filter((name) => !current.includes(name));
  const contents = await Promise.all(missing.map((name) => liveFile(origin, name)));
  const lost = new Set<string>();
  for (const [index, name] of missing.entries()) {
    const content = contents[index] ?? null;
    if (content === null) {
      lost.add(name);
    } else {
      await writeFile(join(files, name), content);
    }
  }
  if (lost.size > 0) {
    console.warn(`No longer online, and so not kept: ${[...lost].join(", ")}`);
  }
  const releases = [current, ...former.map((release) => release.filter((name) => !lost.has(name)))];
  await writeFile(join(folder, RELEASES_FILE), JSON.stringify(releases));
  console.info(`Kept ${missing.length - lost.size} files of ${former.length} former releases.`);
}

/** Before the first release that knows of this there are none. */
async function liveReleases(origin: string): Promise<Release[]> {
  const answer = await ask(`${origin}/${RELEASES_FILE}`);
  if (answer === null) {
    return [];
  }
  const releases: unknown = await answer.json();
  if (!(Array.isArray(releases) && releases.every(isRelease))) {
    throw new Error(`${RELEASES_FILE} is not a list of releases.`);
  }
  return releases;
}

function isRelease(value: unknown): value is Release {
  return Array.isArray(value) && value.every((name) => typeof name === "string" && /^[\w.-]+$/.test(name));
}

async function liveFile(origin: string, name: string): Promise<Uint8Array | null> {
  const answer = await ask(origin + BUILT_FILES + name);
  return answer === null ? null : new Uint8Array(await answer.arrayBuffer());
}

/** Null for what is not there, which may be said with a page. */
async function ask(address: string): Promise<Response | null> {
  const answer = await fetch(address, {
    headers: { "Cache-Control": "no-cache" },
    signal: AbortSignal.timeout(PATIENCE_MS),
  });
  const isPage = answer.headers.get("Content-Type")?.startsWith("text/html") ?? false;
  if (answer.status === 404 || isPage) {
    return null;
  }
  if (!answer.ok) {
    throw new Error(`${address} answers ${answer.status}.`);
  }
  return answer;
}
