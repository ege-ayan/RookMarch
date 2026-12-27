import { ORIGIN } from "../addresses.ts";
import { html } from "../html.ts";

export type Place = {
  path: string;
  /** The day on which the page last said something new, if that is known. */
  changed: string | null;
  /** Addresses of the pictures that belong to it. */
  pictures: readonly string[];
};

export function sitemapOf(places: readonly Place[]): string {
  return html`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${places.map(
  ({ path, changed, pictures }) => html`<url><loc>${ORIGIN}${path}</loc>${
    changed === null ? null : html`<lastmod>${changed}</lastmod>`
  }${pictures.map((picture) => html`<image:image><image:loc>${ORIGIN}${picture}</image:loc></image:image>`)}</url>
`,
)}</urlset>
`.text;
}
