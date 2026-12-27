import { GAME, HOME, ICONS, ORIGIN } from "../addresses.ts";
import type { History } from "../histories/history.ts";
import { Html } from "../html.ts";
import type { Page } from "../page.ts";
import { cardOf } from "./share-cards.ts";

/** Something as schema.org describes it. */
export type JsonLdNode = Readonly<Record<string, unknown>>;

const ORGANIZATION = { "@id": `${ORIGIN}/#organization` } as const;
const WEBSITE = { "@id": `${ORIGIN}/#website` } as const;
export const THE_GAME = { "@id": `${ORIGIN}/#game` } as const;
const MOST_PLAYERS = 24;

/** What a page is, whose it is and where it stands, for search engines. */
export function structuredData(page: Page): Html {
  const { path, name, parents, title, description, share, subject } = page;
  const url = ORIGIN + path;
  const trail = [{ name: "Rookmarch", path: HOME }, ...parents, { name, path }];
  const nodes: JsonLdNode[] = [
    {
      "@type": "WebPage",
      "@id": `${url}#page`,
      url,
      name: title,
      description,
      inLanguage: "en",
      isPartOf: WEBSITE,
      publisher: ORGANIZATION,
      primaryImageOfPage: { "@type": "ImageObject", url: ORIGIN + cardOf(path), caption: share.alt },
      ...(path === HOME ? {} : { breadcrumb: { "@id": `${url}#trail` } }),
      ...subject,
    },
    ...(path === HOME ? [] : [trailNode(url, trail)]),
    {
      "@type": "WebSite",
      ...WEBSITE,
      name: "Rookmarch",
      alternateName: "Rookmarch, the WW2 browser shooter",
      url: `${ORIGIN}/`,
      inLanguage: "en",
      publisher: ORGANIZATION,
    },
    {
      "@type": "Organization",
      ...ORGANIZATION,
      name: "Rookmarch",
      url: `${ORIGIN}/`,
      logo: { "@type": "ImageObject", url: ORIGIN + ICONS.large, width: 512, height: 512 },
    },
    gameNode(),
  ];
  return new Html(serialized({ "@context": "https://schema.org", "@graph": nodes }));
}

/** Nothing in it may end the script that it stands in. */
export function serialized(document: JsonLdNode): string {
  return JSON.stringify(document).replaceAll("<", String.raw`\u003c`);
}

function trailNode(url: string, trail: readonly { name: string; path: string }[]): JsonLdNode {
  return {
    "@type": "BreadcrumbList",
    "@id": `${url}#trail`,
    itemListElement: trail.map(({ name, path }, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name,
      item: ORIGIN + path,
    })),
  };
}

function gameNode(): JsonLdNode {
  return {
    "@type": ["VideoGame", "WebApplication"],
    ...THE_GAME,
    name: "Rookmarch",
    description:
      "A free multiplayer WW2 first-person shooter made of voxels that runs in the browser, with tanks, aircraft, walls that break, bots and a co-op zombie mode.",
    url: GAME,
    mainEntityOfPage: `${ORIGIN}/`,
    image: `${ORIGIN}${cardOf(HOME)}`,
    genre: ["First-person shooter", "Multiplayer", "Vehicle combat", "Zombie survival"],
    applicationCategory: "GameApplication",
    gamePlatform: "Web browser",
    operatingSystem: "Any with a desktop browser",
    browserRequirements: "Requires JavaScript, WebGL 2, a keyboard and a mouse",
    playMode: ["MultiPlayer", "CoOp", "SinglePlayer"],
    numberOfPlayers: { "@type": "QuantitativeValue", minValue: 1, maxValue: MOST_PLAYERS },
    inLanguage: "en",
    isAccessibleForFree: true,
    offers: { "@type": "Offer", price: 0, priceCurrency: "USD", availability: "https://schema.org/InStock" },
    publisher: ORGANIZATION,
  };
}

/** For a page that leads to many others of a kind. */
export function collectionOf(items: readonly { name: string; path: string }[]): JsonLdNode {
  return {
    "@type": "CollectionPage",
    about: THE_GAME,
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: items.length,
      itemListElement: items.map(({ name, path }, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name,
        url: ORIGIN + path,
      })),
    },
  };
}

/** For the page of a single thing, and the real one that it is modelled on. */
export function thingOf(name: string, description: string, history: History | null = null): JsonLdNode {
  return {
    about: {
      "@type": "Thing",
      name,
      description,
      ...(history === null ? {} : { sameAs: articleUrl(history) }),
    },
    mentions: THE_GAME,
  };
}

export function answersTo(questions: readonly (readonly [question: string, answer: string])[]): JsonLdNode {
  return {
    "@type": ["WebPage", "FAQPage"],
    about: THE_GAME,
    mainEntity: questions.map(([name, text]) => ({
      "@type": "Question",
      name,
      acceptedAnswer: { "@type": "Answer", text },
    })),
  };
}

export function articleUrl({ article }: Pick<History, "article">): string {
  return `https://en.wikipedia.org/wiki/${encodeURI(article.replaceAll(" ", "_"))}`;
}
