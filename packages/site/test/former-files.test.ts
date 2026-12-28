import { mkdir, mkdtemp, readdir, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { keepFormerFiles, RELEASES_FILE } from "@rookmarch/tools/hosting/former-files";
import { afterEach, expect, test, vi } from "vitest";

const ORIGIN = "https://rookmarch.test";
const PAGE = { headers: { "Content-Type": "text/html" } };

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

/** A new release of these files. Whatever is not `online` is answered with a page. */
async function release(files: readonly string[], online: Readonly<Record<string, string>>): Promise<string> {
  const folder = await mkdtemp(join(tmpdir(), "release-"));
  await mkdir(join(folder, "assets"));
  await Promise.all(files.map((name) => writeFile(join(folder, "assets", name), "new")));
  vi.spyOn(console, "info").mockReturnValue();
  vi.spyOn(console, "warn").mockReturnValue();
  vi.stubGlobal("fetch", (address: string) => {
    const content = online[address.slice(ORIGIN.length)];
    return Promise.resolve(content === undefined ? new Response("a page", PAGE) : new Response(content));
  });
  await keepFormerFiles(ORIGIN, folder);
  return folder;
}

async function releasesIn(folder: string): Promise<unknown> {
  return JSON.parse(await readFile(join(folder, RELEASES_FILE), "utf8"));
}

test("a release keeps what pages of the last ones ask for", async () => {
  const former = [["b.js", "same.mp3"], ["a.js", "same.mp3"], ["lost.js"], ["oldest.js"]];
  const folder = await release(["c.js", "same.mp3"], {
    [`/${RELEASES_FILE}`]: JSON.stringify(former),
    ...{ "/assets/b.js": "b", "/assets/a.js": "a", "/assets/same.mp3": "old", "/assets/oldest.js": "o" },
  });
  expect((await readdir(join(folder, "assets"))).toSorted()).toEqual(["a.js", "b.js", "c.js", "same.mp3"]);
  expect(await readFile(join(folder, "assets/b.js"), "utf8")).toBe("b");
  expect(await readFile(join(folder, "assets/same.mp3"), "utf8")).toBe("new");
  expect(await releasesIn(folder)).toEqual([["c.js", "same.mp3"], ["b.js", "same.mp3"], ["a.js", "same.mp3"], []]);
});

test("the first release has nothing to keep", async () => {
  const folder = await release(["a.js"], {});
  expect(await releasesIn(folder)).toEqual([["a.js"]]);
});
