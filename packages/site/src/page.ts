import type { Html } from "./html.ts";

/** One page of the site, at an address that begins and ends with a slash. */
export type Page = {
  path: string;
  /** As the browser and search engines show it. */
  title: string;
  description: string;
  body: Html;
};
