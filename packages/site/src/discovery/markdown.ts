import TurndownService from "turndown";

import { ORIGIN } from "../addresses.ts";
import type { Page } from "../page.ts";

const converter = new TurndownService({ headingStyle: "atx", bulletListMarker: "-" });
/** Buttons, pictures and the ways to other pages say nothing in plain text. */
converter.remove(["button", "figure", "nav"]);
converter.remove((node) => node.hasAttribute("hidden") || node.hasAttribute("aria-hidden"));
converter.addRule("pictures", { filter: "img", replacement: () => "" });
converter.addRule("on one line", {
  filter: "a",
  replacement: (text, node) => {
    const target = node.getAttribute("href");
    const name = text.replaceAll(/[\s*]+/g, " ").trim();
    return name.length === 0 || target === null ? name : `[${name}](${new URL(target, ORIGIN).href})`;
  },
});
converter.addRule("terms", { filter: "dt", replacement: (text) => `\n- **${text.trim()}:** ` });
converter.addRule("what they mean", { filter: "dd", replacement: (text) => text.trim() });
converter.addRule("side by side", {
  filter: ["span", "small"],
  replacement: (text) => ` ${text.trim()} `,
});
converter.addRule("tables", {
  filter: "table",
  replacement: (_, node) => {
    const rows = Array.from(node.querySelectorAll("tr"), (row) =>
      Array.from(row.cells, (cell) => converter.turndown(cell.innerHTML).replaceAll(/\s+/g, " ")),
    );
    const [heads = "", ...others] = rows.map((cells) => `| ${cells.join(" | ")} |`);
    const rule = `|${" --- |".repeat(rows[0]?.length ?? 0)}`;
    return `\n\n${[heads, rule, ...others].join("\n")}\n\n`;
  },
});

/** A page without its looks, for whoever reads with a program. */
export function markdownOf({ path, title, description, body }: Page): string {
  const text = converter
    .turndown(body.text)
    .replaceAll(/[^\S\n]+\n/g, "\n")
    .replaceAll(/\n{3,}/g, "\n\n")
    .replaceAll(/^( *)- +/gm, "$1- ")
    .replaceAll(/\n\n(?= *- \*\*)/g, "\n");
  return `---
title: ${JSON.stringify(title)}
description: ${JSON.stringify(description)}
url: ${ORIGIN}${path}
---

${text}
`;
}
