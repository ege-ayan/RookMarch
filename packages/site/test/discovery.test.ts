import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { CATALOGUE, SectionId } from "@rookmarch/client/armoury/catalogue";
import { describe, expect, test } from "vitest";

import { INDEX_NOW_KEY } from "../scripts/index-now.ts";
import { HOME, ICONS, ORIGIN } from "../src/addresses.ts";
import { llmsText } from "../src/discovery/llms.ts";
import { markdownOf } from "../src/discovery/markdown.ts";
import { changedPaths, changesSince } from "../src/discovery/page-changes.ts";
import { DESCRIPTION_LENGTH, described, TITLE_LENGTH, titled } from "../src/discovery/search-texts.ts";
import { cardOf } from "../src/discovery/share-cards.ts";
import { sitemapOf } from "../src/discovery/sitemap.ts";
import { serialized } from "../src/discovery/structured-data.ts";
import { MACHINE_HISTORIES } from "../src/histories/machines.ts";
import { WEAPON_HISTORIES } from "../src/histories/weapons.ts";
import { documents, PAGES } from "../src/site.ts";

const PUBLIC = join(import.meta.dirname, "../public");
const PAGE_LIST = Array.from(PAGES.values());
const DOCUMENTS = documents();

function documentAt(path: string): string {
  return DOCUMENTS.get(`${path.slice(1)}index.html`) ?? "";
}

/** Every value of an attribute like `@id` in a piece of structured data, however deep. */
function valuesOf(key: string, data: unknown): unknown[] {
  if (typeof data !== "object" || data === null) {
    return [];
  }
  return Object.entries(data).flatMap(([name, value]: [string, unknown]) =>
    name === key ? [value] : valuesOf(key, value),
  );
}

function structuredDataOf(path: string): unknown {
  const [, text = ""] = /<script type="application\/ld\+json">(.*?)<\/script>/.exec(documentAt(path)) ?? [];
  return JSON.parse(text);
}

describe("what search engines read", () => {
  test("has a title of its own for every page, that is not cut off", () => {
    expect(PAGE_LIST.filter(({ title }) => title.length > TITLE_LENGTH).map(({ path }) => path)).toEqual([]);
    expect(new Set(PAGE_LIST.map(({ title }) => title)).size).toBe(PAGE_LIST.length);
  });

  test("has a description of its own for every page, neither too short nor cut off", () => {
    const { least, most } = DESCRIPTION_LENGTH;
    const wrong = PAGE_LIST.filter(({ description: { length } }) => length < least || length > most);
    expect(wrong.map(({ path, description }) => [path, description])).toEqual([]);
    expect(new Set(PAGE_LIST.map(({ description }) => description)).size).toBe(PAGE_LIST.length);
  });

  test("names one address for every page", () => {
    const wrong = PAGE_LIST.filter(
      ({ path }) => !documentAt(path).includes(`<link rel="canonical" href="${ORIGIN}${path}" />`),
    );
    expect(wrong).toEqual([]);
  });

  test("never lists the page for what is missing", () => {
    const missing = DOCUMENTS.get("404.html") ?? "";
    expect(missing).toContain('<meta name="robots" content="noindex" />');
    expect(missing).not.toContain("canonical");
  });

  test("has a share card for every page and every icon", () => {
    const files = [...PAGE_LIST.map(({ path }) => cardOf(path)), ...Object.values(ICONS)];
    expect(files.filter((file) => !existsSync(join(PUBLIC, file)))).toEqual([]);
  });

  test("has structured data on every page, in which every reference leads somewhere", () => {
    const lost = PAGE_LIST.flatMap(({ path }) => {
      const data = structuredDataOf(path);
      const nodes = valuesOf("@graph", data).flat();
      const known = new Set(nodes.flatMap((node) => valuesOf("@id", node).slice(0, 1)));
      return valuesOf("@id", data).filter((id) => !known.has(id));
    });
    expect(lost).toEqual([]);
  });

  test("gives the same answers in the manual as in its structured data", () => {
    const manual = documentAt("/manual/");
    const answers = valuesOf("acceptedAnswer", structuredDataOf("/manual/")).flatMap((answer) =>
      valuesOf("text", answer),
    );
    expect(answers.length).toBeGreaterThan(5);
    expect(answers.filter((answer) => !manual.includes(`<dd>${String(answer)}</dd>`))).toEqual([]);
  });

  test("lets no text end the script that it stands in", () => {
    expect(serialized({ name: "</script><b>" })).toBe(String.raw`{"name":"\u003c/script>\u003cb>"}`);
  });

  test("knows the history of every weapon and machine, and of nothing else", () => {
    const { weapons, tanks, aircraft, guns } = CATALOGUE;
    const ids = (entries: typeof weapons): string[] => entries.map(({ id }) => id).toSorted();
    expect(Object.keys(WEAPON_HISTORIES).toSorted()).toEqual(ids(weapons));
    expect(Object.keys(MACHINE_HISTORIES).toSorted()).toEqual(ids([...tanks, ...aircraft, ...guns]));
  });
});

