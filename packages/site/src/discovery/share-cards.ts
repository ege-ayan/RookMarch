import { HOME } from "../addresses.ts";

export const CARD_SIZE = { width: 1200, height: 630 } as const;

/** The picture that other places show beside a link to the page at this address. */
export function cardOf(path: string): string {
  return path === HOME ? "/share.jpg" : `/cards${path.slice(0, -1)}.jpg`;
}
