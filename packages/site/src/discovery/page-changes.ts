import { createHash } from "node:crypto";

import type { Page } from "../page.ts";

/** What every page said when it was last put online, and since when. The website serves it as `/pages.json`. */
export type PageChanges = Readonly<Record<string, { hash: string; changed: string }>>;

export const CHANGES_FILE = "pages.json";

/** The same for as long as a page says the same. The bar and the foot of the site do not count. */
export function hashOf({ title, description, body }: Page): string {
  return createHash("sha256").update([title, description, body.text].join("\n")).digest("hex");
}

/** Keeps the day of every page that says what it said before, and gives the others today's. */
export function changesSince(before: PageChanges, pages: Iterable<Page>, today: string): PageChanges {
  return Object.fromEntries(
    Array.from(pages, (page) => {
      const hash = hashOf(page);
      const last = before[page.path];
      return [page.path, { hash, changed: last?.hash === hash ? last.changed : today }];
    }),
  );
}

/** The addresses of pages that are new, say something else, or are gone. */
export function changedPaths(before: PageChanges, after: PageChanges): string[] {
  return Array.from(new Set([...Object.keys(before), ...Object.keys(after)]))
    .filter((path) => before[path]?.hash !== after[path]?.hash)
    .toSorted();
}
