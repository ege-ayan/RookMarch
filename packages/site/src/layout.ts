import { CATALOGUE } from "@rookmarch/client/armoury/catalogue";
import { MAP_IDS, mapOf } from "@rookmarch/shared/maps/maps";

import { GAME, mapPath, ORIGIN, pathOf } from "./addresses.ts";
import { type Html, html } from "./html.ts";
import type { Page } from "./page.ts";

const ICON =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 9 9' shape-rendering='crispEdges'%3E%3Cpath fill='%23595f3c' d='M0 0h9v9H0z'/%3E%3Cpath fill='%23e8dcb5' d='M2 1h1v1h1V1h1v1h1V1h1v2H6v3h1v2H2V6h1V3H2z'/%3E%3C/svg%3E";

const PARTS: readonly (readonly [name: string, path: string])[] = [
  ["Weapons", "/weapons/"],
  ["Classes", "/classes/"],
  ["Vehicles", "/vehicles/"],
  ["Maps", "/maps/"],
  ["Night Shift", "/night-shift/"],
  ["Field manual", "/manual/"],
];

/** The whole document of a page. */
export function documentOf({ path, title, description, body }: Page): string {
  return html`<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${title}</title>
    <meta name="description" content="${description}" />
    <meta name="theme-color" content="#23261c" />
    <link rel="canonical" href="${ORIGIN}${path}" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="Rookmarch" />
    <meta property="og:title" content="${title}" />
    <meta property="og:description" content="${description}" />
    <meta property="og:url" content="${ORIGIN}${path}" />
    <meta property="og:image" content="${ORIGIN}/share.jpg" />
    <meta name="twitter:card" content="summary_large_image" />
    <link rel="icon" href="${ICON}" />
    <link rel="stylesheet" href="/src/styles/site.css" />
    <script type="module" src="/src/browser/main.ts"></script>
  </head>
  <body>
    <a class="skip" href="#content">Skip to the content</a>
    ${bar(path)}
    <main id="content">${body}</main>
    ${foot()}
  </body>
</html>
`.text;
}

function bar(path: string): Html {
  return html`<header class="bar">
      <a class="wordmark" href="/"><img src="${ICON}" width="28" height="28" alt="" />Rookmarch</a>
      <nav aria-label="Main">
        ${PARTS.map(([name, to]) => html`<a href="${to}"${path.startsWith(to) ? html` aria-current="page"` : null}>${name}</a>`)}
      </nav>
      <a class="play" href="${GAME}">Play</a>
    </header>`;
}

/** The way to every page there is. */
function foot(): Html {
  const list = (name: string, links: readonly (readonly [name: string, path: string])[]): Html => html`<section>
        <h2>${name}</h2>
        <ul>${links.map(([text, to]) => html`<li><a href="${to}">${text}</a></li>`)}</ul>
      </section>`;
  const { weapons, tanks, aircraft, dead } = CATALOGUE;
  return html`<footer class="foot">
      ${list(
        "Weapons",
        weapons.map(({ id, name }) => [name, pathOf("weapons", id)] as const),
      )}
      ${list(
        "Tanks",
        tanks.map(({ id, name }) => [name, pathOf("tanks", id)] as const),
      )}
      ${list(
        "Aircraft",
        aircraft.map(({ id, name }) => [name, pathOf("aircraft", id)] as const),
      )}
      ${list(
        "Maps",
        MAP_IDS.map((id) => [mapOf(id).name, mapPath(id)] as const),
      )}
      ${list(
        "The dead",
        dead.map(({ id, name }) => [name, pathOf("dead", id)] as const),
      )}
      ${list("Rookmarch", [...PARTS, ["Play now", GAME]])}
    </footer>`;
}
