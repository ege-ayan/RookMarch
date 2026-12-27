import { join, relative } from "node:path";

import type { Plugin } from "vite";

import { ORIGIN } from "./src/addresses.ts";
import { documents, PAGES } from "./src/site.ts";

const ROOT = import.meta.dirname;

/** Writes the pages of `src/site.ts` as if each were an HTML file of its own. */
export function prerender(): Plugin {
  const files = documents();
  return {
    name: "prerender",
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
    generateBundle() {
      const addresses = Array.from(PAGES.keys()).map((path) => `<url><loc>${ORIGIN}${path}</loc></url>`);
      const source = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${addresses.join("\n")}
</urlset>
`;
      this.emitFile({ type: "asset", fileName: "sitemap.xml", source });
    },
  };
}
