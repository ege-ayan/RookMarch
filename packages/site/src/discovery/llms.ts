import { GAME, ORIGIN } from "../addresses.ts";
import type { Page } from "../page.ts";

/** A guide to the site for language models, as llmstxt.org describes it. */
export function llmsText(pages: readonly Page[]): string {
  const [home, ...others] = pages;
  const parts = others.filter(({ parents }) => parents.length === 0);
  const sections = parts.map((part) => {
    const inside = others.filter(({ parents: [top] }) => top?.path === part.path);
    return `## ${part.name}\n\n${[part, ...inside].map(lineOf).join("\n")}`;
  });
  return `# Rookmarch

> ${home?.description ?? ""}

Rookmarch is a free multiplayer first-person shooter set in the Second World War. Everything in it is made of voxels, and it runs in a desktop browser without an account or a download. The game itself is at ${GAME}. All numbers on these pages come from the tables that the game's own server uses.

${sections.join("\n\n")}
`;
}

function lineOf({ name, path, description }: Page): string {
  return `- [${name}](${ORIGIN}${path}index.md): ${description}`;
}
