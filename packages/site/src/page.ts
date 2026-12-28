import type { JsonLdNode } from "./discovery/structured-data.ts";
import type { Html } from "./html.ts";

/** A page as it is called where another one leads to it. */
export type Crumb = { name: string; path: string };

/** What other places show beside a link to a page. The studio makes a card of it. */
export type Share = {
  /** The address of a picture of the site. */
  picture: string;
  alt: string;
  /** What stands below the name on the card. */
  line: string;
};

/** One page of the site, at an address that begins and ends with a slash. */
export type Page = {
  path: string;
  name: string;
  /** The pages above it, without the first page of the site. */
  parents: readonly Crumb[];
  /** As the browser and search engines show it. */
  title: string;
  description: string;
  share: Share;
  /** What the page is about, in the words of schema.org. */
  subject: JsonLdNode;
  /** Whether it belongs to the Night Shift, for which the whole site gets dark. */
  isAtNight?: boolean;
  body: Html;
};
