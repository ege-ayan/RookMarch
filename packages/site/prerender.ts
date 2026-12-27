import { join, relative } from "node:path";

import type { Plugin } from "vite";

import { ORIGIN } from "./src/addresses.ts";
import { llmsText } from "./src/discovery/llms.ts";
import { markdownOf } from "./src/discovery/markdown.ts";
import { CHANGES_FILE, type PageChanges } from "./src/discovery/page-changes.ts";
import { sitemapOf } from "./src/discovery/sitemap.ts";
import { documents, PAGES } from "./src/site.ts";

const ROOT = import.meta.dirname;
const ASSET = "asset";

/**
 * Writes the pages of `src/site.ts` as if each were an HTML file of its own, and what programs read about
 * them. `changes` says since when each page has said what it says.
 */
export function prerender(changes: PageChanges): Plugin {
  const files = documents();
  return {
    name: "prerender",
    enforce: "post",
    config: () => ({
      build: {
        rolldownOptions: { input: Array.from(files.keys()).map((file) => join(ROOT, file)) },
      },
    }),
    resolveId: (id) => (files.has(relative(ROOT, id)) ? id : null),
    load: (id) => files.get(relative(ROOT, id)) ?? null,
    configureServer: (server) => {
      server.middlewares.use((request, response, next) => {
        const path = new URL(request.url ?? "/", ORIGIN).pathname;
        const file = files.get(`${path.slice(1)}index.html`);
        if (file === undefined) {
          next();
          return;
        }
        server
          .transformIndexHtml(path, file)
          .then((text) => {
            response.setHeader("Content-Type", "text/html");
            response.end(text);
          })
          .catch(next);
      });
    },
    generateBundle(_, bundle) {
      const pages = Array.from(PAGES.values());
      const places = pages.map(({ path }) => {
        const file = bundle[`${path.slice(1)}index.html`];
        const text = file?.type === ASSET ? String(file.source) : "";
        return { path, changed: changes[path]?.changed ?? null, pictures: picturesIn(text) };
      });
      const texts = new Map([
        ["sitemap.xml", sitemapOf(places)],
        ["llms.txt", llmsText(pages)],
        [CHANGES_FILE, JSON.stringify(changes)],
        ...pages.map((page) => [`${page.path.slice(1)}index.md`, markdownOf(page)] as const),
      ]);
      for (const [fileName, source] of texts) {
        this.emitFile({ type: ASSET, fileName, source });
      }
    },
  };
}

/** The pictures that a finished page is about: those that it does not load late. */
function picturesIn(text: string): string[] {
  const all = Array.from(
    text.matchAll(/<img[^>]* src="([^"]+)"[^>]* fetchpriority="high"/g),
    ([, address = ""]) => address,
  );
  const gallery = Array.from(
    text.matchAll(/<figure class="photo">\s*<img src="([^"]+)"/g),
    ([, address = ""]) => address,
  );
  return Array.from(new Set([...all, ...gallery]));
}
