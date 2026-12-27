import { GAME, ICONS, ORIGIN } from "../addresses.ts";
import { type Html, html } from "../html.ts";
import type { Page } from "../page.ts";
import { CARD_SIZE, cardOf } from "./share-cards.ts";
import { structuredData } from "./structured-data.ts";

/** What search engines and other places read about a page. */
export function discoveryHead(page: Page): Html {
  const { path, title, description, share } = page;
  const [url, card] = [ORIGIN + path, ORIGIN + cardOf(path)];
  return html`<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1" />
    <link rel="canonical" href="${url}" />
    <link rel="alternate" type="text/markdown" href="${url}index.md" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="Rookmarch" />
    <meta property="og:locale" content="en_US" />
    <meta property="og:title" content="${title}" />
    <meta property="og:description" content="${description}" />
    <meta property="og:url" content="${url}" />
    <meta property="og:image" content="${card}" />
    <meta property="og:image:type" content="image/jpeg" />
    <meta property="og:image:width" content="${CARD_SIZE.width}" />
    <meta property="og:image:height" content="${CARD_SIZE.height}" />
    <meta property="og:image:alt" content="${share.alt}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${title}" />
    <meta name="twitter:description" content="${description}" />
    <meta name="twitter:image" content="${card}" />
    <meta name="twitter:image:alt" content="${share.alt}" />
    <link rel="preconnect" href="${GAME}" />
    <script type="application/ld+json">${structuredData(page)}</script>`;
}

/** For a page that nobody should find. */
export function hiddenHead(): Html {
  return html`<meta name="robots" content="noindex" />`;
}

export function iconLinks(): Html {
  return html`<link rel="icon" href="${ICONS.ico}" sizes="48x48" />
    <link rel="icon" href="${ICONS.svg}" type="image/svg+xml" sizes="any" />
    <link rel="apple-touch-icon" href="${ICONS.touch}" />
    <link rel="manifest" href="/site.webmanifest" />`;
}
