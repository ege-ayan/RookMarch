import { existsSync } from "node:fs";
import { join } from "node:path";

import { CATALOGUE, SECTION_IDS, SectionId } from "@rookmarch/client/armoury/catalogue";
import { MAP_IDS } from "@rookmarch/shared/maps/maps";
import { describe, expect, test } from "vitest";

import { HOME, mapPath, pathOf } from "../src/addresses.ts";
import { html } from "../src/html.ts";
import { documents, PAGES } from "../src/site.ts";

const ROOT = join(import.meta.dirname, "..");
const DOCUMENTS = Array.from(documents());
/** Named by the trade, not by the trade and a side, as all three sides share a page. */
const WITH_OWN_PAGE = SECTION_IDS.filter((id) => id !== SectionId.loadouts);

/** What every attribute of this name says in all of the documents, with the document that says it. */
function attributes(name: string): (readonly [file: string, value: string])[] {
  return DOCUMENTS.flatMap(([file, text]) =>
    Array.from(text.matchAll(new RegExp(` ${name}="([^"]*)"`, "g")), ([, value = ""]) => [file, value] as const),
  );
}

describe("the site", () => {
  test("has a page for everything in the armoury and every map", () => {
    const wanted = [
      ...WITH_OWN_PAGE.flatMap((section) => CATALOGUE[section].map(({ id }) => pathOf(section, id))),
      ...MAP_IDS.map(mapPath),
    ];
    expect(wanted.filter((path) => !PAGES.has(path))).toEqual([]);
  });

  test("leads nowhere that is not there", () => {
    const lost = attributes("href").filter(([, address]) => {
      const [path = "", anchor] = address.split("#");
      if (existsSync(join(ROOT, "public", path)) && path !== HOME) {
        return false;
      }
      if (!address.startsWith("/") || address.startsWith("/src/")) {
        return false;
      }
      const page = DOCUMENTS.find(([file]) => file === `${path.slice(1)}index.html`);
      return page === undefined || (anchor !== undefined && !page[1].includes(` id="${anchor}"`));
    });
    expect(lost).toEqual([]);
  });

  test("shows no picture that nobody took", () => {
    const pictures = [...attributes("src"), ...attributes("srcset")].filter(([, address]) =>
      address.startsWith("/src/pictures/"),
    );
    expect(pictures.length).toBeGreaterThan(PAGES.size);
    expect(pictures.filter(([, address]) => !existsSync(join(ROOT, address)))).toEqual([]);
  });

  test("has no script or style within a page, which its headers would block", () => {
    const blocked = DOCUMENTS.filter(([, text]) =>
      /<style|<script(?![^>]* (?:src=|type="application\/ld\+json"))| on[a-z]+="/.test(text),
    );
    expect(blocked.map(([file]) => file)).toEqual([]);
  });

  test("gets dark for all that belongs to the Night Shift, and for nothing else", () => {
    const dark = DOCUMENTS.filter(([, text]) => text.includes('<html lang="en" data-sky="night">')).map(
      ([file]) => file,
    );
    expect(dark).toEqual(
      expect.arrayContaining([
        "night-shift/index.html",
        ...CATALOGUE.dead.map(({ id }) => `night-shift/${id}/index.html`),
        ...["weapons/arc-lamp/index.html", "maps/hotel-morgenruh/index.html", "manual/beat-the-bosses/index.html"],
      ]),
    );
    const bright = ["index.html", "weapons/index.html", "weapons/m1-garand/index.html", "maps/mortain/index.html"];
    expect(bright.filter((file) => dark.includes(file))).toEqual([]);
  });

  test("has one main heading on every page", () => {
    const counts = DOCUMENTS.filter(([, text]) => text.split("<h1").length !== 2).map(([file]) => file);
    expect(counts).toEqual([]);
  });
});

describe("a piece of a page", () => {
  test("escapes text, but not another piece", () => {
    expect(html`<p title="${'"'}">${"<b> & co"}${html`<i>${1}</i>`}${null}</p>`.text).toBe(
      '<p title="&quot;">&lt;b&gt; &amp; co<i>1</i></p>',
    );
  });
});