describe("a title and a description", () => {
  test("carry the name of the game when there is room for it", () => {
    expect(titled("Tiger")).toBe("Tiger | Rookmarch");
    expect(titled("x".repeat(TITLE_LENGTH))).toBe("x".repeat(TITLE_LENGTH));
    expect(titled("x".repeat(TITLE_LENGTH + 1), "short")).toBe("short | Rookmarch");
  });

  test("take whole sentences, and what is left of the room", () => {
    const long = "y".repeat(DESCRIPTION_LENGTH.most);
    expect(described("First.", `Second. ${long}. Third.`, [long, "Last."])).toBe("First. Second. Last.");
  });
});

describe("what programs read", () => {
  test("has every page in the sitemap, with the day of its last change", () => {
    const map = sitemapOf([
      { path: "/a/", changed: "2026-12-27", pictures: ["/b.webp"] },
      { path: "/c/", changed: null, pictures: [] },
    ]);
    expect(map).toContain(
      `<url><loc>${ORIGIN}/a/</loc><lastmod>2026-12-27</lastmod><image:image><image:loc>${ORIGIN}/b.webp</image:loc></image:image></url>`,
    );
    expect(map).toContain(`<url><loc>${ORIGIN}/c/</loc></url>`);
  });

  test("has every page in the guide for language models", () => {
    const guide = llmsText(PAGE_LIST);
    const lost = PAGE_LIST.filter(({ path }) => path !== HOME && !guide.includes(`(${ORIGIN}${path}index.md)`));
    expect(lost.map(({ path }) => path)).toEqual([]);
  });

  test("has every page in Markdown, without markup or links that lead nowhere", () => {
    const wrong = PAGE_LIST.filter((page) => /<\/?[a-z]+[ >]|\]\((?!https:)/.test(markdownOf(page)));
    expect(wrong.map(({ path }) => path)).toEqual([]);
  });

  test("keeps the numbers of a weapon in Markdown", () => {
    const [weapon] = CATALOGUE.weapons;
    const page = PAGES.get(`/${SectionId.weapons}/${weapon?.id ?? ""}/`);
    const text = page === undefined ? "" : markdownOf(page);
    expect(text).toContain(`# ${weapon?.name ?? ""}\n`);
    expect(text).toContain("| Distance | Head | Chest | Arm or leg |\n| --- | --- | --- | --- |\n| 10 m |");
  });

  test("serves the key that IndexNow asks for", () => {
    expect(readFileSync(join(PUBLIC, `${INDEX_NOW_KEY}.txt`), "utf8")).toBe(INDEX_NOW_KEY);
  });
});

describe("a change of the pages", () => {
  const pages = PAGE_LIST.slice(0, 2);
  const [first, second] = pages;
  const before = changesSince({}, pages, "2026-01-01");

  test("is dated only where a page says something else", () => {
    const edited = pages.map((page) => (page === first ? { ...page, description: "Something else." } : page));
    const after = changesSince(before, edited, "2026-02-02");
    expect(after[first?.path ?? ""]?.changed).toBe("2026-02-02");
    expect(after[second?.path ?? ""]?.changed).toBe("2026-01-01");
    expect(changedPaths(before, after)).toEqual([first?.path]);
  });

  test("counts pages that are new or gone", () => {
    const after = changesSince(before, pages.slice(1), "2026-02-02");
    expect(changedPaths(before, after)).toEqual([first?.path]);
    expect(changedPaths({}, before)).toEqual(pages.map(({ path }) => path).toSorted());
  });
});
