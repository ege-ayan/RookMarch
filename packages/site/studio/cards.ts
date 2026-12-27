import { mkdir } from "node:fs/promises";
import { dirname, join } from "node:path";

import { CARD_SIZE, cardOf } from "../src/discovery/share-cards.ts";
import { PAGES } from "../src/site.ts";
import { inStudio, SITE } from "./session.ts";

/** Makes the share cards of all pages anew, or only of those whose address begins with the given word. */
const [wanted = "/"] = process.argv.slice(2);
const NAME = { largest: 128, room: 1080 } as const;

await inStudio("card.html", CARD_SIZE, async (page) => {
  for (const { path, name, share } of PAGES.values()) {
    if (!path.startsWith(wanted)) {
      continue;
    }
    await page.evaluate(
      async ({ picture, title, line, isDark, size }) => {
        const [image, heading, words] = [
          document.querySelector<HTMLImageElement>("#picture"),
          document.querySelector<HTMLElement>("#name"),
          document.querySelector("#line"),
        ];
        if (image === null || heading === null || words === null) {
          throw new Error("The card has no place for a picture, a name or a line.");
        }
        document.body.className = `${picture.includes("/exhibits/") ? "exhibit" : ""} ${isDark ? "dark" : ""}`;
        heading.textContent = title;
        words.textContent = line;
        image.src = picture;
        await Promise.all([image.decode(), document.fonts.ready]);
        heading.style.width = "max-content";
        heading.style.fontSize = `${size.largest}px`;
        heading.style.fontSize = `${Math.min(size.largest, (size.largest * size.room) / heading.offsetWidth)}px`;
      },
      { picture: share.picture, title: name, line: share.line, isDark: path.startsWith("/night-shift/"), size: NAME },
    );
    const file = join(SITE, "public", cardOf(path));
    await mkdir(dirname(file), { recursive: true });
    await page.screenshot({ path: file, type: "jpeg", quality: 84 });
  }
});
