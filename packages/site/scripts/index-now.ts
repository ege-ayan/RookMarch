import { setTimeout as delay } from "node:timers/promises";

import { ORIGIN } from "../src/addresses.ts";
import { CHANGES_FILE, type PageChanges } from "../src/discovery/page-changes.ts";

/** Shows that whoever reports a page owns it. It is no secret: the website serves it as a file. */
export const INDEX_NOW_KEY = "5b0f6c1d8e2a4973b6d4e19f7a3c8052";

const ENDPOINT = "https://api.indexnow.org/indexnow";
const PATIENCE_MS = 10_000;
const TRIES = 8;
const PAUSE_MS = 2000;
const NOT_FOUND = 404;

/** What the website says about its pages at the moment. Before the first release it says nothing. */
export async function liveChanges(): Promise<PageChanges> {
  const answer = await fetch(`${ORIGIN}/${CHANGES_FILE}`, {
    headers: { "Cache-Control": "no-cache" },
    signal: AbortSignal.timeout(PATIENCE_MS),
  });
  if (answer.status === NOT_FOUND) {
    return {};
  }
  if (!answer.ok) {
    throw new Error(`The website answers ${answer.status} for ${CHANGES_FILE}.`);
  }
  return changesIn(await answer.json());
}

function changesIn(value: unknown): PageChanges {
  if (typeof value !== "object" || value === null) {
    throw new Error(`${CHANGES_FILE} is not a list of pages.`);
  }
  return Object.fromEntries(
    Object.entries(value).map(([path, entry]: [string, unknown]) => {
      if (typeof entry !== "object" || entry === null || !("hash" in entry) || !("changed" in entry)) {
        throw new Error(`${CHANGES_FILE} says nothing about ${path}.`);
      }
      return [path, { hash: String(entry.hash), changed: String(entry.changed) }];
    }),
  );
}

/** Waits until the pages of a release can be seen, and tells the search engines which of them to read again. */
export async function report(paths: readonly string[], after: PageChanges): Promise<void> {
  await untilLive(after);
  const { hostname } = new URL(ORIGIN);
  const answer = await fetch(ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({
      host: hostname,
      key: INDEX_NOW_KEY,
      keyLocation: `${ORIGIN}/${INDEX_NOW_KEY}.txt`,
      urlList: paths.map((path) => ORIGIN + path),
    }),
    signal: AbortSignal.timeout(PATIENCE_MS),
  });
  if (!answer.ok) {
    throw new Error(`IndexNow answers ${answer.status}.`);
  }
}

async function untilLive(after: PageChanges): Promise<void> {
  for (let tries = 0; tries < TRIES; tries += 1) {
    const live = await liveChanges();
    if (JSON.stringify(live) === JSON.stringify(after)) {
      return;
    }
    await delay(PAUSE_MS);
  }
  throw new Error("The new pages cannot be seen yet.");
}
