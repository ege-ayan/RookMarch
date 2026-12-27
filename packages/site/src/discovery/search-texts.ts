/** Search engines cut off what is longer. */
export const TITLE_LENGTH = 62;
export const DESCRIPTION_LENGTH = { least: 100, most: 160 } as const;

const NAME = " | Rookmarch";

/** The first of the texts that fits into a title, with the name of the game after it if there is room. */
export function titled(...texts: readonly string[]): string {
  for (const text of texts) {
    if (text.length + NAME.length <= TITLE_LENGTH) {
      return text + NAME;
    }
    if (text.length <= TITLE_LENGTH) {
      return text;
    }
  }
  throw new Error(`Nothing of this fits into a title: ${texts.join(", ")}`);
}

/** The title of a page about a thing of the war. */
export function thingTitle(name: string, role: string): string {
  return titled(
    `${name}: WW2 ${role}, stats and 3D model`,
    `${name}: WW2 ${role} stats`,
    `${name}: stats and 3D model`,
  );
}

/**
 * A description that begins with `first`, goes on with as many sentences of `text` as fit, and then with
 * whatever else there is room for.
 */
export function described(first: string, text = "", more: readonly string[] = []): string {
  const sentences = text.split(/(?<=[.?!]) /);
  const missing = sentences.findIndex((_, index) => !fits(first, sentences.slice(0, index + 1).join(" ")));
  const start = joined(first, sentences.slice(0, missing === -1 ? sentences.length : missing).join(" "));
  return more.reduce((said, sentence) => (fits(said, sentence) ? joined(said, sentence) : said), start);
}

function fits(said: string, more: string): boolean {
  return joined(said, more).length <= DESCRIPTION_LENGTH.most;
}

function joined(said: string, more: string): string {
  return `${said} ${more}`.trim();
}
